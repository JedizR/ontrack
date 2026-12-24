// Days kept: a day with at least one meal on it. They only ever add up: a missed day takes nothing away, and nothing
// here looks at weight or calories. Three land in the first month, then further and further apart.
import type { Meal } from './records';

type Badge = { id: 'photo' | number; day: number };
export const KEEPS = [3, 7, 14, 30, 60, 100, 180, 365] as const;

/** The days with something logged, oldest first. */
export const daysKept = (meals: Pick<Meal, 'date'>[]) => [...new Set(meals.map((m) => m.date))].sort();

/** Every badge, with whether it is earned and the day it was (`on`): the first photo, then the days kept. `next` is the one being worked toward. */
export function badges(meals: Pick<Meal, 'date' | 'method'>[]) {
  const kept = daysKept(meals), days = kept.length;
  const photo = daysKept(meals.filter((m) => m.method === 'photo'))[0];
  const all = [{ id: 'photo' as const, need: 1, earned: !!photo, on: photo }, ...KEEPS.map((n) => ({ id: n, need: n, earned: days >= n, on: kept[n - 1] as string | undefined }))];
  return { days, all, next: KEEPS.find((n) => days < n) ?? null };
}

/** Coming back: at least three quiet days since the last one kept, and nothing yet today. The number of days kept, or null. */
export function comeback(meals: Pick<Meal, 'date'>[], today: string, daysBetween: (a: string, b: string) => number) {
  const kept = daysKept(meals), last = kept.at(-1);
  return last && daysBetween(last, today) > 3 ? kept.length : null;
}
