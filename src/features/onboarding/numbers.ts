// The four questions whose answer is a number: where each ruler starts and ends, and how what it shows is kept (years, cm, kg).
import { V, weightAtBmi } from '$core/engine';
import { LIMITS, START, minGoalWeightKg, weightRange, type Draft } from '$core/draft';
import { cmToIn, feet, ftInToCm, heightText, kgToLb, lbToKg, readFeet, weightText } from '$core/units';
import * as t from '$words';

export type Asked = 'born' | 'height' | 'weight' | 'goalWeight';
export const KEPT = { born: 'birthYear', height: 'heightCm', weight: 'weightKg', goalWeight: 'goalWeightKg' } as const;

const round = (x: number, places: number) => Math.round(x * 10 ** places) / 10 ** places;
/** the healthy range for a height, and today */
export const healthy = (d: Draft) => {
  const h = d.heightCm ?? START.body.unspecified.cm;
  return { now: d.weightKg ?? START.weightKg, lo: weightAtBmi(V.underweightBmi, h), hi: weightAtBmi(V.fasterPaceMinBmi, h) };
};

/** Where a ruler starts with no answer yet: a 25 year old, the median adult of the sex just answered, and a first goal a
 *  safe way from today in the goal's direction. Interface defaults, not advice. */
export function first(at: Asked, d: Draft, year: number): number {
  if (at === 'born') return year - START.ageYears;
  const body = START.body[d.sex ?? 'unspecified'];
  if (at === 'height') return body.cm;
  if (at === 'weight') return body.kg;
  const { now, hi } = healthy(d);
  return Math.max(minGoalWeightKg(d), Math.round(d.goal === 'lose' ? Math.min(now * 0.92, Math.max(hi - 1, now - 1)) : Math.min(LIMITS.weightKg[1], Math.max(now * 1.06, now + 1))));
}

/** The ruler for a question, in the user's units. `kept` turns what it shows into what is stored. */
export function ruler(at: Asked, d: Draft, year: number, kept: number) {
  const metric = d.units === 'metric';
  if (at === 'born') return { value: kept, min: year - LIMITS.oldestAge, max: year, label: t.born.field, testid: 'ruler-year', keep: (v: number) => v, bad: t.born.invalid(String(year - LIMITS.oldestAge), String(year)) };
  if (at === 'height') {
    const [lo, hi] = LIMITS.heightCm, bad = t.body.heightRange(heightText(lo, d.units), heightText(hi, d.units)), base = { label: t.body.height, testid: 'ruler-height', bad };
    if (metric) return { ...base, value: Math.round(kept), min: lo, max: hi, unit: t.after.cm, keep: (v: number) => v };
    return { ...base, value: cmToIn(kept), min: Math.ceil(lo / ftInToCm(0, 1)), max: Math.floor(hi / ftInToCm(0, 1)), major: 12, show: feet, read: readFeet, say: (v: number) => heightText(ftInToCm(0, v), 'imperial'), keep: (v: number) => round(ftInToCm(0, v), 1) };
  }
  const goal = at === 'goalWeight', least = goal ? minGoalWeightKg(d) : LIMITS.weightKg[0], shown = (kg: number) => round(metric ? kg : kgToLb(kg), 1);
  const { now, lo, hi } = healthy(d), range = weightRange(d.units, least);
  return {
    ...range, value: Math.max(range.min, shown(kept)), decimals: 1 as const, unit: metric ? t.after.kg : t.after.lb,
    label: goal ? t.plan.goalWeight : t.body.weight, testid: goal ? 'ruler-goal-weight' : 'ruler-weight',
    ...(goal ? { band: [shown(lo), shown(hi)] as [number, number], mark: { at: shown(now), name: t.goalStep.today } } : {}),
    keep: (v: number) => Math.max(least, round(metric ? v : lbToKg(v), 2)),
    bad: goal ? t.plan.goalWeightLow(weightText(least, d.units)) : t.body.weightRange(weightText(LIMITS.weightKg[0], d.units, 0), weightText(LIMITS.weightKg[1], d.units, 0)),
  };
}
