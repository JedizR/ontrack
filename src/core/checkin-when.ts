// When the weekly check-in comes. Apart from progress.ts, because Today asks it before anything of Progress is loaded.
import { checkinDue, U } from './engine';
import { addDays, daysBetween, weekdayOf } from './dates';
import type { Plan } from './records';

type PlanRec = { updatedAt: number; data: Plan };

/**
 * When the plan in effect on `date` last had its baseline set: the newest onboarding or check-in plan by then, or an
 * `edit` plan that changed the goal, the pace or the baseline (Settings, M9a). A program change keeps all three and moves
 * only exercise energy, so it does not restart the count.
 */
function baselineFrom(plans: PlanRec[], date: string): string | undefined {
  const order = [...plans].sort((a, b) => a.data.effectiveFrom.localeCompare(b.data.effectiveFrom) || a.updatedAt - b.updatedAt)
    .map((p) => p.data).filter((p) => p.effectiveFrom <= date);
  let from: string | undefined;
  order.forEach((p, i) => {
    const prev = order[i - 1];
    if (!prev || p.source !== 'edit' || p.goal !== prev.goal || p.ratePctPerWeek !== prev.ratePctPerWeek || p.baseline !== prev.baseline) from = p.effectiveFrom;
  });
  return from;
}
/** Due on the chosen weekday once that plan has been in effect 14 days, the day itself included. */
export function checkinDueOn(plans: PlanRec[], checkinWeekday: number, date: string) {
  const from = baselineFrom(plans, date);
  return !!from && checkinDue(daysBetween(from, date) + 1, weekdayOf(date), checkinWeekday);
}

/**
 * Where the check-in stands on `today`: `due` when it can be opened now, `next` the day it comes (today when due), and
 * `from` the day the wait began, so a line can run between them. One nobody opened on its day waits until the next
 * would come, unless a new plan has restarted the count. `done` holds the dates of the check-ins already made.
 */
export function checkinWhen(plans: PlanRec[], weekday: number, today: string, done: string[]) {
  const on = (d: string) => checkinDueOn(plans, weekday, d);
  const base = baselineFrom(plans, today) ?? today;
  const last = done.filter((d) => d <= today).sort().at(-1) ?? '';
  const back = Array.from({ length: U.daysPerWeek }, (_, i) => addDays(today, -i)).filter((d) => d > last && baselineFrom(plans, d) === base);
  const due = back.some(on);
  let next = today;
  // a plan stands two weeks and the weekday follows, so it lands within weeks
  if (!due) do next = addDays(next, 1); while (!on(next) && daysBetween(today, next) < 60);
  // the wait began at the last check-in, the plan's first day, or the last day one could have been made
  let from = [last, base].sort().at(-1)!;
  for (let d = addDays(next, -U.daysPerWeek); d > from; d = addDays(d, -U.daysPerWeek)) if (d < today && on(d)) { from = d; break; }
  return { due, next, from: from < today ? from : today };
}
