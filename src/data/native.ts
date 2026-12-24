// The one place the web code meets the iPhone app around it (ios/App/App/Ontrack.swift, docs/IOS.md). In a browser
// `__NATIVE__` is false and the build drops all of this but a plain fetch.
import { toStore } from 'svelte/store';
import * as t from '$words';
import { today } from '$core/dates';
import { lunchNudge } from '$core/lunch';
import { widgetDay, type WidgetDay } from '$core/widget';
import { mealThumb } from './actions';
import { avatarPhoto, base64 } from './photo';
import { db } from './store.svelte';
import { prefs } from './prefs.svelte';

export const SERVER = 'https://ontrack-black.vercel.app';
type Bridge = {
  nativePromise<T>(plugin: string, method: string, options?: object): Promise<T>;
  /** a call nobody waits for, and nothing comes back from */
  toNative(plugin: string, method: string, options: object): void;
  addListener<T>(plugin: string, event: string, on: (data: T) => void): void;
};
const bridge = () => (window as unknown as { Capacitor: Bridge }).Capacitor;
const call = <T = void>(method: string, options: object = {}) => bridge().nativePromise<T>('Ontrack', method, options);

/** A call to the server's functions. In the app they are on another origin that sends no CORS headers, so iOS makes it. */
export async function api(path: `/api/${string}`, init: { method: string; headers: Record<string, string>; body?: string; signal?: AbortSignal }): Promise<Response> {
  if (!__NATIVE__) return fetch(path, init);
  const sent = bridge().nativePromise<{ status: number; data: unknown }>('CapacitorHttp', 'request', { url: SERVER + path, method: init.method, headers: init.headers, data: init.body });
  const late = new Promise<never>((_, no) => init.signal?.addEventListener('abort', () => no(init.signal!.reason)));
  const { status, data } = await Promise.race([sent, late]);
  return new Response(typeof data === 'string' ? data : JSON.stringify(data), { status });
}

/** What the thumb feels (docs/IOS.md): `tick` a value passing by, `tap` a button, `soft` a card landing, `firm` a threshold, `done`, and `no`. */
export const haptic = (kind: 'tick' | 'tap' | 'soft' | 'firm' | 'done' | 'no') => bridge().toNative('Ontrack', 'haptic', { kind });

/** The lunch nudge, on or off; answers with what it now is. On asks iOS to allow notifications, and stays off without. */
export async function lunch(on: boolean): Promise<boolean> {
  const lunch = on && (await call<{ ok: boolean }>('allow')).ok;
  prefs.remind = { ...prefs.remind, lunch };
  return lunch;
}

/** The day for the widgets, '' when signed out; undefined while the store opens, so the last numbers stay. */
function widget() {
  if (!db.ready) return prefs.lastUser ? undefined : '';
  const day = widgetDay(db, today(), prefs.dayEnds);
  return day ? JSON.stringify(day) : '';
}
/** The photos of today's plates as the widget draws them, 52 points on the sharpest screen. */
const plates = new Map<string, string>();
let turn = 0;
/** The numbers go at once; a photo not made small yet follows, unless the day has changed again by then. */
async function share(json: string) {
  const mine = ++turn;
  if (!json) return void call('share', { json });
  const day = JSON.parse(json) as WidgetDay;
  const send = () => void call('share', { json: JSON.stringify({ ...day, meals: day.meals.map(({ photo, ...m }) => ({ ...m, pic: photo && plates.get(photo) })) }) });
  send();
  const missing = day.meals.flatMap((m) => (m.photo && !plates.has(m.photo) ? [m.photo] : []));
  if (!missing.length) return;
  await Promise.all(missing.map(async (id) => {
    const thumb = await mealThumb(id);
    if (thumb) plates.set(id, await base64(await avatarPhoto(thumb, 156)));
  }).map((p) => p.catch((e) => console.error('a plate for the widget could not be made', e))));
  if (mine === turn) send();
}

/** Where a widget, the menu of the app's icon or the control can land: ontrack://camera and so on. */
export type Place = 'camera' | 'write' | 'weigh' | 'train' | 'progress';

/** Once, as the app starts: the widgets and the nudge follow the day, the status bar follows the page, and a tap outside the app opens its place. */
export function start(on: Record<Place, () => void>) {
  toStore(widget).subscribe((json) => { if (json !== undefined) void share(json); });
  toStore(() => prefs.remind.lunch && db.ready && JSON.stringify(lunchNudge(db.live('meal').map((r) => r.data), today()))).subscribe((at) => {
    if (at || !prefs.remind.lunch || !prefs.lastUser) void call('remind', at ? { ...JSON.parse(at), title: t.lunch.title, body: t.lunch.line } : {});
  });

  // a finger lands before it does anything: the motor is awake by the time it does
  addEventListener('pointerdown', () => bridge().toNative('Ontrack', 'haptic', { kind: 'ready' }), { capture: true, passive: true });

  toStore(() => prefs.theme).subscribe((theme) => void call('theme', { theme }));
  // the camera is dark in either theme, so the clock over it turns white
  const bar = () => void bridge().nativePromise('SystemBars', 'setStyle', { style: (document.querySelector<HTMLElement>('#float .full .card[data-theme]') ?? document.documentElement).dataset.theme === 'dark' ? 'DARK' : 'LIGHT' });
  const seen = new MutationObserver(bar);
  seen.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  seen.observe(document.getElementById('float')!, { childList: true });
  bar();

  // Capacitor hands a scripted window straight to Safari, which cannot open the app's own pages; a link asks Ontrack.swift first
  window.open = (url) => { Object.assign(document.createElement('a'), { href: String(url), target: '_blank', rel: 'noopener' }).click(); return null; };

  // a tap can come before the store is open; someone with no plan yet gets the app as it is
  let asked: Place | null = null, ready = false;
  const open = () => { if (asked && ready) { const to = asked; asked = null; on[to]?.(); } };
  toStore(() => db.ready && !!db.get('profile', 'profile')).subscribe((yes) => { ready = yes; open(); });
  bridge().addListener<{ place: Place }>('Ontrack', 'open', ({ place }) => { asked = prefs.lastUser ? place : null; open(); });
}
