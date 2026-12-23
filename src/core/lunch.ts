// The iPhone app's one reminder: a little before this person usually has lunch, once there is a usual.
import { addDays, timeOf } from './dates';
import type { Meal } from './records';

const FROM = '10:30', TO = '15:00', DAYS = 3, BEFORE = 20; // minutes

/** 20 minutes before the middle of the last two weeks' lunches (each day's first meal between 10:30 and 15:00), or null until three days have one. */
export function lunchNudge(meals: Meal[], today: string): { hour: number; minute: number } | null {
  const first = new Map<string, string>();
  for (const m of meals) {
    const time = timeOf(m.at);
    if (m.method === 'supplement' || m.date <= addDays(today, -14) || m.date > today || time < FROM || time > TO) continue;
    if (time < (first.get(m.date) ?? '24:00')) first.set(m.date, time);
  }
  if (first.size < DAYS) return null;
  const times = [...first.values()].map((t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3))).sort((a, b) => a - b);
  const at = Math.round((times[(times.length - 1) >> 1] + times[times.length >> 1]) / 2) - BEFORE;
  return { hour: Math.floor(at / 60), minute: at % 60 };
}
