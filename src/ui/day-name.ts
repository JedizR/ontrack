// A day in a sentence or on a button: Today, Yesterday, Monday, Nov 9.
import { addDays, dayTitle, daysBetween, shortDate, today } from '$core/dates';
import * as t from '$words';

export const dayName = (date: string, now = today()) =>
  date === now ? t.meal.today : date === addDays(now, -1) ? t.meal.yesterday : daysBetween(date, now) < 7 && date < now ? dayTitle(date).split(',')[0] : shortDate(date);
