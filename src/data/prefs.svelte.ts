// Per-device state, not synced: theme, text size, last tab, the last signed in user, the onboarding draft, the plans sheet due after onboarding, a dismissed program suggestion, and the
// reminder cards, Thai dishes first, and whether Train asked the lifting experience.
import { thaiByLanguage } from '$core/tables/foods';
import type { Draft } from '$core/draft';
export type Theme = 'system' | 'light' | 'dark';
/** system follows the device text size, mapped onto one of the three levels */
export type FontSize = 'system' | 'm' | 'l' | 'xl';
export type Tab = 0 | 1 | 2;
export const FONT_SCALE = { m: 1, l: 1.15, xl: 1.3 } as const;
// index.html reads the same key and fields before first paint
export const PREFS_KEY = 'ot-ui';

/** F23: which reminder cards Today shows. `lunch`: the iPhone app's one
 *  notification, set by `lunch()` in native.ts */
export type Remind = { checkin: boolean; easy: boolean; lunch: boolean };
interface Saved { theme: Theme; fontSize: FontSize; tab: Tab; lastUser: string | null; lastEmail: string | null; draft: Draft | null; paywallDue: boolean; suggestOff: boolean; badges: ('photo' | number)[] | null; locationOk: boolean; remind: Remind; thai: boolean | null; liftAsked: boolean; guideHidden: boolean }
const DEFAULTS: Saved = {
  theme: 'system', fontSize: 'system', tab: 0, lastUser: null, lastEmail: null, draft: null, paywallDue: false, suggestOff: false, badges: null, locationOk: false,
  remind: { checkin: true, easy: true, lunch: false }, thai: null, liftAsked: false, guideHidden: false,
};
const load = (): Saved => {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') }; }
  catch { return { ...DEFAULTS }; }
};

class Prefs {
  #s = $state<Saved>(load());

  get theme() { return this.#s.theme; }
  set theme(t: Theme) { this.#s.theme = t; this.#save(); applyTheme(); }
  get fontSize(): FontSize { return this.#s.fontSize; }
  set fontSize(v: FontSize) { this.#s.fontSize = v; this.#save(); applyFontSize(); }
  /** the last tab is remembered per device */
  get tab(): Tab { return this.#s.tab; }
  set tab(v: Tab) { this.#s.tab = v; this.#save(); }
  /** whose local store opens at start, before the session is restored */
  get lastUser() { return this.#s.lastUser; }
  set lastUser(v: string | null) { this.#s.lastUser = v; this.#save(); }
  get lastEmail() { return this.#s.lastEmail; }
  set lastEmail(v: string | null) { this.#s.lastEmail = v; this.#save(); }
  /** onboarding answers before sign in, kept here so they survive the Google redirect (docs/ARCHITECTURE.md) */
  get draft() { return this.#s.draft; }
  set draft(v: Draft | null) { this.#s.draft = v; this.#save(); }
  /** this phone just saved a new plan, so the plans sheet shows once (the owner: the paywall after Save the plan) */
  get paywallDue() { return this.#s.paywallDue; }
  set paywallDue(v: boolean) { this.#s.paywallDue = v; this.#save(); }
  /** "Not now" on Train's suggested program */
  get suggestOff() { return this.#s.suggestOff; }
  set suggestOff(v: boolean) { this.#s.suggestOff = v; this.#save(); }
  /** the badges this phone has already celebrated; null before the first look */
  get badges() { return this.#s.badges; }
  set badges(v: ('photo' | number)[] | null) { this.#s.badges = v; this.#save(); }
  /** the one sentence about location was shown before the first location prompt */
  get locationOk() { return this.#s.locationOk; }
  set locationOk(v: boolean) { this.#s.locationOk = v; this.#save(); }
  /** the reminder cards (F23): set one field at a time, `prefs.remind = { ...prefs.remind, easy: false }` */
  get remind(): Remind { return { ...DEFAULTS.remind, ...this.#s.remind }; }
  set remind(v: Remind) { this.#s.remind = v; this.#save(); }
  /** Thai dishes first in search: null follows the phone's languages */
  get thai() { return this.#s.thai; }
  set thai(v: boolean | null) { this.#s.thai = v; this.#save(); }
  /** the first-week guide hidden on this phone, for this account (cleared on sign out) */
  get guideHidden() { return this.#s.guideHidden; }
  set guideHidden(v: boolean) { this.#s.guideHidden = v; this.#save(); }
  /** Train asked the lifting experience in context, once per phone and account */
  get liftAsked() { return this.#s.liftAsked; }
  set liftAsked(v: boolean) { this.#s.liftAsked = v; this.#save(); }
  /** The account's own answers leave with it: the next one on this phone starts clean. The look, the text size and the reminders stay. */
  forget() {
    const { lastUser, lastEmail, paywallDue, suggestOff, liftAsked, guideHidden, badges, locationOk } = DEFAULTS;
    Object.assign(this.#s, { lastUser, lastEmail, paywallDue, suggestOff, liftAsked, guideHidden, badges, locationOk });
    this.#save();
    try { localStorage.removeItem('ot-snap'); } catch { /* private mode */ } // their Today, painted at the next start (src/ui/snap.ts)
  }
  #save() { try { localStorage.setItem(PREFS_KEY, JSON.stringify($state.snapshot(this.#s))); } catch { /* private mode */ } }
}

export const prefs = new Prefs();
/** Thai dishes first in search: the phone's languages include Thai, unless Settings says otherwise. */
export const thaiFirst = () => prefs.thai ?? thaiByLanguage();

/**
 * The device's text size as one of our three levels. iPhone: Dynamic Type via WebKit's -apple-system-body
 * (17px is the standard "Large" size). Elsewhere: the browser's default font size (16px standard).
 */
export function deviceFontLevel(): 'm' | 'l' | 'xl' {
  const probe = document.createElement('span');
  probe.style.cssText = 'position:absolute;visibility:hidden;font:-apple-system-body';
  const apple = probe.style.font !== '';
  if (!apple) probe.style.cssText = 'position:absolute;visibility:hidden;font-size:medium';
  document.documentElement.appendChild(probe);
  const px = parseFloat(getComputedStyle(probe).fontSize) || 16;
  probe.remove();
  const base = apple ? 17 : 16;
  return px <= base ? 'm' : px <= base + 3 ? 'l' : 'xl';
}


export function applyFontSize() {
  const level = prefs.fontSize === 'system' ? deviceFontLevel() : prefs.fontSize;
  document.documentElement.style.setProperty('--fs', String(FONT_SCALE[level]));
  document.documentElement.dataset.fs = level;
}

const media = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;
export function applyTheme() {
  document.documentElement.dataset.theme = prefs.theme === 'system' ? (media?.matches ? 'dark' : 'light') : prefs.theme;
  paintTop();
}

// the status bar continues the page: theme-color, the canvas's own colour
function paintTop() {
  const colour = getComputedStyle(document.documentElement).getPropertyValue('--canvas').trim();
  if (colour) document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', colour));
}
media?.addEventListener('change', applyTheme);
