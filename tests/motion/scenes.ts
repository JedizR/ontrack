// Every animation in the app, as something a person does and what has to move because of it. tests/e2e/motion.spec.ts plays each
// one on a production build and measures it frame by frame (watch.ts); `pnpm film <name>` shows it as a strip of pictures.
// tests/unit/motion.test.ts fails when a file moves something and no scene here says it proves it.
import type { Page } from '@playwright/test';
import { befriend, openFriends, person, quietTiles, scene as map, shareAt } from '../e2e/social';
import { MEALS, open, openDraft, openFresh, openSeeded, longAccount, SEED, seedAccount, space, SUPPLEMENTS, TODAY, useSpace, withPrefs } from '../e2e/helpers';
import type { Move, What } from './watch';

export type Scene = {
  name: string;
  /** the files whose motion this proves */
  of: string[];
  open: (page: Page) => Promise<unknown>;
  act: (page: Page) => Promise<unknown>;
  moves: Move[];
  /** how long to watch, in ms */
  ms?: number;
  /** a camera or a microphone: played in Chromium, which can pretend to have one */
  camera?: true;
};

// ----- ways to get somewhere -----
const id = (t: string) => `[data-testid="${t}"]`;
const on = (page: Page, t: string) => page.getByTestId(t).first();
const still = (page: Page, ms = 900) => page.waitForTimeout(ms);
type Seed = NonNullable<Parameters<typeof open>[2]>[number];
/** the app with these records, the badges they earn already seen, then a tap on each of these */
const app = (records: Seed[] = MEALS, ...taps: string[]) => async (page: Page) => {
  await withPrefs(page, { badges: ['photo', 3, 7, 14, 30, 60, 100] });
  await open(page, '/', records);
  await still(page, 1300);
  for (const t of taps) { await on(page, t).click(); await still(page, 800); }
};
const seeded = (...taps: string[]) => async (page: Page) => {
  await withPrefs(page, { badges: ['photo', 3, 7, 14, 30, 60, 100] });
  await openSeeded(page, 'need_data');
  await still(page, 1300);
  for (const t of taps) { await on(page, t).click(); await still(page, 900); }
};
/** the same, with a check-in that asks for a new target, opened */
const asked = (...taps: string[]) => async (page: Page) => {
  await withPrefs(page, { badges: ['photo', 3, 7, 14, 30, 60, 100] });
  await openSeeded(page, 'raise');
  await still(page, 1300);
  for (const t of ['tab-2', 'checkin-ready', ...taps]) { await on(page, t).click(); await still(page, 900); }
};
const A = { goal: 'lose', sex: 'male', birthYear: 1996, heightCm: 175, weightKg: 78, neat: 'light', days: 3, kind: 'lifting', experience: 'beginner', screening: { pregnant: false, medical: false, eatingDisorder: false } } as const;
const draft = (at: string, more = {}) => async (page: Page) => { await openDraft(page, { ...A, ...more, at } as never); await still(page, 1300); };
/** an answer that takes as long as a real one */
const slow = (page: Page, url: string, ms: number) => page.route(url, async (r) => { await new Promise((ok) => setTimeout(ok, ms)); await r.continue(); });
const tap = (t: string) => (page: Page) => on(page, t).click();
/** the app opened for the first time, some sentences on */
const met = (...taps: string[]) => async (page: Page) => {
  await useSpace(page, space('welcome'));
  await page.goto('/?welcome');
  await page.locator('.stage.arrived').waitFor();
  await still(page, 1500);
  for (const t of taps) { await on(page, t).click(); await still(page, 3600); }
};
/** its plates come in again: they came before anything could watch them */
const arrive = (page: Page) => page.evaluate(() => new Promise<void>((done) => {
  const stage = document.querySelector('.stage')!, set = (here: boolean) => { stage.classList.toggle('arrived', here); };
  set(false);
  for (const a of stage.getAnimations({ subtree: true })) a.finish();
  const { take } = window as unknown as { take?: { times: number[]; tracks: unknown[][] } };
  if (take) for (const t of [take.times, ...take.tracks]) t.length = 0;
  requestAnimationFrame(() => { set(true); done(); });
}));
/** the mouse as a finger, pressed on something and drawn across from there, not lifted */
const finger = async (page: Page, t: string, dx: number, dy: number) => {
  const b = (await on(page, t).boundingBox())!, x = b.x + b.width / 2, y = b.y + b.height / 2;
  await page.mouse.move(x, y); await page.mouse.down();
  for (let k = 1; k <= 20; k++) { await page.mouse.move(x + (dx * k) / 20, y + (dy * k) / 20); await still(page, 12); }
};
const LIFTS: Seed = { collection: 'program', id: 'program', updatedAt: 2, data: { name: 'Upper lower 4 days', sessions: [0, 2, 4, 5].map((weekday, i) => ({ key: `s${i}`, weekday, name: i % 2 ? 'Lower A' : 'Upper A', type: 'strength', minutes: 60, intensity: 'moderate', exercises: [{ exerciseId: 'bench-press', sets: 4, repsMin: 6, repsMax: 8 }, { exerciseId: 'db-fly', sets: 3, repsMin: 10, repsMax: 12 }] })) } };
/** the training week's last days in the middle of the screen */
const week = async (page: Page) => { await app([LIFTS], 'tab-1')(page); await on(page, 'train-day-5').evaluate((el) => el.scrollIntoView({ block: 'center' })); await still(page, 300); };
/** a meal of the day opened, then a tap on each of these */
const bowl = async (page: Page, ...taps: string[]) => { await app()(page); await page.locator(`${id('meals')} button`).filter({ hasText: 'Chicken rice bowl' }).click(); await still(page, 1000); for (const t of taps) { await on(page, t).click(); await still(page, 900); } };
/** a finger that stays on a meal of the day until it lifts off the page */
const held = async (page: Page) => { await page.locator(`${id('meals')} button`).filter({ hasText: 'Chicken rice bowl' }).evaluate((el) => { const r = el.getBoundingClientRect(), p = { clientX: r.x + 60, clientY: r.y + 20 }; el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, ...p })); el.dispatchEvent(Object.assign(new Event('touchstart', { bubbles: true }), { touches: [p], changedTouches: [p] })); }); };
/** the seeded plan, holding weight: what asks how long someone has lifted */
const HOLD: Seed = { collection: 'plan', id: 'seed-plan', updatedAt: 2, data: { ...(SEED[1].data as object), goal: 'maintain', ratePctPerWeek: 0, delta: 0 } };

/** A finger drawn across the glass over `ms`, as touch events: WebKit has no other way to send them. */
export const drag = (page: Page, el: string, dx: number, dy: number, ms = 260, lift = true) => page.evaluate(({ el, dx, dy, ms, lift }) => new Promise<void>((done) => {
  const target = document.querySelector(el)!, r = target.getBoundingClientRect(), x = Math.min(innerWidth - 12, Math.max(12, r.x + r.width / 2)), y = Math.min(innerHeight - 12, r.y + Math.min(24, r.height / 2));
  const fire = (type: string, k: number) => {
    const p = { clientX: x + dx * k, clientY: y + dy * k }, e = new Event(type, { bubbles: true, cancelable: true });
    Object.assign(e, { touches: type === 'touchend' ? [] : [p], changedTouches: [p] });
    target.dispatchEvent(e);
  };
  fire('touchstart', 0);
  const t0 = performance.now();
  const step = (now: number) => {
    const k = Math.min(1, Math.max(0, (now - t0) / ms));
    fire('touchmove', k);
    if (k < 1) requestAnimationFrame(step); else { if (lift) fire('touchend', 1); done(); }
  };
  requestAnimationFrame(step);
}), { el, dx, dy, ms, lift });

/** The page scrolled by hand from one place to another. */
const scroll = (from: string, to: string, ms: number) => (page: Page) => page.evaluate(({ from, to, ms }) => new Promise<void>((done) => {
  const at = (s: string) => (s === 'top' ? 0 : s === 'held' ? document.querySelector('.go')!.clientHeight - innerHeight : document.querySelector(s)!.getBoundingClientRect().bottom + scrollY - innerHeight);
  const a = at(from), b = at(to), t0 = performance.now();
  const step = (now: number) => { const k = Math.min(1, (now - t0) / ms); scrollTo(0, a + (b - a) * k); if (k < 1) requestAnimationFrame(step); else done(); };
  requestAnimationFrame(step);
}), { from, to, ms });
/** Plays an arrival again: it ran before anything could watch it. */
const again = (el: string) => (page: Page) => page.evaluate((el) => { for (const n of document.querySelectorAll<HTMLElement>(el)) { n.style.animation = 'none'; n.getBoundingClientRect(); n.style.animation = ''; }
  const { take } = window as unknown as { take?: { times: number[]; tracks: unknown[][] } };   // what it was before is another life
  if (take) for (const t of [take.times, ...take.tracks]) t.length = 0;
}, el);

// ----- what to look at -----
const m = (el: string, what: What, more: Partial<Move> = {}): Move => ({ el, what, ...more });
const dot = (group: string, what: What = 'x') => m(`${group} > .here`, what);
const css = (el: string, prop: string, more: Partial<Move> = {}) => m(el, 'style', { css: prop, ...more });
// (a line that opens into a ring is read by its height: its points are counted from another place from then on)
const INK = `${id('line')} path:first-child`, DOT = `${id('line')} [data-dot]`;

export const SCENES: Scene[] = [
  // ----- the landing page -----
  { name: 'arrive', of: ['features/landing/Landing.svelte'], open: async (p) => { await openFresh(p); await still(p, 1600); }, act: again('.go .in'), ms: 2100, moves: [m('.go .in', 'opacity'), m('.go .in', 'y'), css('.go .in', 'rotate'), m('.go .main img', 'w')] },
  {
    name: 'plate', of: ['features/landing/Landing.svelte', 'ui/Count.svelte'], open: async (p) => { await openFresh(p); await still(p, 1600); }, act: scroll('top', 'held', 3600), ms: 1500,
    moves: [m('.go .main', 'x'), m('.go .main', 'w'), m('.go .plate:not(.main)', 'x', { gone: true }), m('.go .plate:not(.main) .soft', 'opacity'), m('.go .main .soft', 'opacity', { back: true }), m('.go .words', 'opacity', { gone: true }), m('.frame', 'opacity'), m('.frame', 'w'), m('.shot-title', 'opacity'), m('.lens', 'opacity', { back: true }), m('.aim', 'w', { gone: true }), m('.button i', 'w', { gone: true }), m('.day', 'opacity'), m('.day .text-hero', 'text')],
  },
  {
    name: 'scenes', of: ['features/landing/Landing.svelte'], open: async (p) => { await openFresh(p); await still(p, 1200); await scroll('top', 'held', 200)(p); await still(p, 1200); }, act: scroll('held', id('landing-end'), 5200), ms: 1800,
    moves: [m(`${id('landing-thai')} .up`, 'opacity'), css('.roll', 'rotate'), css('.roll', 'translate'), css('.seat', 'translate'), css('.seat', 'rotate'), css(`${id('landing-table')} .bg-done`, 'scale'), m(`${id('landing-check')} .text-hero`, 'text'), m(`${id('landing-move')} .text-hero`, 'text'), css('.end .plate', 'translate'), m('.stay', 'opacity', { gone: true })],
  },
  {
    name: 'start', of: ['features/landing/Landing.svelte', 'features/onboarding/Line.svelte', 'features/onboarding/Say.svelte'], open: async (p) => { await openFresh(p); await still(p, 1800); }, act: tap('landing-start'), ms: 2000,
    moves: [css(id('landing-dot'), 'clip-path', { gone: true }), m(id('landing'), 'opacity', { gone: true }), m('.go .plate', 'x', { gone: true }), m(DOT, 'x'), m(DOT, 'y'), m(INK, 'shape'), m('.say', 'opacity'), m(`${id('step-goal')} [data-answers]`, 'opacity')],
  },

  // ----- the app opened for the first time -----
  { name: 'welcome', of: ['features/onboarding/Welcome.svelte'], open: met(), act: arrive, ms: 1500, moves: [m('.stage .main', 'y'), m('.stage .main', 'w'), m('.stage .main', 'opacity'), m('.stage .plate:not(.main)', 'x')] },
  {
    name: 'welcome-ring', of: ['features/onboarding/Welcome.svelte', 'features/onboarding/Line.svelte'], open: met(), act: tap('continue'), ms: 3600,
    moves: [m(INK, 'shape'), m(DOT, 'x'), m(DOT, 'y'), m('.stage .main', 'w'), m('.stage .plate:not(.main)', 'x'), m('.stage .plate:not(.main) .sharp', 'opacity'), m('.stage .main .sharp', 'opacity'), m('.stage .shade', 'opacity'), m('.stage .comes', 'opacity'), m(id('welcome-number'), 'text')],
  },
  {
    name: 'welcome-week', of: ['features/onboarding/Welcome.svelte', 'features/onboarding/Line.svelte'], open: met('continue'), act: tap('continue'), ms: 3200,
    moves: [m(INK, 'h'), m(DOT, 'x'), m(DOT, 'y'), css('.stage .main', 'translate'), css('.stage .main', 'rotate'), m('.stage .comes', 'opacity'), m(id('welcome-target'), 'text')],
  },
  { name: 'welcome-swipe', of: ['features/onboarding/Welcome.svelte', 'features/onboarding/Line.svelte'], open: met('continue'), act: (p) => drag(p, '.stage', -46, 0, 300), ms: 1100, moves: [m('.stage .main', 'x', { back: true }), m(DOT, 'x', { back: true })] },
  { name: 'welcome-on', of: ['features/onboarding/Onboarding.svelte', 'features/onboarding/Say.svelte'], open: met('continue', 'continue'), act: tap('continue'), ms: 1600, moves: [m(`div:has(> ${id('welcome')})`, 'opacity', { gone: true }), m(INK, 'shape'), m(DOT, 'x'), m(`${id('step-goal')} .say:last-child`, 'opacity'), m(`${id('step-goal')} [data-answers]`, 'opacity'), m(id('way'), 'opacity')] },

  // ----- the questions -----
  { name: 'goal', of: ['ui/dot.ts', 'ui/Words.svelte', 'features/onboarding/Line.svelte', 'features/onboarding/Onboarding.svelte'], open: draft('goal', { goal: undefined }), act: tap('choice-lose'), ms: 1300, moves: [m(INK, 'shape'), m(DOT, 'y'), css(`${id('step-goal')} [role=radiogroup] > .here`, 'scale'), m(`${id('choice-lose')} span span`, 'x'), m(`${id('continue')} > span`, 'w'), css(`${id('way')} circle:last-child`, 'stroke-dashoffset')] },
  { name: 'another', of: ['ui/dot.ts', 'ui/Words.svelte'], open: draft('goal'), act: tap('choice-maintain'), ms: 1200, moves: [m(INK, 'shape'), m(DOT, 'y'), m(`${id('step-goal')} [role=radiogroup] > .here`, 'y'), m(`${id('choice-lose')} span span`, 'x'), m(`${id('choice-maintain')} span span`, 'x')] },
  { name: 'ticks', of: ['ui/Words.svelte'], open: draft('screening', { screening: undefined }), act: tap('screen-medical'), moves: [m(`${id('screen-medical')} .mark`, 'w')] },
  { name: 'next', of: ['features/onboarding/Onboarding.svelte', 'features/onboarding/Say.svelte', 'features/onboarding/Line.svelte'], open: draft('sex'), act: tap('continue'), ms: 1500, moves: [m(`div:has(> ${id('step-sex')})`, 'opacity', { gone: true }), m(id('step-sex'), 'x', { gone: true }), m(`${id('step-born')} .say:last-child`, 'opacity'), m(`${id('step-born')} [data-answers]`, 'opacity'), m(INK, 'shape'), m(DOT, 'x'), css(`${id('way')} circle:last-child`, 'stroke-dashoffset')] },
  // a finger on a question: it goes along, leaves from there, and the next is there; let go too soon, it comes back
  { name: 'onward-swipe', of: ['features/onboarding/Onboarding.svelte', 'ui/swipe.ts'], open: draft('sex'), act: (p) => drag(p, `${id('step-sex')} h1`, -130, 0, 200), ms: 1600, moves: [m(id('step-sex'), 'x', { gone: true }), m(`div:has(> ${id('step-sex')})`, 'opacity', { gone: true }), m(`${id('step-born')} .say:last-child`, 'opacity'), m(INK, 'shape'), m(DOT, 'x')] },
  { name: 'swipe-kept', of: ['features/onboarding/Onboarding.svelte'], open: draft('sex'), act: (p) => drag(p, `${id('step-sex')} h1`, -44, 0, 400), ms: 1100, moves: [m(id('step-sex'), 'x', { back: true })] },
  { name: 'beat', of: ['features/onboarding/Line.svelte'], open: draft('sex', { sex: 'female' }), act: tap('choice-male'), ms: 1200, moves: [m(INK, 'shape')] },
  { name: 'back', of: ['features/onboarding/Onboarding.svelte'], open: draft('born'), act: tap('back'), ms: 1500, moves: [m(`div:has(> ${id('step-born')})`, 'opacity', { gone: true }), m(`${id('step-sex')} .say`, 'opacity'), m(INK, 'shape')] },
  { name: 'nudge', of: ['features/onboarding/Onboarding.svelte'], open: draft('goal', { goal: undefined }), act: (p) => on(p, 'continue').click({ force: true }), ms: 700, moves: [m('[data-answers]', 'x', { back: true })] },
  {
    name: 'ruler', of: ['ui/Ruler.svelte', 'features/onboarding/Line.svelte'], open: draft('height'), ms: 1500,
    act: async (p) => { const b = (await p.locator(`${id('ruler-height')} [role=slider]`).boundingBox())!, x = b.x + b.width / 2, y = b.y + 24; await p.mouse.move(x, y); await p.mouse.down(); for (let i = 1; i <= 24; i++) { await p.mouse.move(x - i * 7, y); await p.waitForTimeout(14); } await p.waitForTimeout(500); await p.mouse.up(); },
    moves: [m(`${id('ruler-height')} [role=slider] > div`, 'x'), m(`${id('ruler-height')} .num.invisible`, 'text'), m(`${id('ruler-height')} [role=slider] + span`, 'w', { back: true }), m(INK, 'shape')],
  },
  {
    name: 'flick', of: ['ui/Ruler.svelte'], open: draft('weight'), ms: 1900,   // let go while moving, it glides on and stops on a tick
    act: async (p) => { const b = (await p.locator(`${id('ruler-weight')} [role=slider]`).boundingBox())!, x = b.x + b.width / 2, y = b.y + 24; await p.mouse.move(x, y); await p.mouse.down(); for (let i = 1; i <= 8; i++) { await p.mouse.move(x - i * 13, y); await p.waitForTimeout(12); } await p.mouse.up(); },
    moves: [m(`${id('ruler-weight')} [role=slider] > div`, 'x'), m(INK, 'shape')],
  },
  { name: 'units', of: ['ui/Segmented.svelte'], open: draft('height'), act: (p) => p.getByRole('radio', { name: 'Imperial' }).click(), moves: [dot(`${id('step-height')} [role=radiogroup]`)] },
  { name: 'week', of: ['features/onboarding/Onboarding.svelte'], open: draft('days', { days: 2 }), act: tap('days-7'), ms: 1200, moves: [m(INK, 'shape'), dot(`${id('step-days')} [role=radiogroup]`), dot(`${id('step-days')} [role=radiogroup]`, 'y')] },
  { name: 'so-far', of: ['features/onboarding/Onboarding.svelte', 'ui/Count.svelte'], open: draft('days', { days: undefined }), act: tap('days-5'), ms: 1200, moves: [m(id('so-far-value'), 'text')] },
  { name: 'so-far-arrives', of: ['features/onboarding/Onboarding.svelte'], open: draft('weight', { weightKg: undefined }), act: tap('continue'), ms: 1200, moves: [m(id('so-far'), 'opacity')] },
  {
    name: 'ring', of: ['features/onboarding/Line.svelte', 'features/onboarding/Plan.svelte', 'ui/Meter.svelte'], open: draft('experience', { goal: 'gain' }), act: tap('continue'), ms: 7600,
    moves: [m(INK, 'h', { gone: true }), m(DOT, 'x', { gone: true }), m(DOT, 'y', { gone: true }), css(`${id('meter')} path:nth-of-type(2)`, 'stroke-dasharray'), m(id('build-line'), 'y', { gone: true }), m(id('plan-count'), 'text'), m(id('plan-count'), 'y'), m(`.rise:has(${id('tune-goalweight')})`, 'opacity')],
  },
  {
    // the plan's ring is Today's: it glides to its place there and runs back to an empty day
    name: 'saved', of: ['ui/Meter.svelte'], ms: 1900, act: tap('plan-save'),
    open: async (p) => { await p.clock.setFixedTime(new Date(`${TODAY}T10:00:00+07:00`)); await useSpace(p, await seedAccount(p, { onboarded: false })); await withPrefs(p, { draft: { ...A, units: 'metric', at: 'plan' } }); await p.goto('/'); await on(p, 'plan-save').waitFor(); await still(p, 8500); },
    moves: [m(`${id('hero')} ${id('meter')}`, 'y'), css(`${id('hero')} ${id('meter')} path:nth-of-type(2)`, 'stroke-dasharray', { gone: true })],
  },
  { name: 'behind', of: ['features/onboarding/Onboarding.svelte'], open: async (p) => { await draft('experience', { goal: 'gain' })(p); await on(p, 'continue').click(); await on(p, 'tune-goalweight').waitFor({ timeout: 15000 }); await still(p, 2500); }, act: tap('tune-goalweight'), ms: 1100, moves: [m(`div:has(> ${id('back')})`, 'opacity'), m(id('picker'), 'w')] },

  // ----- places -----
  { name: 'tab', of: ['App.svelte', 'ui/Dock.svelte', 'ui/Header.svelte', 'ui/MuscleMap.svelte', 'ui/dot.ts'], open: app([...MEALS, LIFTS]), act: tap('tab-1'), ms: 1600, moves: [dot(`${id('dock')} nav`), m(`${id('dock')} nav > .here`, 'w', { back: true }), m(`${id('tab-1')} [data-name]`, 'y'), m(`${id('tab-0')} [data-name]`, 'y'), m(`${id('header')} h1 span`, 'y'), m(`${id('header')} h1 span`, 'opacity'), m(id('tab-train'), 'x'), m(id('train-day-5'), 'y'), css('.muscle[style*="--i: 0"]', 'fill')] },
  { name: 'swipe', of: ['App.svelte'], open: app(), act: (p) => drag(p, id('hero'), -150, 0), ms: 900, moves: [m(id('tab-train'), 'x'), dot(`${id('dock')} nav`), m(`${id('header')} h1 span`, 'y')] },
  { name: 'swipe-home', of: ['App.svelte'], open: app(MEALS, 'tab-1'), act: (p) => drag(p, `${id('tab-train')} h2`, 150, 0), ms: 2600, moves: [m(id('hero'), 'x'), dot(`${id('dock')} nav`), m(`${id('tab-0')} [data-name]`, 'y')] },
  { name: 'swipe-back', of: ['App.svelte'], open: app(), act: (p) => drag(p, id('hero'), -36, 0, 400), ms: 900, moves: [m('main > div', 'x', { back: true })] },
  { name: 'top', of: ['App.svelte'], open: async (p) => { await app()(p); await p.evaluate(() => scrollTo(0, 400)); await still(p, 300); }, act: tap('tab-0'), ms: 1300, moves: [m(id('hero'), 'y')] },
  { name: 'day', of: ['ui/WeekStrip.svelte', 'ui/Meter.svelte', 'ui/Bar.svelte', 'features/today/Today.svelte'], open: app(), act: (p) => p.locator(`${id('week-slide')} button:enabled`).nth(-2).click(), ms: 2200, moves: [dot(id('week-slide')), m(id('hero-value'), 'text'), css(`${id('meter')} path:nth-of-type(2)`, 'stroke-dasharray'), css(`${id('macro-carbs')} [role=progressbar] > div`, 'scale'), m(`${id('tab-today')} > div:last-child`, 'opacity')] },
  { name: 'week-back', of: ['ui/WeekStrip.svelte'], open: app(), act: (p) => on(p, 'week-slide').evaluate((el) => { el.dispatchEvent(new Event('touchstart')); el.scrollBy({ left: -el.clientWidth, behavior: 'smooth' }); }), ms: 2200, moves: [m(`${id('week-slide')} button[aria-current]`, 'x'), m(id('hero-value'), 'text')] },
  { name: 'enter', of: ['features/today/Today.svelte'], open: app(), act: again(`${id('tab-today')} .rise`), ms: 1000, moves: [m(id('hero'), 'y'), m(id('meals'), 'opacity'), m(id('list'), 'y')] },
  { name: 'press', of: ['ui/Button.svelte', 'app.css'], open: app(MEALS, 'add', 'add-write'), act: async (p) => { await p.getByTestId('write-field').fill('450'); await still(p, 600); const b = (await on(p, 'quick-add').boundingBox())!; await p.mouse.move(b.x + 40, b.y + 20); await p.mouse.down(); await still(p, 260); await p.mouse.move(b.x + 40, b.y - 300); await p.mouse.up(); }, ms: 500, moves: [m(`${id('quick-add')} > span`, 'w', { back: true })] },

  // ----- cards -----
  { name: 'card', of: ['ui/Floating.svelte', 'ui/stage.svelte.ts', 'App.svelte', 'ui/Dock.svelte'], open: app(), act: (p) => p.locator(`${id('meals')} button`).first().click(), ms: 1300, moves: [m(id('meal-card'), 'w'), m(id('meal-card'), 'y'), m(id('veil'), 'opacity'), m(id('dock') + ' nav', 'y'), m(id('card-close'), 'x')] },
  { name: 'card-close', of: ['ui/Floating.svelte', 'ui/stage.svelte.ts'], open: async (p) => { await app()(p); await p.locator(`${id('meals')} button`).first().click(); await still(p, 1000); }, act: tap('card-close'), ms: 2400, moves: [m(id('meal-card'), 'w', { gone: true }), m(id('meal-card'), 'y', { gone: true }), m(id('veil'), 'opacity'), m(id('dock') + ' nav', 'y')] },
  { name: 'card-drag', of: ['ui/Floating.svelte', 'ui/throw.ts'], open: app(MEALS, 'weigh-open'), act: (p) => drag(p, `${id('picker')} h2`, 0, 240), ms: 2400, moves: [m(id('picker'), 'y', { gone: true }), m(id('veil'), 'opacity')] },
  { name: 'card-throw', of: ['ui/throw.ts', 'ui/stage.svelte.ts'], open: app(MEALS, 'weigh-open'), act: (p) => drag(p, `${id('picker')} h2`, 190, -30), ms: 2400, moves: [m(id('picker'), 'x', { gone: true }), css(id('picker'), 'rotate', { gone: true })] },
  { name: 'card-let-go', of: ['ui/Floating.svelte'], open: app(MEALS, 'weigh-open'), act: (p) => drag(p, `${id('picker')} h2`, 0, 80, 500), ms: 900, moves: [m(id('picker'), 'y', { back: true })] },
  { name: 'card-behind', of: ['ui/Floating.svelte'], open: async (p) => { await seeded('tab-2', 'checkin-ready')(p); }, act: tap('checkin-weigh'), ms: 1200, moves: [css(id('checkin-sheet'), 'rotate'), css(id('checkin-sheet'), 'scale'), m(id('picker'), 'w')] },
  { name: 'card-step', of: ['ui/Floating.svelte', 'features/signin/SignInCard.svelte'], open: async (p) => { await openFresh(p); await on(p, 'landing-signin').click(); await still(p, 900); await on(p, 'signin-email').fill('me@example.com'); }, act: tap('signin-send'), ms: 1500, moves: [m(id('signin-code'), 'x'), m(id('signin-sheet'), 'h')] },
  { name: 'code', of: ['features/signin/SignInCard.svelte', 'app.css'], open: async (p) => { await openFresh(p); await on(p, 'landing-signin').click(); await on(p, 'signin-email').fill('me@example.com'); await on(p, 'signin-send').click(); await still(p, 1400); }, act: async (p) => { await on(p, 'signin-code').pressSequentially('000000', { delay: 90 }); }, ms: 1300, moves: [m(`${id('signin-sheet')} .grid-cols-6 span span`, 'w', { gone: true }), m(`${id('signin-sheet')} .grid-cols-6`, 'x', { back: true })] },

  // ----- a meal -----
  { name: 'camera', of: ['features/log/Camera.svelte', 'ui/Floating.svelte'], open: app(), act: tap('add'), ms: 1000, moves: [css(id('add-card'), 'clip-path'), m(`${id('add-card')} div:has(> div > ${id('scanner-shutter')})`, 'opacity')] },
  { name: 'camera-close', of: ['ui/Floating.svelte'], open: app(MEALS, 'add'), act: tap('card-close'), ms: 2400, moves: [css(id('add-card'), 'clip-path', { gone: true })] },
  { name: 'modes', of: ['features/log/Camera.svelte', 'ui/dot.ts'], open: app(MEALS, 'add'), act: tap('mode-label'), moves: [dot(`${id('add-card')} [role=radiogroup]`), m('.refocus', 'opacity')] },
  { name: 'camera-lists', of: ['features/log/Camera.svelte'], open: app(MEALS, 'add'), act: tap('again-open'), ms: 1100, moves: [css('.haze', 'opacity'), m(id('again'), 'y'), m(id('again'), 'opacity')] },
  { name: 'camera-drag', of: ['ui/throw.ts', 'ui/Floating.svelte'], open: app(MEALS, 'add'), act: (p) => drag(p, id('scanner-hint'), 0, 330, 360), ms: 2400, moves: [m(id('add-card'), 'y', { gone: true })] },
  { name: 'place', of: ['ui/stage.svelte.ts', 'ui/Floating.svelte'], open: app(), act: tap('avatar'), ms: 1200, moves: [css(id('me-sheet'), 'clip-path')] },
  {
    name: 'photo', of: ['ui/fly.ts', 'features/today/MealRow.svelte', 'ui/Count.svelte'], open: async (p) => { await app(MEALS, 'add')(p); await slow(p, '**/api/analyze', 2600); }, act: (p) => p.getByTestId('photo-input').setInputFiles('tests/fixtures/krapao.jpg'), ms: 4600,
    moves: [m('body > img', 'x', { gone: true }), m('body > img', 'y', { gone: true }), css('body > img', 'clip-path', { gone: true }), m(`${id('reading')} i`, 'x', { gone: true, loops: true }), m(`${id('reading')} i`, 'y', { gone: true, loops: true }), m(`${id('read')} [role=status] span`, 'opacity', { gone: true }), m(id('hero-value'), 'text')],
  },
  { name: 'badge', of: ['ui/Medal.svelte', 'features/today/Pile.svelte'], open: async (p) => { await withPrefs(p, { badges: [] }); await open(p); await still(p, 1300); await on(p, 'add').click(); await still(p, 700); await p.getByTestId('photo-input').setInputFiles('tests/fixtures/krapao.jpg'); await p.getByTestId('pile').filter({ hasText: 'You earned this' }).waitFor({ timeout: 9000 }); await still(p); }, act: tap('pile'), ms: 2700, moves: [m('.land', 'w'), m('.land', 'opacity'), m(`${id('pile-card')} .dot`, 'w')] },
  { name: 'first', of: ['ui/SwipeRow.svelte', 'ui/Meter.svelte', 'ui/WeekStrip.svelte'], open: app([], 'add', 'add-write'), act: async (p) => { await p.getByTestId('write-field').fill('450'); await on(p, 'quick-add').click(); }, ms: 2000, moves: [m(id('meal'), 'h'), m(id('hero-value'), 'text'), m(`${id('meter')} g circle`, 'x'), m(`${id('meter')} g circle`, 'y'), m(`${id('week-today')} .mark`, 'w')] },
  { name: 'reached', of: ['ui/Meter.svelte'], open: app(MEALS, 'add', 'add-write'), act: async (p) => { await p.getByTestId('write-field').fill('420'); await on(p, 'quick-add').click(); }, ms: 2400, moves: [m('.pulse', 'w', { gone: true }), m('.pulse', 'opacity'), css(`${id('meter')} path:nth-of-type(2)`, 'stroke')] },
  { name: 'delete', of: ['ui/SwipeRow.svelte', 'ui/Toasts.svelte', 'ui/haptics.ts'], open: app(), act: (p) => drag(p, `${id('meal')} button`, -300, 0), ms: 1300, moves: [m(`${id('meal')} > div`, 'x', { gone: true }), css(id('swipe-delete'), 'scale', { gone: true }), m(id('toast'), 'y'), m(id('meals'), 'h'), m(id('hero-value'), 'text')] },
  { name: 'open-row', of: ['ui/SwipeRow.svelte'], open: app(), act: (p) => drag(p, `${id('meal')} button`, -70, 0, 220), ms: 700, moves: [m(`${id('meal')} > div`, 'x'), css(id('swipe-delete'), 'scale')] },
  { name: 'toast-leaves', of: ['ui/Toasts.svelte'], open: async (p) => { await app()(p); await drag(p, `${id('meal')} button`, -300, 0); await still(p, 1100); }, act: (p) => p.locator(`${id('toast')} button`).first().click(), ms: 900, moves: [m(id('toast'), 'opacity', { gone: true }), m(id('meals'), 'h')] },
  { name: 'item', of: ['features/log/MealCard.svelte'], open: (p) => bowl(p), act: tap('meal-item'), ms: 1200, moves: [m(id('item-grams'), 'x'), m(id('meal-card'), 'h')] },
  { name: 'part', of: ['features/log/MealCard.svelte', 'ui/Segmented.svelte'], open: (p) => bowl(p), act: (p) => p.getByRole('radio', { name: 'Half' }).click(), ms: 1200, moves: [dot(`${id('meal-card')} [role=radiogroup]`), m(id('meal-total'), 'text'), m(id('item-amount'), 'text')] },
  { name: 'portion', of: ['features/log/FoodStep.svelte', 'ui/Chip.svelte'], open: async (p) => { await bowl(p, 'meal-item'); await p.locator(`${id('meal-card')} [role=group] [aria-pressed=false]`).last().click(); await still(p); }, act: (p) => p.locator(`${id('meal-card')} [role=group] [aria-pressed=false]`).first().click(), ms: 1200, moves: [dot(`${id('meal-card')} [role=group]`), m(`${id('meal-card')} .text-subhead.num`, 'text')] },
  { name: 'drawing', of: ['features/log/MealCard.svelte'], open: (p) => bowl(p, 'meal-mark'), act: tap('mark-coffee'), moves: [dot(`${id('meal-card')} [role=group]`), dot(`${id('meal-card')} [role=group]`, 'y')] },
  { name: 'act', of: ['ui/Act.svelte'], open: (p) => bowl(p), act: async (p) => { await on(p, 'meal-keep').scrollIntoViewIfNeeded(); await still(p, 300); const b = (await on(p, 'meal-keep').boundingBox())!; await p.mouse.move(b.x + b.width / 2, b.y + 20); await p.mouse.down(); await still(p, 260); await p.mouse.move(b.x + b.width / 2, 40); await p.mouse.up(); }, ms: 500, moves: [m(`${id('meal-keep')} > span`, 'w', { back: true })] },
  { name: 'lift', of: ['ui/Floating.svelte'], open: app(), act: held, ms: 1700, moves: [m(id('lift-card'), 'w'), m(id('lift-card'), 'y')] },
  { name: 'again', of: ['ui/toss.ts'], open: async (p) => { await app()(p); await held(p); await on(p, 'lift-card').waitFor(); await still(p, 900); }, act: tap('lift-again'), ms: 1800, moves: [m('body > div.rounded-full', 'y', { gone: true }), m('body > div.rounded-full', 'w', { gone: true }), m(id('lift-card'), 'w', { gone: true }), m(id('hero-value'), 'text')] },
  { name: 'food', of: ['features/log/WriteCard.svelte'], open: async (p) => { await app(MEALS, 'add', 'add-write')(p); await p.getByTestId('write-field').fill('banana'); await still(p, 900); await on(p, 'result').click(); await still(p, 900); }, act: (p) => p.locator(`${id('portion')} [aria-pressed=false]`).last().click(), ms: 1200, moves: [dot(`${id('portion')} [role=group]`), m(id('portion-kcal'), 'text')] },
  { name: 'product', of: ['features/log/ProductCard.svelte'], open: async (p) => { await app(MEALS, 'add', 'add-write')(p); await p.getByTestId('write-field').fill('8850987101021'); await on(p, 'write-code').click(); await on(p, 'product').waitFor(); await still(p, 900); }, act: (p) => p.locator(`${id('product')} [aria-pressed=false]`).last().click(), moves: [dot(`${id('product')} [role=group]`), m(id('product-kcal'), 'text')] },
  { name: 'scoop', of: ['features/log/SupplementCard.svelte'], open: app([...MEALS, SUPPLEMENTS[0]], 'add', 'again-open', 'supplement'), act: (p) => p.locator(`${id('supplement-mix')} [aria-pressed=false]`).first().click(), moves: [dot(id('supplement-mix'))] },
  { name: 'tub', of: ['features/log/SupplementCard.svelte'], open: app(MEALS, 'add', 'add-more', 'supplement-entry'), act: (p) => p.locator(`${id('supplement-kinds')} [aria-pressed=false]`).first().click(), ms: 1600, moves: [dot(id('supplement-kinds'))] },
  { name: 'values', of: ['ui/Disclosure.svelte'], open: app([LIFTS], 'tab-1'), act: (p) => p.locator(`${id('train-balance')} button`).first().click(), ms: 900, moves: [m(id('train-balance'), 'h'), css(`${id('train-balance')} button svg`, 'rotate')] },
  { name: 'why', of: ['features/progress/Breakdown.svelte'], open: app(MEALS, 'hero-open'), act: (p) => p.locator('[data-testid^="line-"]').first().click(), ms: 900, moves: [m('[data-testid^="line-"]', 'h')] },
  { name: 'activity', of: ['ui/Kinds.svelte', 'ui/Minutes.svelte'], open: app(MEALS, 'add', 'add-more', 'add-activity'), act: async (p) => { await p.locator(`${id('activity-kind')} [aria-checked=false]`).last().click(); await p.locator(`${id('activity-minutes')} [aria-checked=false]`).last().click(); }, ms: 1200, moves: [dot(id('activity-kind')), dot(`${id('activity-minutes')} [role=radiogroup]`)] },

  // ----- the day's list -----
  { name: 'tick', of: ['features/today/Todo.svelte'], open: app(), act: tap('session-done'), ms: 1200, moves: [css(`${id('session-done')} .fill`, 'scale'), css(`${id('session-done')} .draw`, 'stroke-dashoffset'), m(`${id('session-done')} .ring`, 'w', { gone: true }), m(`${id('session-done')} .ring`, 'opacity')] },
  { name: 'untick', of: ['features/today/Todo.svelte'], open: app(MEALS, 'session-done'), act: tap('session-done'), moves: [css(`${id('session-done')} .fill`, 'scale')] },
  { name: 'pile', of: ['features/today/Pile.svelte'], open: app(MEALS, 'weigh-open'), act: tap('card-close'), ms: 2100, moves: [m(id('pile'), 'y')] },
  { name: 'pile-rests', of: ['features/today/Pile.svelte'], open: async (p) => { await app()(p); await on(p, 'pile').waitFor(); await still(p, 2800); }, act: (p) => still(p, 100), ms: 4200, moves: [m(id('pile'), 'y')] },
  { name: 'pile-sinks', of: ['features/today/Pile.svelte', 'ui/EdgeBlur.svelte', 'ui/Header.svelte'], open: async (p) => { await app()(p); await on(p, 'pile').waitFor(); await still(p, 1400); }, act: (p) => p.evaluate(() => scrollTo({ top: 200, behavior: 'smooth' })), ms: 1100, moves: [m(id('pile'), 'y'), css(`${id('header')} .edge b`, 'opacity')] },
  { name: 'pile-card', of: ['features/today/Pile.svelte', 'ui/Floating.svelte'], open: async (p) => { await app()(p); await on(p, 'pile').waitFor(); await still(p, 1400); }, act: tap('pile'), ms: 3400, moves: [m(id('pile-card'), 'w'), m(id('pile-card'), 'y'), m(id('veil'), 'opacity')] },
  { name: 'over', of: ['ui/Meter.svelte', 'ui/Count.svelte'], open: async (p) => { await app(MEALS, 'add', 'add-write')(p); await on(p, 'write-field').fill('1200'); await still(p, 400); }, act: tap('quick-add'), ms: 2400, moves: [css(id('meter-over'), 'stroke-dasharray'), m(id('hero-value'), 'text')] },
  { name: 'finish', of: ['features/today/seal.ts'], open: async (p) => { await app()(p); await p.getByTestId('week').getByRole('button', { name: /November 10/ }).click(); await still(p, 900); }, act: tap('day-finish'), ms: 2600, moves: [m('body > div[aria-hidden] > div', 'y', { gone: true }), m('body > div[aria-hidden] > svg', 'w', { gone: true }), css(`${id('meter')} svg`, 'opacity', { back: true })] },

  // ----- training -----
  {
    name: 'trained-more', of: ['features/log/ActivityCard.svelte', 'ui/toss.ts'], ms: 1800, act: tap('activity-add'),
    open: app(MEALS, 'tab-1', 'train-day-1', 'train-activity'),
    moves: [m('body > [data-dot]', 'y', { gone: true }), m('body > [data-dot]', 'w', { gone: true }), m(id('train-week-kcal'), 'text')],
  },
  { name: 'trained', of: ['features/train/Train.svelte', 'ui/Ridge.svelte', 'ui/Tick.svelte'], open: app([LIFTS], 'tab-1'), act: tap('train-session-done'), ms: 1200, moves: [m(`${id('train-session-done')} .fill`, 'w'), m(id('train-week-kcal'), 'text'), m(`${id('ridge')} [data-line]`, 'shape'), m(`${id('ridge')} [data-spot]`, 'y')] },
  { name: 'train-day', of: ['features/train/Board.svelte', 'ui/glide.ts'], open: week, act: tap('train-day-5'), moves: [m('[data-glide="row-1"]', 'y'), m('[data-glide="after"]', 'y')] },
  { name: 'carry', of: ['features/train/Board.svelte'], open: week, act: (p) => finger(p, 'train-grip-5', 0, -56), ms: 700, moves: [m(`.what:has(${id('train-day-5')})`, 'y'), m(`.what:has(${id('train-day-4')})`, 'y'), m(`.what:has(${id('train-day-5')}) > .paper`, 'opacity')] },
  { name: 'put-down', of: ['features/train/Board.svelte', 'ui/glide.ts'], open: async (p) => { await week(p); await finger(p, 'train-grip-5', 0, -18); await still(p, 500); }, act: (p) => p.mouse.up(), ms: 800, moves: [m(`.what:has(${id('train-day-5')})`, 'y'), m(`.what:has(${id('train-day-5')}) > .paper`, 'opacity')] },
  { name: 'move-day', of: ['features/train/Board.svelte', 'ui/glide.ts'], open: async (p) => { await app([LIFTS], 'tab-1', 'train-day-5', 'train-move')(p); await p.locator('[data-glide="row-5"]').evaluate((el) => scrollBy(0, el.getBoundingClientRect().top - 150)); await still(p, 300); }, act: (p) => p.locator(`${id('train-move-to')} [role=radio]`).nth(4).click(), ms: 900, moves: [m('[data-glide="row-4"]', 'y')] },
  { name: 'hills', of: ['ui/Ridge.svelte'], open: app([LIFTS], 'tab-1'), act: again(`${id('ridge')} .week`), ms: 1200, moves: [m(`${id('ridge')} .week`, 'h'), m(`${id('ridge')} .week`, 'opacity')] },
  { name: 'read-hills', of: ['ui/Ridge.svelte'], open: app([LIFTS], 'tab-1'), act: (p) => finger(p, 'ridge', 120, 0), ms: 500, moves: [m(`${id('ridge')} [data-spot]`, 'x')] },
  { name: 'exercises', of: ['features/train/ExercisePicker.svelte'], open: app([LIFTS], 'tab-1', 'train-session', 'exercise-add'), act: (p) => p.locator(`${id('exercise-picker')} [aria-pressed=false]`).nth(1).click(), moves: [dot(`${id('exercise-picker')} [role=group]`)] },
  { name: 'machine', of: ['features/train/SessionCard.svelte', 'ui/DayPicker.svelte', 'ui/Kinds.svelte'], open: async (p) => { await app([LIFTS], 'tab-1', 'train-session')(p); await on(p, 'session-type-cardio').click(); await still(p, 700); await p.locator(`${id('train-session-sheet')} [aria-label="Machine"]`).scrollIntoViewIfNeeded(); }, act: async (p) => { await p.locator(`${id('train-session-sheet')} [aria-label="Machine"] [aria-pressed=false]`).last().click(); await p.locator(`${id('session-day')} [aria-checked=false]`).last().click(); }, ms: 1300, moves: [dot(`${id('train-session-sheet')} [aria-label="Machine"]`), dot(id('session-day'))] },
  { name: 'experience', of: ['features/train/Suggestion.svelte'], open: app([LIFTS, HOLD], 'tab-1'), act: async (p) => { await p.locator(`${id('train-experience')} [aria-pressed=false]`).last().click(); }, moves: [css(`${id('train-experience')} .here`, 'scale')] },
  { name: 'suggestion', of: ['features/train/Suggestion.svelte'], open: async (p) => { await app([], 'tab-1')(p); await on(p, 'suggest-later').scrollIntoViewIfNeeded(); }, act: tap('suggest-later'), ms: 700, moves: [m(`div:has(> ${id('train-suggest')})`, 'h', { gone: true })] },

  // ----- progress -----
  { name: 'progress', of: ['features/progress/Progress.svelte', 'features/progress/WaitLine.svelte'], open: seeded(), act: tap('tab-2'), ms: 2200, moves: [css(`${id('wait-line')} .go`, 'scale'), m(`${id('wait-line')} .travel i`, 'x'), m(`${id('progress-history')} .rise:last-child`, 'y'), m(`${id('days-kept')} .rise:last-child`, 'y')] },
  { name: 'trend', of: ['ui/TrendChart.svelte', 'app.css'], open: seeded(), act: tap('tab-2'), ms: 1800, moves: [css(`${id('weight-chart')} path`, 'stroke-dashoffset'), css(id('chart-now'), 'scale')] },
  { name: 'range', of: ['features/progress/Range.svelte'], open: async (p) => { await app(longAccount(), 'tab-2')(p); await on(p, 'range').scrollIntoViewIfNeeded(); }, act: tap('range-0'), ms: 1300, moves: [dot(id('range')), css(`${id('weight-chart')} path`, 'stroke-dashoffset')] },
  { name: 'food-chart', of: ['ui/DayChart.svelte', 'ui/Count.svelte'], open: seeded('tab-2'), act: tap('progress-food'), ms: 1900, moves: [css(`${id('day-chart')} .mark`, 'translate'), css(`${id('day-chart')} .stem`, 'scale'), m(id('food-value'), 'text')] },
  { name: 'metric', of: ['ui/DayChart.svelte', 'ui/Segmented.svelte'], open: seeded('tab-2', 'progress-food'), act: (p) => p.getByRole('radio', { name: 'Protein' }).click(), ms: 1700, moves: [dot(`${id('food-card')} [role=radiogroup]`), css(`${id('day-chart')} .mark`, 'translate')] },
  { name: 'coin', of: ['features/progress/BadgesCard.svelte'], open: seeded('tab-2', 'days-kept'), act: (p) => p.locator(`${id('badge')} button`).nth(2).click(), ms: 1100, moves: [m(`${id('badge')}:nth-child(3) .other`, 'w')] },
  { name: 'story', of: ['features/progress/CheckinCard.svelte'], open: asked(), act: tap('checkin-next'), ms: 1700, moves: [dot(id('checkin-way')), m(id('checkin-rate'), 'x'), css(`${id('checkin-sheet')} path`, 'stroke-dashoffset')] },
  { name: 'burned', of: ['features/progress/CheckinCard.svelte'], open: asked('checkin-next'), act: tap('checkin-next'), ms: 2200, moves: [m(`${id('checkin-sheet')} .rise:has(${id('checkin-stored')})`, 'opacity'), m(`${id('checkin-sheet')} .rise:has(${id('checkin-maintenance')})`, 'opacity'), m(id('checkin-maintenance'), 'text')] },
  { name: 'use', of: ['features/progress/CheckinCard.svelte'], open: asked('checkin-end'), act: tap('checkin-use'), ms: 1900, moves: [m(`${id('checkin-proposal')} > span:last-child`, 'x'), m(`${id('checkin-proposal')} > span:last-child`, 'w'), m(id('checkin-from'), 'opacity')] },
  { name: 'ahead', of: ['features/progress/Ahead.svelte'], open: asked('checkin-end'), act: tap('checkin-use'), ms: 3600, moves: [m(id('ahead-dot'), 'x'), m(id('ahead-dot'), 'y'), m(id('ahead'), 'text')] },
  { name: 'coach', of: ['ui/CoachCard.svelte'], open: async (p) => { await seeded('tab-2')(p); await slow(p, '**/api/coach', 1200); }, act: tap('ask-open'), ms: 2600, moves: [m(`${id('progress-coach')} .rise`, 'opacity')] },
  { name: 'ask', of: ['features/progress/AskCard.svelte', 'ui/Skeleton.svelte', 'app.css'], open: async (p) => { await seeded('tab-2', 'ask-open')(p); await slow(p, '**/api/coach', 1500); }, act: tap('ask-chip'), ms: 3000, moves: [m(`${id('ask-sheet')} .animate-breathe`, 'opacity', { gone: true }), m(id('ask-a'), 'opacity')] },

  // ----- you -----
  { name: 'switch', of: ['ui/Switch.svelte'], open: app(MEALS, 'avatar', 'set-reminders'), act: (p) => p.locator(`${id('me-sheet')} [role=switch]`).first().click(), moves: [m(`${id('me-sheet')} [role=switch] span span:last-child`, 'x'), m(`${id('me-sheet')} [role=switch] span span:last-child`, 'w'), m(`${id('me-sheet')} [role=switch] span span:first-child`, 'opacity')] },
  { name: 'text-size', of: ['features/profile/Me.svelte', 'ui/Segmented.svelte'], open: app(MEALS, 'avatar', 'set-look'), act: (p) => p.getByRole('radio', { name: 'Larger' }).click(), ms: 1000, moves: [dot('[role=radiogroup][aria-label="Text size"]')] },
  { name: 'level', of: ['ui/Floating.svelte', 'ui/stage.svelte.ts', 'features/profile/Me.svelte'], open: app(MEALS, 'avatar'), act: tap('set-food'), ms: 1100, moves: [css(id('level'), 'clip-path'), m(id('level'), 'w')] },
  { name: 'level-back', of: ['ui/Floating.svelte', 'ui/stage.svelte.ts'], open: app(MEALS, 'avatar', 'set-food'), act: tap('card-back'), ms: 1000, moves: [css(id('level'), 'clip-path', { gone: true }), m(id('level'), 'w', { gone: true })] },
  { name: 'level-swipe', of: ['ui/Floating.svelte', 'ui/throw.ts'], open: app(MEALS, 'avatar', 'set-food'), act: (p) => drag(p, `${id('level')} h2`, 210, 0, 320), ms: 1000, moves: [m(id('level'), 'x', { gone: true }), m(id('level'), 'w', { gone: true })] },
  { name: 'checkin-day', of: ['features/profile/Me.svelte', 'ui/DayPicker.svelte'], open: app(MEALS, 'avatar'), act: tap('set-checkin'), ms: 900, moves: [m(`div:has(> ${id('set-checkin-day')})`, 'w'), m(`div:has(> ${id('set-checkin-day')})`, 'opacity'), m(`div:has(> ${id('set-checkin')})`, 'opacity', { gone: true })] },
  { name: 'checkin-picked', of: ['features/profile/Me.svelte'], open: app(MEALS, 'avatar', 'set-checkin'), act: (p) => p.locator(`${id('set-checkin-day')} [aria-checked=false]`).last().click(), ms: 1700, moves: [m(`${id('set-checkin-day')} > .here`, 'x', { gone: true }), m(`div:has(> ${id('set-checkin')})`, 'opacity')] },
  { name: 'goal-saved', of: ['features/profile/Me.svelte', 'features/progress/GoalCard.svelte', 'ui/Count.svelte'], open: async (p) => { await app(MEALS, 'avatar', 'set-goal-open')(p); await p.locator(`${id('set-goal')} [aria-checked=false]`).last().click(); await still(p, 900); }, act: tap('goal-save'), ms: 2200, moves: [m(id('goal-sheet'), 'opacity', { gone: true }), m(id('set-goal-open'), 'text')] },
  { name: 'body-save', of: ['features/profile/Me.svelte'], open: app(MEALS, 'avatar', 'set-profile'), act: (p) => p.getByRole('radio', { name: 'Female' }).click(), ms: 1200, moves: [m(`div:has(> ${id('set-save')})`, 'y')] },
  { name: 'syncing', of: ['ui/SyncMark.svelte', 'app.css'], open: async (p) => { await app()(p); await slow(p, '**/__mock/push', 4000); }, act: tap('session-done'), ms: 3000, moves: [m(`${id('sync-mark')} span`, 'opacity', { loops: true })] },

  // ----- friends -----
  { name: 'request', of: ['features/friends/Friends.svelte', 'ui/glide.ts'], open: async (p) => { await map(p); await openFriends(p); await still(p, 1500); }, act: tap('request-decline'), ms: 900, moves: [m(id('table'), 'y'), m(id('open-map'), 'y')] },
  {
    name: 'table', of: ['features/friends/Table.svelte', 'ui/Burst.svelte'], ms: 2000,
    open: async (p) => {
      await quietTiles(p);
      const share = { lat: 13.7, lng: 100.5 }, mine = { date: TODAY, at: new Date(`${TODAY}T07:50:00+07:00`).toISOString(), title: 'Oats', method: 'photo', thumb: true, share, items: [{ name: 'Oats', grams: 80, kcal: 303, protein: 10, carbs: 54, fat: 5, source: 'db' }] };
      const s = (await open(p, '/', [{ collection: 'social', id: 'social', updatedAt: 1, data: { handle: 'nan_eats', name: 'Nan' } }, { collection: 'meal', id: 'n1', updatedAt: 1, data: mine }]))!;
      const nan = await person(p, s, 'me@example.com', null), people = [];
      for (const name of ['Rin', 'Kai', 'Mai']) { const who = await person(p, s, `${name}@example.com`, { handle: `${name.toLowerCase()}_x`, name }); await befriend(p, nan, who); people.push(who); }
      await shareAt(p, people[0], { id: 'r1', title: 'Som tam', kcal: 300, lat: 13.7, lng: 100.5, time: '08:10' });
      await p.reload();
      await openFriends(p);
      await still(p, 1500);
      await shareAt(p, people[2], { id: 'm1', title: 'Som tam', kcal: 300, lat: 13.7, lng: 100.5, time: '08:20' });
      await shareAt(p, people[1], { id: 'k1', title: 'Som tam', kcal: 300, lat: 13.7, lng: 100.5, time: '08:30' });
    },
    act: (p) => p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))),
    moves: [m(`${id('seat')}`, 'x'), m(`${id('table-count')} .bg-done`, 'w'), m('.burst b', 'w', { gone: true }), m('.burst i', 'y', { gone: true }), m('.burst i', 'opacity')],
  },
  { name: 'map', of: ['features/friends/FoodMap.svelte'], open: async (p) => { await map(p); await openFriends(p); await on(p, 'open-map').click(); await on(p, 'map-locate').waitFor({ timeout: 15000 }); await still(p, 900); }, act: tap('map-locate'), ms: 900, moves: [m(id('map-message'), 'opacity'), m(id('map-message'), 'y')] },

  // ----- a camera, a microphone -----
  { name: 'live', camera: true, of: ['features/log/Viewfinder.svelte'], open: app(), act: tap('add'), ms: 2500, moves: [m(`:has(> ${id('scanner-video')})`, 'opacity')] },
  { name: 'listen', camera: true, of: ['features/log/Mic.svelte'], open: app(MEALS, 'add', 'add-write'), act: tap('mic'), ms: 1800, moves: [m(`${id('mic')} .animate-ping`, 'w', { loops: true })] },
];
