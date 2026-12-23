// The page's example person and plate. The targets and the check-in are the engine's own; the plate is the food table's
// kra-pao-minced-pork-rice-egg by its recipe, its oil set apart. tests/unit/landing.test.ts holds them together.
import { calorieBand, checkin, dayTarget, plan, slope, smooth, U, type PlanInput } from '$core/engine';
import { sessionsFor } from '$core/draft';

const you: PlanInput = { sex: 'male', age: 25, heightCm: 172, weightKg: 68, neat: 'light', sessions: sessionsFor('lifting', 4), goal: 'maintain', ratePctPerWeek: 0, experience: 'beginner' };
const now = plan(you);
const on = (p: typeof now, weekday: number) => dayTarget(p, { sex: you.sex, mode: 'matched', weekday });
const MONDAY = 0, SUNDAY = 6; // a training day and a rest day of that week

export const target = { train: on(now, MONDAY), rest: on(now, SUNDAY), session: Math.round(now.eeeByWeekday[MONDAY]) };
export const zone = calorieBand('maintain', target.train, you.sex);

export const parts = [
  { key: 'pork', grams: 129, kcal: 276 },
  { key: 'rice', grams: 200, kcal: 272 },
  { key: 'egg', grams: 46, kcal: 90 },
  { key: 'oil', grams: 23, kcal: 203 },
] as const;
export const plate = parts.reduce((sum, p) => sum + p.kcal, 0);
/** the day before the plate */
export const before = 1420;

// three weeks of mornings, up and down round a slow fall, with every day eaten to its target
const WIGGLE = [0, 0.2, -0.3, 0.1, 0.3, -0.2, -0.1];
const DAYS = 21, FALL = 0.03;
const weighIns = Array.from({ length: DAYS }, (_, day) => ({ day, kg: you.weightKg - FALL * day + WIGGLE[day % 7] }));
const trend = smooth(weighIns.map((w) => w.kg));
export const points = weighIns.map((w, i) => ({ day: w.day, value: w.kg, trend: trend[i], facts: [`${w.kg.toFixed(1)} kg`] }));
const days = weighIns.map(({ day }) => ({ day, target: on(now, day % 7), intake: on(now, day % 7), items: 3, closed: true }));
const result = checkin({ today: DAYS - 1, plan: now, profile: { sex: you.sex, heightCm: you.heightCm, experience: you.experience }, weighIns, days, trendKg: trend[DAYS - 1] });
export const corrected = result.plan ? on(result.plan, MONDAY) : target.train;
export const lost = Math.abs((slope(weighIns) ?? 0) * U.daysPerWeek).toFixed(1);
