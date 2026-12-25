// Accounts that have trained: the owner's week (an upper and lower split, an hour, then half an hour on the treadmill), some
// weeks of it done, and somebody who only walks.
import { addDays, weekdayOf } from '../../src/core/dates.ts';
import { SEED, TODAY } from '../e2e/helpers.ts';

type Seed = (typeof SEED)[number] & { deleted?: true };
const lift = (key: string, weekday: number, name: string, exercises: [string, number, number, number][]) => ({ key, weekday, name, type: 'strength', minutes: 60, intensity: 'moderate', exercises: exercises.map(([exerciseId, sets, repsMin, repsMax]) => ({ exerciseId, sets, repsMin, repsMax })) });
const ride = (key: string, weekday: number) => ({ key: `${key}-c`, weekday, name: 'Cardio', type: 'cardio', minutes: 30, intensity: 'moderate', setup: { machine: 'treadmill', speedKmh: 6, inclinePct: 5 } });
const UPPER: [string, number, number, number][] = [['bench-press', 4, 6, 8], ['barbell-row', 4, 6, 10], ['lat-pulldown', 3, 8, 12], ['lateral-raise', 3, 12, 15]];
const LOWER: [string, number, number, number][] = [['back-squat', 4, 5, 8], ['romanian-deadlift', 3, 8, 12], ['leg-extension', 3, 10, 15], ['standing-calf-raise', 4, 10, 15]];
export const OWNER = [lift('u1', 0, 'Upper A', UPPER), ride('u1', 0), lift('l1', 2, 'Lower A', LOWER), ride('l1', 2), lift('u2', 3, 'Upper B', UPPER), ride('u2', 3), lift('l2', 5, 'Lower B', LOWER), ride('l2', 5)];

const plan = (id: string, effectiveFrom: string, sessions: object[]): Seed => ({ collection: 'plan', id, updatedAt: 2, data: { ...(SEED[1].data as object), effectiveFrom, sessions: sessions.map((s) => ({ ...s, exercises: undefined })) } }) as unknown as Seed;
const slog = (date: string, key: string, more = {}): Seed => ({ collection: 'slog', id: `slog:${date}:${key}`, updatedAt: 2, data: { date, sessionKey: key, status: 'done', ...more } }) as unknown as Seed;
const walk = (date: string, minutes: number) => slog(date, `x${date}`, { extra: { key: `x${date}`, weekday: weekdayOf(date), name: 'Walk', type: 'walk', minutes, intensity: 'moderate' } });

/** `n` weeks of the owner's program: three days a week at first, most of them done; this week up to yesterday. */
export function trained(n: number): Seed[] {
  const from = addDays(TODAY, -7 * (n - 1) - 2), early = OWNER.filter((s) => s.weekday !== 5), then = addDays(TODAY, -7 * 6 - 2);
  const out: Seed[] = [{ collection: 'program', id: 'program', updatedAt: 2, data: { name: 'Upper lower 4 days', sessions: OWNER } } as unknown as Seed, plan('seed-plan', from, n > 6 ? early : OWNER)];
  if (n > 6) out.push(plan('plan-2', then, OWNER));
  let k = 5;
  for (let d = from; d < TODAY; d = addDays(d, 1)) {
    for (const s of (n > 6 && d < then ? early : OWNER).filter((x) => x.weekday === weekdayOf(d))) { k = (k * 31 + 7) % 101; if (k > 14) out.push(slog(d, s.key)); }
    k = (k * 31 + 7) % 101;
    if (weekdayOf(d) === 6 && k > 55) out.push(walk(d, 40));
  }
  return out;
}
/** no program: a walk now and then */
export const WALKS: Seed[] = [
  { collection: 'program', id: 'program', updatedAt: 2, data: { name: '', sessions: [] } } as unknown as Seed, plan('seed-plan', addDays(TODAY, -25), []),
  ...[25, 22, 18, 17, 15, 11, 10, 8, 4, 2, 1].map((ago, i) => walk(addDays(TODAY, -ago), [30, 45, 30, 60, 20, 30, 45, 90, 30, 40, 30][i])),
];
