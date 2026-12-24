// What the iPhone app's widgets show (ios/App/Widget/Day.swift reads it). Small, and enough for the days after today: a phone
// that is not opened still turns the day.
import { addDays, daysBetween, sundayOf, timeOf } from './dates';
import { dayView, planFor, titleOf, totals } from './day';
import { proteinBand, smooth } from './engine';
import { num } from './format';
import { checkinWhen } from './checkin-when';
import { sessionTitle } from './session-title';
import { kgToLb } from './units';
import * as t from '$words';
import type { Collection, DataOf } from './records';

const AHEAD = [0, 1, 2, 3, 4, 5, 6];
const PLATES = 4; // a medium widget is that wide
const POINTS = 10;

type Store = { live<C extends Collection>(c: C): { id: string; updatedAt: number; data: DataOf[C] }[]; get<C extends Collection>(c: C, id: string): DataOf[C] | undefined };
/**
 * The account on `date`, or null without a plan. Lists of seven start on `date`. `days` is each logged day of this week,
 * true when it ended on track, and `over` those that went past it; `photo` is the meal whose picture goes with it (src/data/native.ts puts it in).
 * Add fields, never change one: the widget may be a version older or newer than the numbers it finds.
 */
export function widgetDay(db: Store, date: string, ends: number) {
  const profile = db.get('profile', 'profile'), plans = db.live('plan');
  if (!profile || !plans.length) return null;
  const sessions = db.get('program', 'program')?.sessions ?? [], logs = db.live('slog').map((r) => r.data), meals = db.live('meal');
  const on = (day: string) => meals.filter((m) => m.data.date === day);
  const view = (day: string) => dayView({ plan: planFor(plans, day)!, sex: profile.sex, mode: profile.calorieMode, date: day, sessions, logs, meals: on(day).map((m) => m.data) });
  const { eaten, zone } = view(date), ahead = AHEAD.map((n) => view(addDays(date, n)));
  const weights = db.live('weight').map((r) => r.data).filter((w) => w.date <= date).sort((a, b) => a.date.localeCompare(b.date)), last = weights.at(-1);
  const week = Array.from({ length: daysBetween(sundayOf(date), date) + 1 }, (_, i) => addDays(date, -i)).filter((d) => on(d).length).map((d) => ({ date: d, ...view(d) }));
  const metric = profile.units === 'metric', shown = (kg: number) => (metric ? kg : kgToLb(kg));
  return {
    date, ends,
    kcal: Math.round(eaten.kcal), done: eaten.kcal >= zone[0] && eaten.kcal <= zone[1], gain: planFor(plans, date)!.goal === 'gain',
    macros: [eaten.protein, eaten.carbs, eaten.fat].map(Math.round), protein: eaten.protein >= proteinBand(ahead[0].macros.proteinG)[0],
    targets: ahead.map((d) => d.target),
    goals: ahead.map((d) => [d.macros.proteinG, d.macros.carbsG, d.macros.fatG].map(Math.round)),
    train: ahead.map((d) => d.sessions.filter((s) => s.status !== 'skipped').map((s) => ({ name: sessionTitle(s.session), min: s.session.minutes, done: s.status === 'done' }))),
    days: Object.fromEntries(week.map((d) => [d.date, d.counts])), over: week.filter((d) => d.eaten.kcal > d.zone[1]).map((d) => d.date),
    // a supplement with no calories is taken, not eaten: it has no plate
    meals: on(date).filter((m) => m.data.method !== 'supplement' || totals(m.data.items).kcal > 0).sort((a, b) => a.data.at.localeCompare(b.data.at)).slice(-PLATES)
      .map((m) => ({ at: timeOf(m.data.at), name: titleOf(m.data), photo: m.data.thumb && m.id })),
    weight: last && { date: last.date, text: num(shown(last.kg), 1), unit: metric ? t.after.kg : t.after.lb, trend: smooth(weights.map((w) => w.kg)).slice(-POINTS).map((kg) => Math.round(kg * 100) / 100) },
    checkin: checkinWhen(plans, profile.checkinWeekday, date, db.live('checkin').map((c) => c.data.date)).next,
  };
}
export type WidgetDay = NonNullable<ReturnType<typeof widgetDay>>;
