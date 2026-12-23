import { expect, test } from 'vitest';
import { lunchNudge } from '$core/lunch';
import { atTime } from '$core/dates';
import type { Meal } from '$core/records';

const meal = (date: string, time: string, method: Meal['method'] = 'photo'): Meal => ({ date, at: atTime(date, time), title: 'Rice', method, items: [] });
const TODAY = '2026-12-23';

test('the nudge comes 20 minutes before the middle of the usual lunches', () => {
  expect(lunchNudge([meal('2026-12-20', '12:10'), meal('2026-12-21', '12:30'), meal('2026-12-22', '14:40')], TODAY)).toEqual({ hour: 12, minute: 10 });
  // an even number of days: between the middle two; across the hour
  expect(lunchNudge([meal('2026-12-19', '12:00'), meal('2026-12-20', '12:10'), meal('2026-12-21', '12:20'), meal('2026-12-22', '13:00')], TODAY)).toEqual({ hour: 11, minute: 55 });
});

test('it waits for three days with a lunch', () => {
  // two meals on one day are one lunch, the first; breakfast, dinner, a supplement, a day out of the two weeks and tomorrow are none
  const two = [meal('2026-12-21', '12:00'), meal('2026-12-21', '14:00'), meal('2026-12-22', '12:00')];
  expect(lunchNudge([...two, meal('2026-12-20', '08:00'), meal('2026-12-20', '19:00'), meal('2026-12-20', '12:00', 'supplement'), meal('2026-12-09', '12:00'), meal('2026-12-24', '12:00')], TODAY)).toBeNull();
  expect(lunchNudge([...two, meal('2026-12-10', '12:00')], TODAY)).toEqual({ hour: 11, minute: 40 });
  expect(lunchNudge([], TODAY)).toBeNull();
});
