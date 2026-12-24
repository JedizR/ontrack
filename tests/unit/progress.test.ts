// The check-in as the app reads it from records: the seeder's accounts reach each outcome, and vectors F and G of
// docs/SCIENCE.md come out of the screens' own path. Also when a check-in is due.
import { describe, expect, test } from 'vitest';
import { OUTCOMES, seedRecords } from '../../dev/seed';
import { checkinDueOn, checkinWhen } from '$core/checkin-when';
import { account, trainingOf, type DayStats, type Records } from '$core/progress';
import { badges } from '$core/badges';
import { dayTarget, eeeByWeekday } from '$core/engine';
import { addDays, sundayOf, weekdayOf } from '$core/dates';
import type { Meal, Plan, Rec } from '$core/records';

const TODAY = '2026-11-11';
function records(recs: Rec[]): Records {
  const of = <T>(c: string) => recs.filter((r) => r.collection === c).map((r) => r.data as T);
  return {
    profile: of<Records['profile']>('profile')[0],
    plans: recs.filter((r) => r.collection === 'plan').map((r) => ({ updatedAt: r.updatedAt, data: r.data as Plan })),
    sessions: of<{ sessions: Records['sessions'] }>('program')[0].sessions,
    logs: of('slog'),
    meals: of('meal'),
    weights: of('weight'),
    closed: [],
  };
}
const run = (o: (typeof OUTCOMES)[number]) => account(records(seedRecords(o, TODAY))).checkinOn(TODAY)!;

test.each(OUTCOMES)('the %s account reaches its outcome', (o) => {
  expect(run(o).proposal.reason).toBe(o);
});

test('a supplement taken with no calories does not make a day complete; one with calories counts as an item', () => {
  const recs = seedRecords('raise', TODAY);
  const d = '2026-11-12';
  const supp = (kcal: number) => ({ name: 'S', kcal, protein: 0, carbs: 0, fat: 0, source: 'yours' as const, supplementId: 'x', scoops: 1 });
  const meal = (id: string, items: object[]) => ({ collection: 'meal' as const, id, updatedAt: 1, data: { date: d, at: `${d}T01:00:00.000Z`, title: 'M', method: 'quick', items } });
  const big = { name: 'Big', kcal: 2000, protein: 50, carbs: 250, fat: 70, source: 'manual' };
  expect(account(records([...recs, meal('a', [big]), meal('b', [supp(0)])])).day(d)?.complete).toBe(false);
  expect(account(records([...recs, meal('a', [big]), meal('b', [supp(120)])])).day(d)?.complete).toBe(true);
});

test('raise is vector F: raise by 100, to 2,560 on training days and 2,320 on rest days', () => {
  const r = run('raise');
  expect(r.stats.completeDays).toBe(12);
  expect(r.stats.meanIntake).toBe(2300);
  expect(r.stats.meanTarget).toBeCloseTo(2357.14, 2);
  expect(r.stats.tdeeObserved).toBeCloseTo(2223, 6);
  expect(r.proposal.kcalChange).toBe(100);
  expect(dayTarget(r.plan!, { sex: 'male', mode: 'matched', weekday: 0 })).toBe(2560);
  expect(dayTarget(r.plan!, { sex: 'male', mode: 'matched', weekday: 1 })).toBe(2320);
});

test('adherence is vector G: 87 percent of the target, no change', () => {
  const r = run('adherence');
  expect(r.stats.meanIntake! / r.stats.meanTarget).toBeCloseTo(0.87, 2);
  expect(r.proposal).toEqual({ kcalChange: 0, reason: 'adherence' });
});

test('a program change waiting for tomorrow keeps its exercise energy in the raised plan', () => {
  const recs = records(seedRecords('raise', TODAY));
  const today = recs.plans[0].data;
  const sessions = recs.sessions.filter((s) => s.weekday !== 5); // Saturday's session dropped today
  recs.plans.push({ updatedAt: 2, data: { ...today, effectiveFrom: '2026-11-12', source: 'edit', eeeByWeekday: eeeByWeekday(sessions, 60), sessions } });
  const r = account(recs).checkinOn(TODAY)!;
  expect(r.proposal).toEqual({ kcalChange: 100, reason: 'raise' }); // measured on today's plan, as vector F
  expect(r.plan!.eeeByWeekday).toEqual(eeeByWeekday(sessions, 60));
  expect(r.plan!.baseline).toBeCloseTo(1987.18, 2);
});

test('a goal changed in Settings today waits in tomorrow\'s plan, and an accepted check-in keeps it', () => {
  const recs = records(seedRecords('raise', TODAY));
  const today = recs.plans[0].data;
  recs.plans.push({ updatedAt: 2, data: { ...today, effectiveFrom: '2026-11-12', source: 'edit', goal: 'maintain', ratePctPerWeek: 0 } });
  const r = account(recs).checkinOn(TODAY)!;
  expect(r.plan).toMatchObject({ goal: 'maintain', ratePctPerWeek: 0, delta: 0 });
  expect(r.plan!.baseline).toBeCloseTo(1987.18, 2);
});

test('the window holds no day before the account began', () => {
  const recs = records(seedRecords('raise', TODAY).filter((r) => r.collection !== 'weight' || (r.data as { date: string }).date >= '2026-10-25'));
  recs.plans[0].data = { ...recs.plans[0].data, effectiveFrom: '2026-10-25' };
  expect(account(recs).checkinOn(TODAY)!.stats.days).toBe(18);
});

describe('due', () => {
  const plan = (effectiveFrom: string, source: Plan['source']) => ({ updatedAt: 1, data: { effectiveFrom, source } as Plan });
  test('on the check-in weekday once the plan has been in effect 14 days', () => {
    expect(checkinDueOn([plan('2026-10-28', 'onboarding')], 2, '2026-11-11')).toBe(true); // 15 days
    expect(checkinDueOn([plan('2026-11-04', 'onboarding')], 2, '2026-11-11')).toBe(false); // 8 days
    expect(checkinDueOn([plan('2026-10-28', 'onboarding')], 3, '2026-11-11')).toBe(false); // another weekday
  });
  test('a plan accepted at a check-in is checked again two weeks later on the same weekday', () => {
    const plans = [plan('2026-10-14', 'onboarding'), plan('2026-10-29', 'checkin')]; // accepted on Wednesday 28 October
    expect(checkinDueOn(plans, 2, '2026-11-04')).toBe(false);
    expect(checkinDueOn(plans, 2, '2026-11-11')).toBe(true);
  });
  test('a program change does not restart the count', () => {
    expect(checkinDueOn([plan('2026-10-28', 'onboarding'), plan('2026-11-06', 'edit')], 2, '2026-11-11')).toBe(true);
  });
  test('a goal, pace or baseline changed in Settings restarts it', () => {
    const was = { updatedAt: 1, data: { effectiveFrom: '2026-10-28', source: 'onboarding', goal: 'gain', ratePctPerWeek: 0.5, baseline: 1900 } as Plan };
    const edit = (d: Partial<Plan>) => ({ updatedAt: 2, data: { ...was.data, effectiveFrom: '2026-11-06', source: 'edit', ...d } as Plan });
    expect(checkinDueOn([was, edit({ eeeByWeekday: [0, 0, 0, 0, 0, 0, 0] })], 2, '2026-11-11')).toBe(true); // a program change
    expect(checkinDueOn([was, edit({ goal: 'lose' })], 2, '2026-11-11')).toBe(false);
    expect(checkinDueOn([was, edit({ ratePctPerWeek: 0.25 })], 2, '2026-11-11')).toBe(false);
    expect(checkinDueOn([was, edit({ baseline: 2000 })], 2, '2026-11-11')).toBe(false);
    expect(checkinDueOn([was, edit({ goal: 'lose' })], 2, '2026-11-25')).toBe(true); // 20 days after the change
  });
});

describe('the training card (F20)', () => {
  test('from the seeded marks: four sessions planned a week, all done but today\'s', () => {
    const weeks = account(records(seedRecords('on_track', TODAY))).weeks(TODAY, 4);
    expect(weeks.map((w) => w.start)).toEqual(['2026-10-18', '2026-10-25', '2026-11-01', '2026-11-08']); // Sundays
    expect(weeks.slice(0, 3).map((w) => w.training)).toEqual(Array(3).fill({ planned: 4, done: 4, strength: 4, cardioMinutes: 0 }));
    expect(weeks[3].days.map((d) => d.date)).toEqual(['2026-11-08', '2026-11-09', '2026-11-10', TODAY]); // the days so far
    expect(weeks[3].training).toMatchObject({ planned: 2, done: 1, strength: 1 }); // Monday's, and today's not marked yet
  });
  test('a week before the account began plans nothing', () => {
    const weeks = account(records(seedRecords('on_track', TODAY))).weeks(TODAY, 6);
    expect(weeks[0].training).toMatchObject({ planned: 0, done: 0 });
    expect(weeks[1].training).toMatchObject({ planned: 2, done: 2 }); // it began on that Thursday
  });
  test('done and skipped marks, strength sessions, and cardio minutes, hard ones double', () => {
    const s = (key: string, type: 'strength' | 'cardio' | 'walk', minutes: number, intensity: 'light' | 'moderate' | 'hard' = 'moderate') =>
      ({ key, weekday: 0, name: key, type, minutes, intensity });
    const day = (sessions: DayStats['sessions']) => ({ sessions }) as DayStats;
    const t = trainingOf([
      day([{ session: s('lift', 'strength', 60), status: 'done' }, { session: s('bike', 'cardio', 40), status: 'done' }]), // 6.8 METs: double
      day([{ session: s('lift2', 'strength', 60), status: 'skipped' }, { session: s('walk', 'walk', 45), status: 'done' }]), // 3.8 METs: once
      day([{ session: s('run', 'cardio', 30) }]), // not marked: not done
    ]);
    expect(t).toEqual({ planned: 5, done: 3, strength: 1, cardioMinutes: 125 });
  });
});

describe('where the check-in stands', () => {
  const plan = (effectiveFrom: string, d: Partial<Plan> = {}) => ({ updatedAt: 1, data: { effectiveFrom, source: 'onboarding', goal: 'gain', ratePctPerWeek: 0.5, baseline: 1900, ...d } as Plan });
  const SUN = 6; // 2026-11-01, 08, 15 and 22 are Sundays
  test('the first comes on the weekday after two weeks, and the wait runs from the plan', () => {
    expect(checkinWhen([plan('2026-10-28')], SUN, '2026-11-04', [])).toEqual({ due: false, next: '2026-11-15', from: '2026-10-28' });
  });
  test('due on its day, and still there for the days after it', () => {
    const plans = [plan('2026-10-28')];
    expect(checkinWhen(plans, SUN, '2026-11-15', [])).toMatchObject({ due: true, next: '2026-11-15' });
    expect(checkinWhen(plans, SUN, '2026-11-18', [])).toMatchObject({ due: true, next: '2026-11-18' });
    expect(checkinWhen(plans, SUN, '2026-11-22', [])).toMatchObject({ due: true, next: '2026-11-22' });
  });
  test('once made, the next is a week on and the wait runs from it, late or not', () => {
    const plans = [plan('2026-10-28')];
    expect(checkinWhen(plans, SUN, '2026-11-15', ['2026-11-15'])).toEqual({ due: false, next: '2026-11-22', from: '2026-11-15' });
    expect(checkinWhen(plans, SUN, '2026-11-20', ['2026-11-18'])).toEqual({ due: false, next: '2026-11-22', from: '2026-11-18' });
  });
  test('a new target restarts the two weeks: an unopened one goes, and an accepted one is not asked again', () => {
    const plans = [plan('2026-10-28'), plan('2026-11-17', { goal: 'lose', source: 'edit' })];
    expect(checkinWhen(plans, SUN, '2026-11-16', [])).toMatchObject({ due: true });
    expect(checkinWhen(plans, SUN, '2026-11-18', [])).toEqual({ due: false, next: '2026-12-06', from: '2026-11-17' });
    const accepted = [plan('2026-10-28'), plan('2026-11-16', { source: 'checkin' })];
    expect(checkinWhen(accepted, SUN, '2026-11-15', ['2026-11-15'])).toEqual({ due: false, next: '2026-11-29', from: '2026-11-15' });
  });
  test('a new pace not saved yet, seen from tomorrow: two weeks of it first, whatever was due today', () => {
    const plans = [plan('2026-10-28'), { ...plan('2026-11-16', { ratePctPerWeek: 0.25, source: 'edit' }), updatedAt: Infinity }];
    expect(checkinWhen(plans, SUN, '2026-11-16', []).next).toBe('2026-11-29');
  });
  test('what it needs, counted in the three weeks it will read', () => {
    const need = (o: (typeof OUTCOMES)[number]) => account(records(seedRecords(o, TODAY)));
    expect(need('raise').checkinNeeds(TODAY, TODAY)).toEqual({ weighIns: 13, days: 12, enough: true });
    expect(need('need_data').checkinNeeds(TODAY, TODAY)).toEqual({ weighIns: 6, days: 12, enough: false });
    // a week on, the first of the three weeks has gone
    expect(need('raise').checkinNeeds('2026-11-18', TODAY)).toMatchObject({ weighIns: 8, enough: true });
  });
});

test('looking back starts with the earliest meal, and the check-in still counts from the plan', () => {
  const recs = records(seedRecords('raise', TODAY));
  const before: Meal = { ...recs.meals[0], date: '2026-09-02', at: '2026-09-02T05:00:00.000Z' };
  const a = account({ ...recs, meals: [...recs.meals, before] });
  expect([a.start, a.first]).toEqual(['2026-09-02', '2026-10-15']);
  expect(a.day('2026-09-02')).toMatchObject({ items: 1 });
  expect(a.checkinOn(TODAY)).toEqual(account(recs).checkinOn(TODAY));
  expect(account(recs).start).toBe('2026-10-15');
});

test('one maintenance: measured when three weeks can, else the last check-in, else the formula', () => {
  const recs = records(seedRecords('raise', TODAY)), few = records(seedRecords('need_data', TODAY));
  expect(account(recs).maintenance(TODAY)).toEqual({ kcal: expect.closeTo(2223, 6), from: 'measured' });
  expect(account(few).maintenance(TODAY)).toEqual({ kcal: expect.closeTo(2025.64, 1), from: 'formula' });
  few.plans[0].data = { ...few.plans[0].data, tdeeSource: 'measured' };
  expect(account(few).maintenance(TODAY)?.from).toBe('checkin');
});

describe('the day a goal weight is reached', () => {
  const base = records(seedRecords('raise', TODAY));
  /** a weigh-in a day for `n` days, `perDay` kg apart, off by `noise` one way and the other */
  const at = (perDay: number, goal: number, { n = 21, noise = 0 } = {}) => account({ ...base, weights: Array.from({ length: n }, (_, i) => ({ date: addDays(TODAY, i + 1 - n), kg: 70 + perDay * i + (i % 2 ? noise : -noise) })) }).goalDate(TODAY, goal);
  test('a steady rate gives one day', () => {
    const now = account({ ...base, weights: Array.from({ length: 21 }, (_, i) => ({ date: addDays(TODAY, i - 20), kg: 70 - 0.05 * i })) }).trendOn(TODAY)!;
    expect(at(-0.05, now - 4.99)).toEqual({ from: '2027-02-19', to: '2027-02-19' }); // 100 days
  });
  test('a noisy one gives a range around it, wider the noisier', () => {
    const wide = (noise: number) => { const r = at(-0.05, 65, { noise })!; return (Date.parse(r.to) - Date.parse(r.from)) / 86400000; };
    expect(wide(0.2)).toBeGreaterThan(3);
    expect(wide(0.5)).toBeGreaterThan(wide(0.2));
  });
  test('none when the weight goes the other way, holds, is there, or could take years', () => {
    expect(at(0.05, 65)).toBeNull();
    expect(at(0, 65)).toBeNull();
    expect(at(-0.01, 65, { noise: 0.6 })).toBeNull(); // the slow end is not a loss at all
    expect(at(-0.004, 60)).toBeNull();
  });
  test('none from too few weigh-ins or too short a time', () => {
    expect(at(-0.05, 65, { n: 7 })).toBeNull();
    expect(at(-0.05, 65, { n: 13 })).toBeNull();
    expect(at(-0.05, 65, { n: 14 })).not.toBeNull();
  });
});

describe('one finding', () => {
  const base = records(seedRecords('raise', TODAY));
  /** four weeks eaten to `kcal(date)` */
  const eating = (kcal: (date: string) => number) => {
    const half = (date: string) => ({ name: 'x', kcal: kcal(date) / 2, protein: 0, carbs: 0, fat: 0, source: 'manual' as const });
    const meals = Array.from({ length: 28 }, (_, i) => addDays(TODAY, -i)).map((date): Meal => ({ date, at: `${date}T05:00:00.000Z`, title: '', method: 'quick', items: [half(date), half(date)] }));
    return account({ ...base, meals }).finding(TODAY);
  };
  const wobble = (date: string) => (Number(date.slice(8)) % 5) * 40;
  test('less on training days, more at weekends: the clearer one is said', () => {
    expect(eating((d) => 2300 + wobble(d) - ([0, 2, 4, 5].includes(weekdayOf(d)) ? 200 : 0))).toEqual({ on: 'training', kcal: expect.any(Number) });
    expect(eating((d) => 2300 + wobble(d) + (weekdayOf(d) >= 5 ? 400 : 0))).toEqual({ on: 'weekend', kcal: 400 });
  });
  test('nothing when the days are alike, the difference is small, or could be chance', () => {
    expect(eating((d) => 2300 + wobble(d))).toBeNull();
    expect(eating((d) => 2300 + (weekdayOf(d) >= 5 ? 60 : 0))).toBeNull();
    expect(eating((d) => 1600 + (Number(d.slice(8)) * 7919 % 1500) + (weekdayOf(d) >= 5 ? 120 : 0))).toBeNull();
  });
  test('nothing from a few days', () => expect(account(base).finding(sundayOf(TODAY))).toBeNull());
});

test('a badge knows the day it was earned: the third day kept, whatever is between them', () => {
  const kept = badges(['2026-11-02', '2026-10-30', '2026-11-02', '2026-11-09'].map((date) => ({ date, method: 'quick' as const })));
  expect(kept.days).toBe(3);
  expect(kept.all.find((b) => b.id === 3)).toMatchObject({ earned: true, on: '2026-11-09' });
  expect(kept.all.find((b) => b.id === 'photo')).toMatchObject({ earned: false, on: undefined });
  expect(kept.next).toBe(7);
});
