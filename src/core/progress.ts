// Progress and the weekly check-in, from the stored records (SCIENCE.md section 10):
// each day's numbers as Today shows them, weeks of them, the weight trend, and the check-in's input. Pure: callers
// pass the records in, so the same code runs on the store, the seeder and the tests.
import {
  aerobicMinutes, checkin, isComplete, planFromBaseline, slope, smooth, STRENGTH, tdeeAvg, V, U,
  type CheckinInput, type CheckinResult,
} from './engine';
import { dayView, planFor } from './day';
import { addDays, daysBetween, sundayOf, weekdayOf } from './dates';
import type { Collection, DataOf, Meal, Plan, Profile, Session, SessionLog, Weight } from './records';

type PlanRec = { updatedAt: number; data: Plan };

export type Records = { profile: Profile; plans: PlanRec[]; sessions: Session[]; logs: SessionLog[]; meals: Meal[]; weights: Weight[]; closed: string[] };
type Planned = { session: Omit<Session, 'exercises'>; status?: SessionLog['status'] };
export type DayStats = {
  date: string; target: number; intake: number; protein: number; /** the protein its own plan asked for */ proteinG: number; items: number; closed: boolean; onTrack: boolean; complete: boolean;
  /** The day's sessions as Today shows them, each with its done or skipped mark */
  sessions: Planned[];
};
/**
 * Progress's training card for a week, from the done and skipped marks: sessions planned, done and skipped;
 * strength sessions done (against `V.strengthSessions`); moderate-equivalent cardio minutes done, against the WHO range.
 */
export type TrainingStats = { planned: number; done: number; strength: number; cardioMinutes: number };
/** Sunday to Saturday, `start` its Sunday; the last one holds the days so far */
export type WeekStats = {
  start: string; days: DayStats[]; meanIntake: number | null; meanTarget: number; meanProtein: number | null; onTrack: number;
  training: TrainingStats;
};

/** A week's training from its days: a session counts as done only when marked done. */
export function trainingOf(days: DayStats[]): TrainingStats {
  const all = days.flatMap((d) => d.sessions);
  const done = all.filter((s) => s.status === 'done').map((s) => s.session);
  const cardioMinutes = aerobicMinutes(done);
  return {
    planned: all.length,
    done: done.length,
    strength: done.filter((s) => STRENGTH.has(s.type)).length,
    cardioMinutes,
  };
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

/** An account's days, weeks, trend and check-in, read from its records. */
export function account(r: Records) {
  const byDate = new Map<string, Meal[]>();
  for (const m of r.meals) {
    const list = byDate.get(m.date);
    if (list) list.push(m);
    else byDate.set(m.date, [m]);
  }
  const weights = [...r.weights].sort((a, b) => a.date.localeCompare(b.date));
  const trend = smooth(weights.map((w) => w.kg));
  const closed = new Set(r.closed);
  /** The account's first day: its first plan or its first weigh-in. The check-in counts from here. */
  const first = [...r.plans.map((p) => p.data.effectiveFrom), weights[0]?.date].filter(Boolean).sort()[0] as string | undefined;
  /** The first day there is anything to look back on: a meal can be from before the plan. */
  const start = [first, ...byDate.keys()].filter(Boolean).sort()[0] as string | undefined;

  function day(date: string): DayStats | null {
    const plan = planFor(r.plans, date);
    if (!plan) return null;
    const meals = byDate.get(date) ?? [];
    const v = dayView({ plan, sex: r.profile.sex, mode: r.profile.calorieMode, date, sessions: r.sessions, logs: r.logs, meals });
    // a supplement taken with no calories (creatine) is not a logged food: it does not make a day complete
    const items = meals.reduce((a, m) => a + m.items.filter((i) => i.kcal > 0 || !i.supplementId).length, 0);
    const d = { target: v.target, intake: v.eaten.kcal, items, closed: closed.has(date) };
    return {
      date, ...d, protein: v.eaten.protein, proteinG: plan.proteinG, onTrack: meals.length > 0 && v.counts, complete: isComplete({ day: 0, ...d }), sessions: v.sessions,
    };
  }

  /** `n` weeks, Sunday to Saturday, the last the one `end` is in, oldest first. Averages, the target's too, are over complete days. */
  function weeks(end: string, n: number): WeekStats[] {
    return Array.from({ length: n }, (_, i) => {
      const start = addDays(sundayOf(end), -U.daysPerWeek * (n - 1 - i));
      const days = Array.from({ length: U.daysPerWeek }, (_, k) => addDays(start, k)).filter((d) => d <= end).map(day).filter((d): d is DayStats => !!d);
      const complete = days.filter((d) => d.complete);
      return {
        start,
        days,
        meanIntake: mean(complete.map((d) => d.intake)),
        meanTarget: mean((complete.length ? complete : days).map((d) => d.target)) ?? 0,
        meanProtein: mean(complete.map((d) => d.protein)),
        onTrack: days.filter((d) => d.onTrack).length,
        // before the account began nothing was planned
        training: trainingOf(days.filter((d) => !first || d.date >= first)),
      };
    });
  }

  /** Weigh-ins with the smoothed trend at each, oldest first. */
  const points = weights.map((w, i) => ({ date: w.date, kg: w.kg, trend: trend[i] }));
  /** The trend weight on `date`: the last weigh-in's trend on or before it. */
  const trendOn = (date: string) => points.filter((p) => p.date <= date).at(-1)?.trend;

  /**
   * The check-in's input on `date`: the 21 days ending that day (none before the account's first), every weigh-in up
   * to it as day numbers counted from it, and that day's plan, whose maintenance the window measured.
   */
  function checkinInput(date: string): CheckinInput | null {
    const plan = planFor(r.plans, date);
    if (!plan) return null;
    const days = Array.from({ length: V.rateWindowDays }, (_, i) => day(addDays(date, i + 1 - V.rateWindowDays))!)
      .filter((d) => !first || d.date >= first)
      .map((d) => ({ day: daysBetween(date, d.date), target: d.target, intake: d.intake, items: d.items, closed: d.closed }));
    const weighIns = weights.filter((w) => w.date <= date).map((w) => ({ day: daysBetween(date, w.date), kg: w.kg }));
    const { sex, heightCm, experience } = r.profile;
    return { today: 0, plan, profile: { sex, heightCm, experience }, weighIns, days, trendKg: trendOn(date) ?? plan.weightKg };
  }

  /**
   * The check-in on `date`. A program change or a Settings edit made that day waits in tomorrow's plan; a raise or a
   * lower keeps its exercise energy, goal and pace, so accepting never undoes either.
   */
  function checkinOn(date: string): CheckinResult | null {
    const input = checkinInput(date);
    if (!input) return null;
    const result = checkin(input);
    const next = planFor(r.plans, addDays(date, 1));
    const p = result.plan;
    if (!p || !next || next === input.plan) return result;
    const { sex, heightCm, experience } = r.profile;
    const basis = { sex, heightCm, experience, weightKg: p.weightKg, goal: next.goal, ratePctPerWeek: next.ratePctPerWeek, maintainOnly: next.flags.includes('maintainOnly') };
    return { ...result, plan: planFromBaseline({ ...basis, bmr: p.bmr, baseline: p.baseline, eeeByWeekday: next.eeeByWeekday }) };
  }

  /** What a check-in on `date` will read, counted so far: the weigh-ins it needs, and the full days that let it measure what is burned. */
  function checkinNeeds(date: string, today: string) {
    const from = addDays(date, 1 - V.rateWindowDays), inside = (d: string) => d >= from && d <= today;
    const weighed = weights.filter((w) => inside(w.date));
    const days = Array.from({ length: V.rateWindowDays }, (_, i) => addDays(from, i)).filter((d) => inside(d) && (!first || d >= first) && day(d)?.complete);
    return {
      weighIns: weighed.length, days: days.length,
      // enough of them, and far enough apart by then
      enough: weighed.length >= V.minWeighIns && daysBetween(weighed[0].date, date) + 1 >= V.minSpanDays,
    };
  }

  /** What this person burns a day, the one number for it: measured by the last three weeks when they can, else what the plan works with. */
  function maintenance(date: string): { kcal: number; from: 'measured' | 'checkin' | 'formula' } | null {
    const plan = planFor(r.plans, date);
    if (!plan) return null;
    const measured = checkinOn(date)?.stats.tdeeObserved;
    return measured != null ? { kcal: measured, from: 'measured' } : { kcal: tdeeAvg(plan), from: plan.tdeeSource === 'measured' ? 'checkin' : 'formula' };
  }

  /**
   * When the trend reaches `goalKg`, at the rate the check-in measures: the earliest and the latest day, one standard
   * error of that rate faster and slower. Null when there are too few weigh-ins to have a rate, when the weight holds or
   * moves the other way, and when the slow end is too far ahead to mean anything.
   */
  function goalDate(date: string, goalKg: number): { from: string; to: string } | null {
    const p = weights.filter((w) => w.date <= date && daysBetween(w.date, date) < V.rateWindowDays).map((w) => ({ day: daysBetween(date, w.date), kg: w.kg }));
    const now = trendOn(date);
    if (now == null || p.length < V.minWeighIns || p.at(-1)!.day - p[0].day + 1 < V.minSpanDays) return null;
    const rate = slope(p)!, mx = mean(p.map((w) => w.day))!, my = mean(p.map((w) => w.kg))!;
    const sum = (f: (w: (typeof p)[number]) => number) => p.reduce((a, w) => a + f(w), 0);
    const error = Math.sqrt(sum((w) => (w.kg - my - rate * (w.day - mx)) ** 2) / (p.length - 2) / sum((w) => (w.day - mx) ** 2)) * V.goalDate.spread;
    const left = goalKg - now, way = Math.sign(left), speed = rate * way;
    if (!way || speed - error <= 0) return null;
    const [soon, late] = [speed + error, speed - error].map((s) => Math.ceil(Math.abs(left) / s));
    return late > V.goalDate.maxDays ? null : { from: addDays(date, soon), to: addDays(date, late) };
  }

  /**
   * One plain thing the last four weeks say about eating, or null: full days with a workout against the others, or
   * weekends against weekdays, whichever stands out more. Said only when there are enough days on both sides, and the
   * difference is large and well past chance (`V.finding`). `kcal` is signed, to the nearest `V.finding.step`.
   */
  function finding(date: string): { on: 'training' | 'weekend'; kcal: number } | null {
    const full = weeks(date, 4).flatMap((w) => w.days).filter((d) => d.complete);
    const compare = (on: 'training' | 'weekend', is: (d: DayStats) => boolean) => {
      const [a, b] = [full.filter(is), full.filter((d) => !is(d))].map((x) => x.map((d) => d.intake));
      if (Math.min(a.length, b.length) < V.finding.minDays) return null;
      const [ma, mb] = [mean(a)!, mean(b)!], by = (x: number[], m: number) => x.reduce((s, v) => s + (v - m) ** 2, 0) / (x.length - 1) / x.length;
      const kcal = ma - mb, sure = Math.abs(kcal) / Math.sqrt(by(a, ma) + by(b, mb) || 1);
      return Math.abs(kcal) >= V.finding.kcal && sure >= V.finding.spread ? { on, sure, kcal: Math.round(kcal / V.finding.step) * V.finding.step } : null;
    };
    const best = [compare('training', (d) => d.sessions.some((s) => s.status === 'done')), compare('weekend', (d) => weekdayOf(d.date) >= 5)]
      .filter((f) => !!f).sort((a, b) => b.sure - a.sure)[0];
    return best ? { on: best.on, kcal: best.kcal } : null;
  }

  return { first, start, day, weeks, points, trendOn, checkinOn, checkinNeeds, maintenance, goalDate, finding };
}
export type Account = ReturnType<typeof account>;

type Store = { live<C extends Collection>(c: C): { updatedAt: number; data: DataOf[C] }[]; get<C extends Collection>(c: C, id: string): DataOf[C] | undefined };
/** The signed in account from the store, or null before onboarding. Inside a `$derived`, it follows every change. */
export function accountOf(db: Store) {
  const profile = db.get('profile', 'profile');
  if (!profile) return null;
  const data = <C extends Collection>(c: C) => db.live(c).map((x) => x.data);
  return account({
    profile,
    plans: db.live('plan'),
    sessions: db.get('program', 'program')?.sessions ?? [],
    logs: data('slog'),
    meals: data('meal'),
    weights: data('weight'),
    closed: data('day').filter((d) => d.closed).map((d) => d.date),
  });
}
