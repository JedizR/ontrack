// Today's table and the board (src/core/friends.ts).
import { expect, test } from 'vitest';
import { board, table, weekOf } from '$core/friends';

test('a week runs Sunday to Saturday, across a month', () => {
  expect(weekOf('2026-11-01')).toEqual(['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05', '2026-11-06', '2026-11-07']);
  expect(weekOf('2026-11-07')).toEqual(weekOf('2026-11-01'));
  expect(weekOf('2026-12-02')[0]).toBe('2026-11-29');
});

test('the table: you first, then plates, then empty places by name; only today counts', () => {
  const at = (day: number, h: number) => new Date(2026, 10, day, h).toISOString();
  const [nan, rin, kai, mai] = ['Nan', 'Rin', 'Kai', 'Mai'].map((name) => ({ id: name[0], name }));
  const meals = [{ owner: 'R', takenAt: at(11, 13), id: 2 }, { owner: 'R', takenAt: at(11, 0), id: 1 }, { owner: 'K', takenAt: at(10, 23), id: 0 }];
  const seats = table(nan, [rin, mai, kai], meals, '2026-11-11');
  expect(seats.map((s) => [s.name, s.meals.map((m) => m.id)])).toEqual([['Nan', []], ['Rin', [2, 1]], ['Kai', []], ['Mai', []]]);
});

test('the board: most days first, a tie is one group in the order given, and only who shows theirs', () => {
  const people = ['me', 'a', 'b', 'c', 'hidden'].map((id) => ({ id }));
  const week = weekOf('2026-11-11');
  // last week's days, still on the server, are not this week's
  const groups = board(people, { me: [week[0], week[3]], a: week.slice(0, 4), b: [week[1], week[2]], c: ['2026-11-01', '2026-11-02'], gone: week }, week);
  expect(groups.map((g) => [g.n, g.rows.map((r) => r.id)])).toEqual([[4, ['a']], [2, ['me', 'b']], [0, ['c']]]);
  expect(groups[1].rows[0].days).toEqual([true, false, false, true, false, false, false]);
});
