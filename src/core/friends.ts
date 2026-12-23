// What friends see of each other's day: who is at today's table, and which days of this week each one logged. Pure.
import { addDays, localDayOf, weekdayOf } from './dates';

/** The seven days of a date's week, Sunday first. */
export const weekOf = (date: string) => [0, 1, 2, 3, 4, 5, 6].map((n) => addDays(date, n - ((weekdayOf(date) + 1) % 7)));

/** Today's table: you first, then who has a plate, then the empty places, by name. `meals` come newest first. */
export function table<P extends { id: string; name: string }, M extends { owner: string; takenAt: string }>(you: P, friends: P[], meals: M[], today: string) {
  const plates = meals.filter((m) => localDayOf(m.takenAt) === today);
  const seat = (p: P) => ({ ...p, meals: plates.filter((m) => m.owner === p.id) });
  return [seat(you), ...friends.map(seat).sort((a, b) => Number(!a.meals.length) - Number(!b.meals.length) || a.name.localeCompare(b.name))];
}

/** The board: people who show their days, most days first. The same number is one group, in the order given: a tie is a tie. */
export function board<P extends { id: string }>(people: P[], weeks: Record<string, string[]>, week: string[]) {
  const rows = people.filter((p) => weeks[p.id]).map((p) => ({ ...p, days: week.map((d) => weeks[p.id].includes(d)) }));
  const count = (r: (typeof rows)[number]) => r.days.filter(Boolean).length;
  return [...new Set(rows.map(count))].sort((a, b) => b - a).map((n) => ({ n, rows: rows.filter((r) => count(r) === n) }));
}
