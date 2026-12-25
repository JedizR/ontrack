// The training week as data: moving a day, the day a changed program starts, and the weeks behind and ahead as they were
// planned and done. Pure.
import { V, type Muscle } from './engine';
import { addDays, daysBetween, sundayOf, weekdayOf } from './dates';
import { planFor } from './day';
import { sessionTitle } from './session-title';
import type { Plan, Session, SessionLog } from './records';

/** Cardio after a lift is a session of its own on the same day, found by its lift's key. */
export const afterKey = (key: string) => `${key.slice(0, 18)}-c`;
/** One session on another day, its cardio with it. */
export const moveSession = (sessions: Session[], key: string, to: number) => sessions.map((s) => (s.key === key || s.key === afterKey(key) ? { ...s, weekday: to } : s));
/** A whole day's training on another day; what was there takes its place. */
export const swapDays = (sessions: Session[], a: number, b: number) => sessions.map((s) => (s.weekday === a ? { ...s, weekday: b } : s.weekday === b ? { ...s, weekday: a } : s));

type Shown = Omit<Session, 'exercises'>;
/** The day a program changed today starts: tomorrow when a session `planned` for today is done, so the day keeps the target it was trained and eaten to. */
export const changesFrom = (planned: Shown[], logs: SessionLog[], today: string) =>
  logs.some((l) => l.date === today && l.status === 'done' && !l.extra && planned.some((s) => s.key === l.sessionKey && s.weekday === weekdayOf(today))) ? addDays(today, 1) : today;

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
/**
 * This week as the board lists it: each day as its own plan had it, and `own`, what the program has on that weekday, every
 * week. `later`: that is something else than the day had, so it starts next week. `before` the `first` plan there was
 * nothing to do; the day shows what it will have.
 */
export const boardDays = (week: TrainWeek, program: Session[], first: string) => week.days.map(({ date, items }) => {
  const d = weekdayOf(date), own = program.filter((s) => s.weekday === d), before = date < first && !items.length && own.length > 0;
  const look = (list: Shown[]) => list.map((s) => `${sessionTitle(s)} ${s.minutes}`).join();
  return { d, date, own, before, items: before ? own.map((session): TrainDay['items'][number] => ({ session })) : items, later: !before && look(items.filter((i) => !i.extra).map((i) => i.session)) !== look(own) };
});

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
