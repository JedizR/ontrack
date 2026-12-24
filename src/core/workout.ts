// The training week as data: moving a day, what today's ticks become when the program changes, and the weeks behind and
// ahead as they were planned and done. Pure.
import { V, type Muscle } from './engine';
import { addDays, daysBetween, sundayOf, weekdayOf } from './dates';
import { planFor } from './day';
import type { Plan, Session, SessionLog } from './records';

/** Cardio after a lift is a session of its own on the same day, found by its lift's key. */
export const afterKey = (key: string) => `${key.slice(0, 18)}-c`;
/** One session on another day, its cardio with it. */
export const moveSession = (sessions: Session[], key: string, to: number) => sessions.map((s) => (s.key === key || s.key === afterKey(key) ? { ...s, weekday: to } : s));
/** A whole day's training on another day; what was there takes its place. */
export const swapDays = (sessions: Session[], a: number, b: number) => sessions.map((s) => (s.weekday === a ? { ...s, weekday: b } : s.weekday === b ? { ...s, weekday: a } : s));

/**
 * Today's ticks when the program changes from `was` to `next`: only the logs that have to be written again. A session done
 * today that the new week does not have today stays done, as today's own activity; one that is back is the program's again.
 */
export function ticksAfter(logs: SessionLog[], was: Session[], next: Session[], date: string): SessionLog[] {
  const on = (list: Session[], key: string) => list.find((s) => s.key === key && s.weekday === weekdayOf(date));
  return logs.filter((l) => l.date === date && l.status === 'done').flatMap((l) => {
    const old = on(was, l.sessionKey), back = !!on(next, l.sessionKey);
    if (!l.extra) return old && !back ? [{ ...l, extra: old }] : [];
    const { extra: _, ...plain } = l;
    return back ? [plain] : [];
  });
}

type Shown = Omit<Session, 'exercises'>;
export type TrainDay = {
  date: string;
  items: { session: Shown; status?: SessionLog['status']; extra?: true }[];
  /** minutes marked done, and minutes planned that are not */
  done: number; plan: number;
};
/** Sunday to Saturday; `start` is its Sunday */
export type TrainWeek = { start: string; days: TrainDay[] };
type Input = { plans: { updatedAt: number; data: Plan }[]; sessions: Session[]; logs: SessionLog[]; today: string };

/**
 * The last `n` weeks, oldest first, this one whole, the days to come too. A day has the sessions of the plan in force on it,
 * none before the account's first plan, and what was marked done on it, planned or not.
 */
export function trainWeeks({ plans, sessions, logs, today }: Input, n: number): TrainWeek[] {
  const first = plans.map((p) => p.data.effectiveFrom).sort()[0];
  const marks = new Map<string, SessionLog[]>();
  for (const l of logs) marks.get(l.date)?.push(l) ?? marks.set(l.date, [l]);
  const sum = (list: TrainDay['items'], is: (status?: string) => boolean) => list.filter((i) => is(i.status)).reduce((a, i) => a + i.session.minutes, 0);
  return Array.from({ length: n }, (_, w) => {
    const start = addDays(sundayOf(today), -7 * (n - 1 - w));
    return {
      start,
      days: Array.from({ length: 7 }, (_, d) => {
        const date = addDays(start, d), mine = marks.get(date) ?? [], plan = planFor(plans, date);
        const planned: Shown[] = (plan?.sessions ?? sessions).filter((s) => s.weekday === weekdayOf(date));
        const items: TrainDay['items'] = [
          ...planned.map((session) => ({ session, status: mine.find((l) => !l.extra && l.sessionKey === session.key)?.status })).filter((i) => date >= (first ?? today) || i.status === 'done'),
          ...mine.filter((l) => l.extra).map((l) => ({ session: l.extra!, status: 'done' as const, extra: true as const })),
        ];
        return { date, items, done: sum(items, (s) => s === 'done'), plan: sum(items, (s) => !s) };
      }),
    };
  });
}
/** The first day there is anything to look back on. */
export const firstDay = ({ plans, logs, today }: Input) => [...plans.map((p) => p.data.effectiveFrom), ...logs.map((l) => l.date)].sort()[0] ?? today;
/** How many weeks that is, this one counted, at most `max`. */
export const weeksOf = (input: Input, max = 12) => Math.min(max, Math.max(1, Math.floor(daysBetween(sundayOf(firstDay(input)), input.today) / 7) + 1));
/** Days trained in a week. */
export const daysIn = (w: TrainWeek) => w.days.filter((d) => d.done).length;
/** Days trained a week over the last four whole weeks since the `first` day, and over the four before them; null where there is none. */
export function pace(weeks: TrainWeek[], first = ''): { now: number | null; was: number | null } {
  const whole = weeks.slice(0, -1).filter((w) => w.start >= first).map(daysIn), mean = (x: number[]) => (x.length ? Math.round(x.reduce((a, b) => a + b, 0) / x.length) : null);
  return { now: mean(whole.slice(-4)), was: mean(whole.slice(-8, -4)) };
}

/** A week's sets per muscle as the map's three steps, by the volume bands (S11): building, in range, high. */
export const weekLevels = (sets: Partial<Record<Muscle, number>>) =>
  Object.fromEntries(Object.entries(sets).filter(([, n]) => n! > 0).map(([m, n]) => [m, n! < V.setsBuilding ? 1 : n! < V.setsRange ? 2 : 3])) as Partial<Record<Muscle, 1 | 2 | 3>>;
