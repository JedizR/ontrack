// The one place the web code meets the iPhone app around it (ios/App/App/Ontrack.swift, docs/IOS.md). In a browser
// `__NATIVE__` is false and the build drops all of this but a plain fetch.
import { toStore } from 'svelte/store';
import * as t from '$words';
import { addDays, lastWeek, today } from '$core/dates';
import { dayView, planFor } from '$core/day';
import { lunchNudge } from '$core/lunch';
import { db } from './store.svelte';
import { prefs } from './prefs.svelte';

export const SERVER = 'https://ontrack-black.vercel.app';
type Bridge = { nativePromise<T>(plugin: string, method: string, options?: object): Promise<T>; addListener(plugin: string, event: string, on: () => void): void };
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

export const haptic = (kind: 'tap' | 'done') => void call('haptic', { kind });

/** The lunch nudge, on or off; answers with what it now is. On asks iOS to allow notifications, and stays off without. */
export async function lunch(on: boolean): Promise<boolean> {
  const lunch = on && (await call<{ ok: boolean }>('allow')).ok;
  prefs.remind = { ...prefs.remind, lunch };
  return lunch;
}

/** Today for the widget, '' when signed out; undefined while the store opens, so the last numbers stay. */
function widget() {
  if (!db.ready) return prefs.lastUser ? undefined : '';
  const profile = db.get('profile', 'profile'), plans = db.live('plan'), date = today();
  if (!profile || !plans.length) return '';
  const sessions = db.get('program', 'program')?.sessions ?? [], logs = db.live('slog').map((r) => r.data), meals = db.live('meal').map((r) => r.data);
  const day = (date: string) => dayView({ plan: planFor(plans, date)!, sex: profile.sex, mode: profile.calorieMode, date, sessions, logs, meals: meals.filter((m) => m.date === date) });
  const { eaten: { kcal }, zone } = day(date);
  return JSON.stringify({
    date, kcal: Math.round(kcal), done: kcal >= zone[0] && kcal <= zone[1],
    targets: [0, 1, 2, 3, 4, 5, 6].map((n) => day(addDays(date, n)).target),
    days: Object.fromEntries(lastWeek(date).filter((d) => meals.some((m) => m.date === d)).map((d) => [d, day(d).counts])),
  });
}

/** Once, as the app starts: the widget and the nudge follow the day, the status bar follows the page, and the widget's tap opens the camera. */
export function start(openCamera: () => void) {
  toStore(widget).subscribe((json) => { if (json !== undefined) void call('share', { json }); });
  toStore(() => prefs.remind.lunch && db.ready && JSON.stringify(lunchNudge(db.live('meal').map((r) => r.data), today()))).subscribe((at) => {
    if (at || !prefs.remind.lunch || !prefs.lastUser) void call('remind', at ? { ...JSON.parse(at), title: t.lunch.title, body: t.lunch.line } : {});
  });

  toStore(() => prefs.theme).subscribe((theme) => void call('theme', { theme }));
  // the camera is dark in either theme, so the clock over it turns white
  const bar = () => void bridge().nativePromise('SystemBars', 'setStyle', { style: (document.querySelector<HTMLElement>('.full > [data-theme]') ?? document.documentElement).dataset.theme === 'dark' ? 'DARK' : 'LIGHT' });
  const seen = new MutationObserver(bar);
  seen.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  seen.observe(document.getElementById('float')!, { childList: true });
  bar();

  // Capacitor hands a scripted window straight to Safari, which cannot open the app's own pages; a link asks Ontrack.swift first
  window.open = (url) => { Object.assign(document.createElement('a'), { href: String(url), target: '_blank', rel: 'noopener' }).click(); return null; };

  // a tap can come before the store is open; someone with no plan yet gets the app as it is
  let asked = false, ready = false;
  const open = () => { if (asked && ready) { asked = false; openCamera(); } };
  toStore(() => db.ready && !!db.get('profile', 'profile')).subscribe((on) => { ready = on; open(); });
  bridge().addListener('Ontrack', 'camera', () => { asked = !!prefs.lastUser; open(); });
}
