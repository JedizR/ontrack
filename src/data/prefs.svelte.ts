// Per-device state, not synced: theme, text size, last tab, the last signed in user, the onboarding draft, the plans sheet due after onboarding, a dismissed program suggestion, and the
// reminder cards, Thai dishes first, when a day ends, and whether Train asked the lifting experience.
import { setDayEnd, type DayEnd } from '$core/dates';
import { thaiByLanguage } from '$core/tables/foods';
import type { Draft } from '$core/draft';
import type { Program } from '$core/records';
export type Theme = 'system' | 'light' | 'dark';
/** system follows the device text size, mapped onto one of the three levels */
export type FontSize = 'system' | 'm' | 'l' | 'xl';
export type Tab = 0 | 1 | 2;
export const FONT_SCALE = { m: 1, l: 1.2, xl: 1.4 } as const;
// index.html reads the same key and fields before first paint
export const PREFS_KEY = 'ot-ui';

/** F23: which reminder cards Today shows. `lunch`: the iPhone app's one
 *  notification, set by `lunch()` in native.ts */
export type Remind = { checkin: boolean; easy: boolean; lunch: boolean };
interface Saved { theme: Theme; fontSize: FontSize; tab: Tab; lastUser: string | null; lastEmail: string | null; draft: Draft | null; paywallDue: boolean; suggestOff: boolean; badges: ('photo' | number)[] | null; locationOk: boolean; remind: Remind; thai: boolean | null; liftAsked: boolean; guideHidden: boolean; dayEnds: DayEnd; away: Record<string, string>; threw: boolean; lastProgram: Program | null }
const DEFAULTS: Saved = {
  theme: 'system', fontSize: 'system', tab: 0, lastUser: null, lastEmail: null, draft: null, paywallDue: false, suggestOff: false, badges: null, locationOk: false,
  remind: { checkin: true, easy: true, lunch: false }, thai: null, liftAsked: false, guideHidden: false, dayEnds: 0, away: {}, threw: false, lastProgram: null,
};
const load = (): Saved => {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') }; }
  catch { return { ...DEFAULTS }; }
};

class Prefs {
  #s = $state<Saved>(load());

  get theme() { return this.#s.theme; }
  set theme(t: Theme) { this.#s.theme = t; this.#save(); soft(applyTheme); }
  get fontSize(): FontSize { return this.#s.fontSize; }
  set fontSize(v: FontSize) { this.#s.fontSize = v; this.#save(); soft(applyFontSize); }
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
  /** the hour a day ends, for people who eat past midnight; what is logged already keeps its day (`view.tick()` shows it at once) */
  get dayEnds() { return this.#s.dayEnds; }
  set dayEnds(v: DayEnd) { this.#s.dayEnds = v; this.#save(); setDayEnd(v); }
  /** what was thrown off the pile on Today, and the day it was: it may come back another day */
  get away() { return this.#s.away; }
  set away(v: Record<string, string>) { this.#s.away = v; this.#save(); }
  /** a card was thrown away once, so nobody has to be shown how again */
  get threw() { return this.#s.threw; }
  set threw(v: boolean) { this.#s.threw = v; this.#save(); }
  /** the first-week guide hidden on this phone, for this account (cleared on sign out) */
  get guideHidden() { return this.#s.guideHidden; }
  set guideHidden(v: boolean) { this.#s.guideHidden = v; this.#save(); }
  /** Train asked the lifting experience in context, once per phone and account */
  get liftAsked() { return this.#s.liftAsked; }
  set liftAsked(v: boolean) { this.#s.liftAsked = v; this.#save(); }
  /** the program the one on Train took the place of, to go back to */
  get lastProgram() { return this.#s.lastProgram; }
  set lastProgram(v: Program | null) { this.#s.lastProgram = v; this.#save(); }
  /** The account's own answers leave with it: the next one on this phone starts clean. The look, the text size and the reminders stay. */
  forget() {
    const { lastUser, lastEmail, paywallDue, suggestOff, liftAsked, guideHidden, badges, locationOk, away, lastProgram } = DEFAULTS;
    Object.assign(this.#s, { lastUser, lastEmail, paywallDue, suggestOff, liftAsked, guideHidden, badges, locationOk, away, lastProgram });
    this.#save();
    try { localStorage.removeItem('ot-snap'); } catch { /* private mode */ } // their Today, painted at the next start (src/ui/snap.ts)
  }
  #save() { try { localStorage.setItem(PREFS_KEY, JSON.stringify($state.snapshot(this.#s))); } catch { /* private mode */ } }
}

export const prefs = new Prefs();
setDayEnd(prefs.dayEnds);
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

/** A new look or text size comes in as one soft cross fade of the screen, where the browser has one. */
function soft(change: () => void) {
  if (typeof document === 'undefined' || !('startViewTransition' in document)) return change();
  document.startViewTransition(change).ready.catch(() => undefined); // skipped by the next tap: the change is made all the same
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
