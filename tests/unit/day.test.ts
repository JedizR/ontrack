// Today's numbers and the date helpers behind them.
import { describe, expect, test, vi } from 'vitest';
import { dayPhotos, dayView, mealSource, planFor, recentFoods, recentMeals, usualMeals } from '$core/day';
import { addDays, atTime, clock, dayTitle, dayTitleShort, daysBetween, lastWeek, localDayOf, setDayEnd, stampOn, timeOf, today, weekdayOf } from '$core/dates';
import type { Meal, MealItem, Plan, Session } from '$core/records';

// vector A of docs/SCIENCE.md: training Monday, Wednesday, Friday, Saturday
const PLAN: Plan = { effectiveFrom: '2026-11-11', goal: 'gain', ratePctPerWeek: 0.5, weightKg: 60, bmr: 1573.75, baseline: 1888.5, eeeByWeekday: [240, 0, 240, 0, 240, 240, 0], delta: 330, proteinG: 108, fatG: 66, flags: [], tdeeSource: 'formula', engineVersion: 1, source: 'onboarding' };
const SESSIONS: Session[] = [0, 2, 4, 5].map((weekday, i) => ({ key: `s${i}`, weekday, name: 'Strength', type: 'strength', minutes: 60, intensity: 'moderate' }));
const item = (kcal: number, source: MealItem['source'] = 'db', foodId?: string, grams?: number): MealItem => ({ name: 'x', kcal, protein: 10, carbs: 20, fat: 5, source, foodId, grams });
const meal = (at: string, title: string, items: MealItem[]): Meal => ({ date: at.slice(0, 10), at, title, method: 'search', items });
const WED = '2026-11-11';
const base = { plan: PLAN, sex: 'male' as const, mode: 'matched' as const, date: WED, sessions: SESSIONS, logs: [], meals: [] };

describe('dayView', () => {
  test('a training day carries its exercise energy, and the band and macros follow the target', () => {
    const v = dayView({ ...base, meals: [meal(`${WED}T05:00:00.000Z`, 'a', [item(1840)])] });
    expect(v.target).toBe(2460);
    expect(v.zone).toEqual([0.9 * 2460, 1.15 * 2460]);
    expect(v.macros.proteinG).toBe(108);
    expect(v.eaten.kcal).toBe(1840);
    expect(v.status).toBe('below');
    expect(v.training).toBe(true);
    expect(v.sessions.map((s) => s.status)).toEqual([undefined]);
  });
  test('an activity added on a rest day adds its energy to that day only, done, and makes it a training day', () => {
    const THU = '2026-11-12';
    const walk: Session = { key: 'xa', weekday: 3, name: 'Walk', type: 'walk', minutes: 60, intensity: 'moderate' };
    const logs = [{ date: THU, sessionKey: 'xa', status: 'done' as const, extra: walk }];
    const v = dayView({ ...base, date: THU, logs });
    expect(v.target).toBeGreaterThan(2220);
    expect([v.training, v.sessions.length, v.sessions[0].status]).toEqual([true, 1, 'done']);
    // the next Thursday, and the plan's own sessions, are untouched
    expect(dayView({ ...base, date: '2026-11-19', logs }).target).toBe(2220);
    expect(dayView({ ...base, logs }).sessions).toHaveLength(1);
  });
  test('a rest day, and a skipped session, use the rest target; done keeps the training target', () => {
    expect(dayView({ ...base, date: '2026-11-12' }).target).toBe(2220);
    const skipped = dayView({ ...base, logs: [{ date: WED, sessionKey: 's1', status: 'skipped' }] });
    expect([skipped.target, skipped.training]).toEqual([2220, false]);
    expect(dayView({ ...base, logs: [{ date: WED, sessionKey: 's1', status: 'done' }] }).target).toBe(2460);
  });
  test('even mode spreads the week over every day', () => {
    expect(dayView({ ...base, mode: 'even' }).target).toBe(dayView({ ...base, mode: 'even', date: '2026-11-12' }).target);
    // done today, then moved to Friday: the week still holds it once
    const s1 = base.sessions[0], moved = { ...base, mode: 'even' as const, sessions: [{ ...s1, weekday: 4 }] };
    expect(dayView({ ...moved, logs: [{ date: WED, sessionKey: s1.key, status: 'done', extra: s1 }] }).target).toBe(dayView(moved).target);
  });
});

test('the plan for a date is the newest that has started; before the first, the first', () => {
  const later = { ...PLAN, effectiveFrom: '2026-11-20', delta: 400 };
  const plans = [{ updatedAt: 2, data: later }, { updatedAt: 1, data: PLAN }];
  expect(planFor(plans, '2026-11-19')).toBe(PLAN);
  expect(planFor(plans, '2026-11-20')).toBe(later);
  expect(planFor(plans, '2026-11-01')).toBe(PLAN);
  expect(planFor([], WED)).toBeNull();
});

test('recent meals are distinct by title and calories, newest first', () => {
  const ms = [
    meal('2026-11-10T01:00:00.000Z', 'Oats', [item(400)]),
    meal('2026-11-11T01:00:00.000Z', 'Oats', [item(400)]),
    meal('2026-11-11T05:00:00.000Z', 'Rice', [item(600)]),
    meal('2026-11-09T05:00:00.000Z', 'Oats', [item(500)]),
  ].map((data, i) => ({ id: String(i), data }));
  expect(recentMeals(ms).map((m) => m.id)).toEqual(['2', '1', '3']);
  expect(recentMeals(ms, 1).length).toBe(1);
});

test('recent foods keep the grams used last', () => {
  const ms = [meal('2026-11-10T01:00:00.000Z', 'a', [item(1, 'db', 'egg', 50)]), meal('2026-11-11T01:00:00.000Z', 'b', [item(1, 'db', 'egg', 100), item(1, 'manual')])];
  expect(recentFoods(ms)).toEqual([{ foodId: 'egg', grams: 100 }]);
});

test('a meal is an estimate if any item is, a quick add if all are typed', () => {
  expect(mealSource([item(1), item(1, 'estimate')])).toBe('estimate');
  expect(mealSource([item(1, 'manual')])).toBe('manual');
  expect(mealSource([item(1), item(1, 'manual')])).toBe('database');
});

describe('dates', () => {
  test('day arithmetic stays on calendar days across months and daylight saving', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDays('2026-03-08', 1)).toBe('2026-03-09');
    expect(daysBetween('2026-10-31', '2026-11-11')).toBe(11);
    expect(lastWeek(WED)).toEqual(['2026-11-05', '2026-11-06', '2026-11-07', '2026-11-08', '2026-11-09', '2026-11-10', WED]);
    expect(weekdayOf(WED)).toBe(2);
  });
  test('a clock time round trips through a local day', () => {
    expect(timeOf(atTime(WED, '08:10'))).toBe('08:10');
    expect(dayTitle('2026-11-09')).toBe('Monday, Nov 9');
    expect(dayTitleShort('2026-11-09')).toBe('Mon, Nov 9'); // the big title on Today
  });
  test('a day ends when the person says it does', () => {
    vi.useFakeTimers();
    const at = (day: number, h: number, m = 0) => { const d = new Date(2026, 10, day, h, m); vi.setSystemTime(d); return d.toISOString(); };
    try {
      at(12, 0, 0);
      expect([today(), clock()]).toEqual(['2026-11-12', '00:00']); // midnight, as it always was
      setDayEnd(2);
      const late = at(12, 1, 59);
      expect([today(), clock()]).toEqual([WED, '25:59']);
      expect(clock() >= '18:00').toBe(true); // still the evening, for the cards that wait for it
      expect(stampOn(today())).toBe(late); // logged on Wednesday, at the time it really was
      expect(localDayOf(late)).toBe(WED);
      expect(timeOf(late)).toBe('01:59');
      expect(localDayOf(at(11, 23, 30))).toBe(WED);
      at(12, 2, 0);
      expect([today(), clock()]).toEqual(['2026-11-12', '02:00']);
      // a time set by hand on a day: before it ends is after its midnight
      expect(atTime(WED, '01:30')).toBe(new Date(2026, 10, 12, 1, 30).toISOString());
      expect(atTime(WED, '02:30')).toBe(new Date(2026, 10, 11, 2, 30).toISOString());
      at(1, 1, 0);
      expect(today()).toBe('2026-10-31'); // across a month
    } finally {
      setDayEnd(0);
      vi.useRealTimers();
    }
  });
  test('logged at night for another day, a meal is put at dinner; by day, at this clock time', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date(2026, 10, 12, 2, 30));
      expect(timeOf(stampOn(WED))).toBe('20:00');
      vi.setSystemTime(new Date(2026, 10, 12, 13, 5));
      expect(timeOf(stampOn(WED))).toBe('13:05');
    } finally { vi.useRealTimers(); }
  });
  test('what is usual now, after midnight on a late day, is what is eaten after midnight', () => {
    const at = (h: number) => ({ data: { date: WED, at: new Date(2026, 10, 12, h, 0).toISOString(), title: `${h}`, method: 'quick', items: [item(1)] } as Meal });
    expect(usualMeals([at(14), at(1), at(9)], '25:30')[0].data.title).toBe('1');
    expect(usualMeals([at(14), at(1), at(9)], '25:30', true).map((m) => m.data.title)).toEqual(['1']);
  });
});

test('a day stands behind its largest meal with a photo', () => {
  const at = (id: string, date: string, kcal: number, thumb?: true) => ({ id, data: { date, at: `${date}T05:00:00.000Z`, title: id, method: 'photo', thumb, items: [{ name: id, kcal, protein: 0, carbs: 0, fat: 0, source: 'db' }] } as Meal });
  expect([...dayPhotos([at('a', '2026-11-10', 300, true), at('b', '2026-11-10', 700, true), at('c', '2026-11-10', 900), at('d', '2026-11-11', 900)])]).toEqual([['2026-11-10', 'b']]);
});
