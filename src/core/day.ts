// A plan turned into the numbers a screen shows: the day's target and the lines that sum to it.
import { baseline, calorieBand, calorieStatus, dayCounts, dayMacros, dayTarget, floorFor, rawTarget, sessionKcal, tdeeAvg, weeklyEee, U, V, type CalorieMode, type Neat, type PlanNumbers, type Sex } from './engine';
import { daysBetween, timeOf, weekdayOf } from './dates';
import type { Meal, MealItem, Plan, Session, SessionLog } from './records';

/** kcal off the target that nobody needs told: the day is simply on track. */
export const NEAR = 50;

type Week = Pick<PlanNumbers, 'baseline' | 'eeeByWeekday' | 'delta'>;

/** Exercise kcal on a typical training day: the mean over the days that have a session. 0 with no sessions. */
export function trainingDayEee(p: Pick<PlanNumbers, 'eeeByWeekday'>) {
  const days = p.eeeByWeekday.filter((e) => e > 0);
  return days.length ? days.reduce((a, b) => a + b, 0) / days.length : 0;
}
/** Exercise kcal on every day in even mode: the week's spread over seven days. */
export const evenEee = (p: Pick<PlanNumbers, 'eeeByWeekday'>) => weeklyEee(p) / U.daysPerWeek;

/** The target of a day with this much exercise energy, rounded and floored like any day target. */
export const targetWith = (p: Week, sex: Sex, eee: number) =>
  dayTarget({ baseline: p.baseline, eeeByWeekday: [eee], delta: p.delta }, { sex, mode: 'matched', weekday: 0 });

/**
 * "How this was calculated": resting energy, daily movement, training, the goal adjustment and any lift to the floor,
 * as whole numbers that add up exactly to the rounded target. Rounding lands on daily movement, itself an estimate.
 * `results` is what the check-ins moved: a measured plan's baseline against the formula's, for the movement in `neat`.
 */
export function targetParts(p: Week & Pick<PlanNumbers, 'bmr'> & Partial<Pick<Plan, 'tdeeSource'>>, sex: Sex, eee: number, neat?: Neat) {
  const total = targetWith(p, sex, eee);
  const r = (x: number) => Math.round(x) || 0; // never -0
  const bmr = r(p.bmr);
  const training = r(eee);
  const goal = r(p.delta);
  const floorLift = r(Math.max(0, floorFor(sex) - (p.baseline + eee + p.delta)));
  const results = neat && p.tdeeSource === 'measured' ? r(p.baseline - baseline(p.bmr, neat)) : 0;
  return { bmr, movement: total - bmr - training - goal - floorLift - results, results, training, goal, floorLift, total };
}

/**
 * The change a plan delivers in a week, kg, after caps and floors; positive either way, the goal gives the direction.
 * Summed day by day, because in matched mode a floor can lift rest days and leave training days alone.
 */
export function kgPerWeek(p: PlanNumbers, sex: Sex, mode: CalorieMode) {
  let eaten = 0;
  for (let weekday = 0; weekday < U.daysPerWeek; weekday++) eaten += rawTarget(p, { sex, mode, weekday });
  const change = (eaten - U.daysPerWeek * tdeeAvg(p)) / V.kcalPerKg;
  return p.goal === 'lose' ? 0 - change : change;
}

// ----- a day as Today shows it -----
type PlanRec = { updatedAt: number; data: Plan };
/** The plan for a date: the newest with effectiveFrom on or before it; before the first plan, the first. */
export function planFor(plans: PlanRec[], date: string): Plan | null {
  const order = [...plans].sort((a, b) => a.data.effectiveFrom.localeCompare(b.data.effectiveFrom) || a.updatedAt - b.updatedAt);
  return order.filter((p) => p.data.effectiveFrom <= date).at(-1)?.data ?? order[0]?.data ?? null;
}

export type Totals = { kcal: number; protein: number; carbs: number; fat: number };
export function totals(items: MealItem[]): Totals {
  const t = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  for (const i of items) { t.kcal += i.kcal; t.protein += i.protein; t.carbs += i.carbs; t.fat += i.fat; }
  return t;
}

const r1 = (n: number) => Math.round(n * 10) / 10;
/** A food at this many times its amount: whole kcal and grams, macros to one decimal. */
export function times(i: MealItem, k: number): MealItem {
  if (k === 1) return i;
  const out: MealItem = { ...i, kcal: Math.round(i.kcal * k), protein: r1(i.protein * k), carbs: r1(i.carbs * k), fat: r1(i.fat * k) };
  if (i.grams !== undefined) out.grams = Math.round(i.grams * k);
  return out;
}

/** Where a meal's numbers came from: any estimate makes it an estimate, then a supplement's typical values, the user's
 * own (Yours), a label, Open Food Facts; typed numbers only, a quick add; otherwise the table. */
export function mealSource(items: MealItem[]): 'database' | 'estimate' | 'manual' | 'yours' | 'off' | 'label' | 'typical' {
  // the least certain source names the meal
  for (const s of ['estimate', 'typical', 'yours', 'label', 'off'] as const) if (items.some((i) => i.source === s)) return s;
  return items.length && items.every((i) => i.source === 'manual') ? 'manual' : 'database';
}

export type DayInput = { plan: Plan; sex: Sex; mode: CalorieMode; date: string; sessions: Session[]; logs: SessionLog[]; meals: Meal[] };
/**
 * Everything Today shows for a day: the target (training or rest, skipped or not), its band, the macros, what was eaten
 * and the status. Matched mode uses the plan's frozen exercise energy for the weekday; skipping every session that
 * day returns it to the rest target (F8). The sessions are the plan's own when it keeps them, else the program's.
 */
export function dayView({ plan, sex, mode, date, sessions, logs, meals }: DayInput) {
  const weekday = weekdayOf(date);
  const today = (plan.sessions ?? sessions).filter((s) => s.weekday === weekday);
  const status = (key: string) => logs.find((l) => l.date === date && l.sessionKey === key)?.status;
  const skipped = today.length > 0 && today.every((s) => status(s.key) === 'skipped');
  // an activity added on the day adds its own energy, in either mode, to that day only; one the plan has on another day is
  // already in an even week
  const extras = logs.filter((l) => l.date === date && l.extra).map((l) => l.extra!);
  const added = extras.filter((x) => mode !== 'even' || !(plan.sessions ?? sessions).some((s) => s.key === x.key)).reduce((a, s) => a + sessionKcal(s, plan.weightKg), 0);
  const eee = (mode === 'even' ? evenEee(plan) : skipped ? 0 : plan.eeeByWeekday[weekday]) + added;
  const target = targetWith(plan, sex, eee);
  const eaten = totals(meals.flatMap((m) => m.items));
  return {
    target,
    eee,
    zone: calorieBand(plan.goal, target, sex),
    macros: dayMacros(plan, target),
    eaten,
    status: calorieStatus(plan.goal, eaten.kcal, target, sex),
    /** the day counts toward consistency (in the band, or past it in the goal's direction) */
    counts: dayCounts(plan.goal, eaten.kcal, target, sex),
    training: (today.length > 0 && !skipped) || extras.length > 0,
    sessions: [...today.map((s) => ({ session: s, status: status(s.key) })), ...extras.map((s) => ({ session: s, status: 'done' as const, extra: true }))] as { session: Session; status?: SessionLog['status']; /** the day's own, not the program's */ extra?: true }[],
  };
}

/** The meal whose photo stands for each day: of those with one, the largest. */
export function dayPhotos(meals: { id: string; data: Meal }[]): Map<string, string> {
  const best = new Map<string, { id: string; kcal: number }>();
  for (const { id, data: m } of meals) {
    if (!m.thumb) continue;
    const { kcal } = totals(m.items);
    if (kcal >= (best.get(m.date)?.kcal ?? 0)) best.set(m.date, { id, kcal });
  }
  return new Map([...best].map(([date, b]) => [date, b.id]));
}

const sameMeal = (m: Meal) => `${m.title}|${Math.round(totals(m.items).kcal)}`;
/** The last `n` distinct meals, newest first: the same title and calories count once. */
export function recentMeals<T extends { data: Meal }>(meals: T[], n = 5): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const m of [...meals].sort((a, b) => b.data.at.localeCompare(a.data.at))) {
    const k = sameMeal(m.data);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(m);
    if (out.length === n) break;
  }
  return out;
}

/** The meal whose photo to show for this one: its own, or the one it repeats. */
export const photoOf = (id: string, m: Pick<Meal, 'thumb' | 'pic'>) => (m.thumb ? id : m.pic);
/** A meal's name, or its first food's. */
export const titleOf = (m: Pick<Meal, 'title' | 'items'>) => m.title || m.items[0]?.name || '';
const minutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
/** What to offer again now: meals eaten around this time of day first, the most repeated first, then the newest. `only`: no
 *  others. */
export function usualMeals<T extends { data: Meal }>(meals: T[], time: string, only = false): T[] {
  const now = minutes(time) % 1440, near = new Map<string, number>();
  const own = meals.filter((m) => m.data.method !== 'supplement' && m.data.items.length);
  for (const m of own) {
    const gap = Math.abs(minutes(timeOf(m.data.at)) - now);
    if (Math.min(gap, 1440 - gap) <= 90) near.set(sameMeal(m.data), (near.get(sameMeal(m.data)) ?? 0) + 1);
  }
  return recentMeals(only ? own.filter((m) => near.has(sameMeal(m.data))) : own, 40).sort((a, b) => (near.get(sameMeal(b.data)) ?? 0) - (near.get(sameMeal(a.data)) ?? 0));
}

/** Foods logged before, newest first, each once, with the grams used last time. */
export function recentFoods(meals: Meal[], n = 8): { foodId: string; grams?: number }[] {
  const seen = new Set<string>();
  const out: { foodId: string; grams?: number }[] = [];
  for (const m of [...meals].sort((a, b) => b.at.localeCompare(a.at))) {
    for (const i of m.items) {
      if (!i.foodId || seen.has(i.foodId)) continue;
      seen.add(i.foodId);
      out.push({ foodId: i.foodId, grams: i.grams });
      if (out.length === n) return out;
    }
  }
  return out;
}
