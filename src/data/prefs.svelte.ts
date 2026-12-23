// Per-device state, not synced: theme, text size, last tab, the last signed in user, the onboarding draft, the plans sheet due after onboarding, a dismissed program suggestion, and (M9a) the
// reminder cards, Thai dishes first, and whether Train asked the lifting experience.
import type { Draft } from '$features/onboarding/draft';
export type Theme = 'system' | 'light' | 'dark';
/** system follows the device text size, mapped onto one of the three levels */
export type FontSize = 'system' | 'm' | 'l' | 'xl';
/** the app's style (the owner, 20 Nov): Tray, the default, is R3's white cards holding grey boxes, with glass; Bento is flat
 *  (grey boxes on a white page, one radius, no glass). v2.2.0 stored 'default' and 'curvy': both read as Tray now */
export type Look = 'tray' | 'bento';
export type Tab = 0 | 1 | 2;
export const FONT_SCALE = { m: 1, l: 1.15, xl: 1.3 } as const;
// index.html reads the same key and fields before first paint
export const PREFS_KEY = 'ot-ui';

/** F23: which reminder cards Today shows, and from what time the nothing logged card does */
export type Remind = { meal: boolean; mealAt: string; checkin: boolean; easy: boolean };
interface Saved { theme: Theme; look: Look; fontSize: FontSize; tab: Tab; lastUser: string | null; lastEmail: string | null; draft: Draft | null; paywallDue: boolean; suggestOff: boolean; gapFolded: boolean; locationOk: boolean; remind: Remind; thai: boolean | null; liftAsked: boolean; stylePicked: boolean; guideHidden: boolean }
const DEFAULTS: Saved = {
  theme: 'system', look: 'tray', fontSize: 'system', tab: 0, lastUser: null, lastEmail: null, draft: null, paywallDue: false, suggestOff: false, gapFolded: false, locationOk: false,
  remind: { meal: true, mealAt: '13:00', checkin: true, easy: true }, thai: null, liftAsked: false, stylePicked: false, guideHidden: false,
};
const load = (): Saved => {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') }; }
  catch { return { ...DEFAULTS }; }
};

class Prefs {
  #s = $state<Saved>(load());

  get theme() { return this.#s.theme; }
  set theme(t: Theme) { this.#s.theme = t; this.#save(); applyTheme(); }
  get look(): Look { return this.#s.look === 'bento' ? 'bento' : 'tray'; }
  set look(v: Look) { this.#s.look = v; this.#save(); applyLook(); }
  /** the style on screen: the landing page always shows Tray, whatever was picked */
  #forced = $state<Look | null>(null);
  get tray() { return (this.#forced ?? this.look) === 'tray'; }
  force(v: Look | null) { this.#forced = v; applyLook(); }
  /** Today's one-time card offering the two styles has been answered */
  get stylePicked() { return this.#s.stylePicked; }
  set stylePicked(v: boolean) { this.#s.stylePicked = v; this.#save(); }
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
  /** onboarding answers before sign in, kept here so they survive the Google redirect (TECH-SPEC section 4) */
  get draft() { return this.#s.draft; }
  set draft(v: Draft | null) { this.#s.draft = v; this.#save(); }
  /** R5: this phone just saved a new plan, so the plans sheet shows once (the owner: the paywall after Save the plan) */
  get paywallDue() { return this.#s.paywallDue; }
  set paywallDue(v: boolean) { this.#s.paywallDue = v; this.#save(); }
  /** "Not now" on Train's suggested program (O1) */
  get suggestOff() { return this.#s.suggestOff; }
  set suggestOff(v: boolean) { this.#s.suggestOff = v; this.#save(); }
  /** R2: Today's suggestions folded to their title line (the owner's chevron) */
  get gapFolded() { return this.#s.gapFolded; }
  set gapFolded(v: boolean) { this.#s.gapFolded = v; this.#save(); }
  /** the one sentence about location was shown before the first location prompt (S1b, F17) */
  get locationOk() { return this.#s.locationOk; }
  set locationOk(v: boolean) { this.#s.locationOk = v; this.#save(); }
  /** the reminder cards (F23): set one field at a time, `prefs.remind = { ...prefs.remind, meal: false }` */
  get remind(): Remind { return { ...DEFAULTS.remind, ...this.#s.remind }; }
  set remind(v: Remind) { this.#s.remind = v; this.#save(); }
  /** Thai dishes first in search: null follows the phone's languages */
  get thai() { return this.#s.thai; }
  set thai(v: boolean | null) { this.#s.thai = v; this.#save(); }
  /** Train asked the lifting experience in context (M9a), once per phone and account */
  /** R6: the first-week guide hidden on this phone, for this account (cleared on sign out) */
  get guideHidden() { return this.#s.guideHidden; }
  set guideHidden(v: boolean) { this.#s.guideHidden = v; this.#save(); }
  get liftAsked() { return this.#s.liftAsked; }
  set liftAsked(v: boolean) { this.#s.liftAsked = v; this.#save(); }
  #save() { try { localStorage.setItem(PREFS_KEY, JSON.stringify($state.snapshot(this.#s))); } catch { /* private mode */ } }
}

export const prefs = new Prefs();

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

/** the style on <html data-look>, as index.html sets it before first paint; the page colour can change with it */
export function applyLook() {
  document.documentElement.dataset.look = prefs.tray ? 'tray' : 'bento';
  paintTop();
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

// U1b: the status bar continues the colour at the top of the screen (the owner, feedback 1): the canvas, or the landing
// hero's sky. theme-color for Safari up to 18, and the page's background for Safari 26, which samples it instead. L3: the
// body's as well as the root's, since Safari blends the body's background over the root's and the body's canvas showed
// as the owner's white bar
// L4: or a function giving the colour, for the landing page, whose colour follows the section at the top of the screen
let top: string | (() => string) = '--canvas';
export function topColour(token: string | (() => string) = '--canvas') {
  top = token;
  paintTop();
}
function paintTop() {
  const root = document.documentElement;
  const colour = typeof top === 'function' ? top() : getComputedStyle(root).getPropertyValue(top).trim();
  if (!colour) return;
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', colour));
  root.style.backgroundColor = document.body.style.backgroundColor = top === '--canvas' ? '' : colour;
}
media?.addEventListener('change', applyTheme);
