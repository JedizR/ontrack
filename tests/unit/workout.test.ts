// The training week as data: moving days, ticks through a change of program, and the weeks as they were planned and done.
import { expect, test } from 'vitest';
import { afterKey, daysIn, moveSession, pace, swapDays, ticksAfter, trainWeeks, weeksOf } from '$core/workout';
import type { Plan, Session, SessionLog } from '$core/records';
import { dayAt, heightAt, ridge, xOf } from '$ui/ridge';

const s = (key: string, weekday: number, minutes = 60): Session => ({ key, weekday, name: key, type: 'strength', minutes, intensity: 'moderate' });
const done = (date: string, sessionKey: string, extra?: Session): SessionLog => ({ date, sessionKey, status: 'done', ...(extra ? { extra } : {}) });
const plan = (effectiveFrom: string, sessions?: Session[]) => ({ updatedAt: 1, data: { effectiveFrom, sessions } as Plan });
const days = (list: Session[]) => list.map((x) => x.weekday);

test('a session moves with the cardio linked to it, and a day swaps with the day it goes to', () => {
  const week = [s('up', 0), s(afterKey('up'), 0, 30), s('low', 2), s('run', 2, 20)];
  expect(days(moveSession(week, 'up', 4))).toEqual([4, 4, 2, 2]);
  expect(days(swapDays(week, 0, 2))).toEqual([2, 2, 0, 0]);
  expect(days(swapDays(week, 0, 5))).toEqual([5, 5, 2, 2]);
  expect(days(week)).toEqual([0, 0, 2, 2]); // the one given is not changed
  expect(afterKey('k'.repeat(24))).toHaveLength(20); // the record schema's longest key
});

test("today's ticks through a change of program: kept as the day's own, back to the program's when it has them again", () => {
  const wed = '2026-11-11', a = s('a', 2), b = s('b', 3), walk = s('w', 2, 30);
  const logs = [done(wed, 'a'), done('2026-11-04', 'a'), done(wed, 'w', walk), { ...done(wed, 'b'), status: 'skipped' as const }];
  expect(ticksAfter(logs, [a, b], [b], wed)).toEqual([done(wed, 'a', a)]);
  expect(ticksAfter(logs, [a, b], swapDays([a, b], 2, 3), wed)).toEqual([done(wed, 'a', a)]); // moved off today
  expect(ticksAfter(logs, [a, b], [a], wed)).toEqual([]);
  expect(ticksAfter([done(wed, 'a', a)], [b], [a, b], wed)).toEqual([done(wed, 'a')]);
});

test('weeks run Sunday to Saturday, show the plan in force each day, and invent none before the first', () => {
  const now = [s('new', 0), s('new2', 4)], old = [s('old', 0, 45)];
  const input = { plans: [plan('2026-11-02', old), plan('2026-11-10', now)], sessions: now, logs: [done('2026-11-02', 'old'), done('2026-11-07', 'x', s('x', 5, 40))], today: '2026-11-11' };
  const [before, last, week] = trainWeeks(input, 3);
  expect([before.start, last.start, week.start]).toEqual(['2026-10-25', '2026-11-01', '2026-11-08']);
  expect(before.days.every((d) => !d.items.length)).toBe(true); // the account was not there yet
  expect(last.days.map((d) => d.done)).toEqual([0, 45, 0, 0, 0, 0, 40]);
  expect(last.days.map((d) => d.plan)).toEqual([0, 0, 0, 0, 0, 0, 0]);
  expect(week.days.map((d) => d.plan)).toEqual([0, 45, 0, 0, 0, 60, 0]); // Monday was still the old plan's
  expect(daysIn(last)).toBe(2);
  expect(weeksOf(input)).toBe(2);
  expect(weeksOf({ ...input, plans: [plan('2024-01-01', old)] })).toBe(12);
  expect(weeksOf({ ...input, plans: [], logs: [] })).toBe(1);
});

test('the pace is days trained a week, over whole weeks only', () => {
  const week = (n: number) => ({ start: '', days: Array.from({ length: 7 }, (_, i) => ({ date: '', items: [], done: i < n ? 60 : 0, plan: 0 })) });
  expect(pace([week(1)])).toEqual({ now: null, was: null }); // this week is not over
  expect(pace([week(4), week(1)])).toEqual({ now: 4, was: null });
  expect(pace([3, 3, 3, 3, 4, 4, 4, 4, 0].map(week))).toEqual({ now: 4, was: 3 });
  const from = (start: string, n: number) => ({ ...week(n), start });
  expect(pace([from('2026-11-01', 1), from('2026-11-08', 4), from('2026-11-15', 0)], '2026-11-07').now).toBe(4); // begun on its Saturday, the first is no whole week
});

test('a hill is as high as its day in the middle of it, flat by the next day but one, and a finger finds its day', () => {
  const h = [0, 40, 0, 0, 20, 0, 0];
  expect(heightAt(h, 1.5)).toBeCloseTo(40);
  expect(heightAt(h, 4.5)).toBeCloseTo(20);
  expect(heightAt(h, 3)).toBeCloseTo(heightAt([0, 0, 0, 0, 20, 0, 0], 3));
  expect(heightAt(h, 6.5)).toBe(0);
  for (const x of [0.5, 3.5, 6.5]) expect(dayAt(7, 350)(xOf(7, 350)(x))).toBeCloseTo(x);
  const line = ridge(h, 350, 64);
  expect(line).toMatch(/^M0\.0 64\.0L/);
  expect(line).not.toMatch(/NaN/);
  expect(ridge([], 0, 0)).not.toMatch(/NaN/);
});
