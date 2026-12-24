// What the iPhone widgets are given: ios/App/Widget/Day.swift reads these names, so a change here is a change there.
import { expect, test } from 'vitest';
import { atTime } from '$core/dates';
import { widgetDay } from '$core/widget';
import type { Collection, DataOf, Meal, Plan } from '$core/records';

const WED = '2026-11-11';
const PLAN: Plan = { effectiveFrom: '2026-11-02', goal: 'gain', ratePctPerWeek: 0.5, weightKg: 60, bmr: 1573.75, baseline: 1888.5, eeeByWeekday: [240, 0, 240, 0, 240, 240, 0], delta: 330, proteinG: 108, fatG: 66, flags: [], tdeeSource: 'formula', engineVersion: 1, source: 'onboarding' };
const PROFILE = { sex: 'male', birthYear: 2000, heightCm: 170, neat: 'seated', experience: 'intermediate', units: 'metric', calorieMode: 'matched', checkinWeekday: 6, screening: { pregnant: false, medical: false, eatingDisorder: false, at: '' }, onboardedAt: '' } as const;
const meal = (id: string, date: string, time: string, kcal: number, more: Partial<Meal> = {}): [string, Meal] =>
  [id, { date, at: atTime(date, time), title: id, method: 'photo', items: [{ name: id, kcal, protein: 30.4, carbs: 40, fat: 10, source: 'db' }], ...more }];

type Data = { [C in Collection]?: [string, DataOf[C]][] };
const store = (data: Data) => ({
  live: <C extends Collection>(c: C) => ((data[c] ?? []) as [string, DataOf[C]][]).map(([id, d]) => ({ id, updatedAt: 1, data: d })),
  get: <C extends Collection>(c: C, id: string) => ((data[c] ?? []) as [string, DataOf[C]][]).find(([k]) => k === id)?.[1],
});
const BASE: Data = {
  profile: [['profile', PROFILE]],
  plan: [['p', PLAN]],
  program: [['program', { name: '', sessions: [0, 2, 4, 5].map((weekday) => ({ key: `s${weekday}`, weekday, name: 'Push', type: 'strength' as const, minutes: 60, intensity: 'moderate' as const })) }]],
};

test('today, and the six days after it', () => {
  const d = widgetDay(store({
    ...BASE,
    meal: [meal('Dinner', WED, '19:00', 700, { thumb: true }), meal('Whey', WED, '08:05', 120, { method: 'supplement' }), meal('Creatine', WED, '08:00', 0, { method: 'supplement' }), meal('Sunday rice', '2026-11-08', '12:00', 2400), meal('Last week', '2026-11-07', '12:00', 2400)],
    slog: [['a', { date: WED, sessionKey: 's2', status: 'done' }], ['b', { date: '2026-11-13', sessionKey: 's4', status: 'skipped' }]],
    weight: [['2', { date: '2026-11-10', kg: 60.5 }], ['1', { date: '2026-11-09', kg: 60 }], ['3', { date: '2026-11-12', kg: 90 }]],
  }), WED, 3)!;
  expect(d).toMatchObject({ date: WED, ends: 3, kcal: 820, done: false, gain: true, macros: [91, 120, 30], protein: false, checkin: '2026-11-15' });
  // training days and rest days have their own targets, and so their own carbs; a skipped session gives its day back
  expect(d.targets).toEqual([2460, 2220, 2220, 2460, 2220, 2460, 2220]);
  expect(d.goals[0]).toEqual([108, 359, 66]);
  expect(d.goals).toHaveLength(7);
  expect(d.train).toEqual([[{ name: 'Push', min: 60, done: true }], [], [], [{ name: 'Push', min: 60, done: false }], [], [{ name: 'Push', min: 60, done: false }], []]);
  // Sunday to today; a day before that is another week's
  expect(d.days).toEqual({ [WED]: false, '2026-11-08': true });
  expect(d.over).toEqual([]);
  // in the order they were eaten; what has no calories is no plate; only a photo has one
  expect(d.meals).toEqual([{ at: '08:05', name: 'Whey', photo: undefined }, { at: '19:00', name: 'Dinner', photo: 'Dinner' }]);
  expect(d.weight).toMatchObject({ date: '2026-11-10', text: '60.5', unit: 'kg' });
  expect(d.weight!.trend).toHaveLength(2);
});

test('the last four plates, and pounds for who weighs in pounds', () => {
  const d = widgetDay(store({
    ...BASE,
    profile: [['profile', { ...PROFILE, units: 'imperial' }]],
    meal: ['07:00', '09:00', '12:00', '15:00', '18:00'].map((at) => meal(at, WED, at, 300)),
    weight: [['1', { date: WED, kg: 60 }]],
  }), WED, 0)!;
  expect(d.meals.map((m) => m.at)).toEqual(['09:00', '12:00', '15:00', '18:00']);
  expect(d.weight).toMatchObject({ text: '132.3', unit: 'lb' });
});

test('nothing without a plan, and no weight without a weigh-in', () => {
  expect(widgetDay(store({}), WED, 0)).toBeNull();
  expect(widgetDay(store({ profile: BASE.profile }), WED, 0)).toBeNull();
  expect(widgetDay(store(BASE), WED, 0)!.weight).toBeUndefined();
});

test('a day in its zone is done, and protein is reached from its band on', () => {
  const d = widgetDay(store({ ...BASE, meal: [1, 2, 3, 4].map((n) => meal(`m${n}`, WED, '12:00', 600)) }), WED, 0)!;
  expect(d).toMatchObject({ kcal: 2400, done: true, protein: true });
});

test('a day past its zone is over, not done', () => {
  const d = widgetDay(store({ ...BASE, meal: [1, 2, 3, 4, 5, 6].map((n) => meal(`m${n}`, WED, '12:00', 600)) }), WED, 0)!;
  expect(d).toMatchObject({ kcal: 3600, done: false, over: [WED], days: { [WED]: false } });
});
