// The check-in in a few words, the same on Progress and in its card.
import { dayTitle, dayTitleShort, daysBetween } from '$core/dates';
import { num } from '$core/format';
import type { Checkin } from '$core/records';
import * as t from '$words';

/** "Sunday, in 3 days", with the date once the weekday alone could mean another one */
export function waitText(next: string, today: string) {
  const n = daysBetween(today, next);
  return t.checkin.when(n < 7 ? dayTitle(next).split(',')[0] : dayTitleShort(next), num(n));
}

/** what a past check-in came to */
export function outcomeOf({ proposal: { reason, kcalChange }, decision }: Pick<Checkin, 'proposal' | 'decision'>) {
  if (decision === 'accepted') return kcalChange > 0 ? t.progress.raised(num(kcalChange)) : t.progress.lowered(num(-kcalChange));
  return reason === 'raise' || reason === 'lower' ? t.progress.keptTarget : t.progress.outcome[reason];
}
