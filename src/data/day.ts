// A day as the records have it: what was eaten, and the target it had.
import { dayView, planFor } from '$core/day';
import { db } from './store.svelte';

export function dayOn(date: string) {
  const profile = db.get('profile', 'profile'), plan = planFor(db.live('plan'), date);
  return plan && profile ? { plan, ...dayView({ plan, sex: profile.sex, mode: profile.calorieMode, date, sessions: db.get('program', 'program')?.sessions ?? [], logs: db.live('slog').map((r) => r.data), meals: db.live('meal').filter((r) => r.data.date === date).map((r) => r.data) }) } : null;
}
