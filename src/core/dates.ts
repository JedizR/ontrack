// The only place that touches Date (docs/ARCHITECTURE.md). Days are the device's calendar date as YYYY-MM-DD,
// captured at write time; never derived from a UTC timestamp.
const pad = (n: number) => String(n).padStart(2, '0');
const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** A YYYY-MM-DD day at local noon, so a daylight saving change cannot move it. */
const local = (date: string) => {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
};

/** The hour a day ends: 0 is midnight, 3 keeps what is eaten at 01:30 on the evening it belongs to. The phone's setting
 *  (src/data/prefs.svelte.ts) puts it here, and every question about which day it is asks this file. */
export type DayEnd = 0 | 2 | 3 | 4;
let ends: DayEnd = 0;
export const setDayEnd = (hour: DayEnd) => void (ends = hour);
/** The day a moment belongs to: before the day ends, it is still the one before. */
const dayOf = (d: Date) => (d.getHours() < ends ? addDays(isoDate(d), -1) : isoDate(d));

export const today = () => dayOf(new Date());
/** The clock of the day in hand, "13:05", and "25:30" past midnight while the day goes on: later is always the larger text. */
export function clock() {
  const d = new Date();
  return `${pad(d.getHours() + (d.getHours() < ends ? 24 : 0))}:${pad(d.getMinutes())}`;
}
export const nowIso = () => new Date().toISOString();
export const yearOf = (date: string) => Number(date.slice(0, 4));
/** Monday 0 to Sunday 6. */
export const weekdayOf = (date: string) => (local(date).getDay() + 6) % 7;
export function addDays(date: string, n: number) {
  const d = local(date);
  d.setDate(d.getDate() + n);
  return isoDate(d);
}
/** Whole days from a to b. */
export const daysBetween = (a: string, b: string) => Math.round((local(b).getTime() - local(a).getTime()) / 86400000);
/** The Sunday that starts the week `date` is in: weeks run Sunday to Saturday. */
export const sundayOf = (date: string) => addDays(date, -((weekdayOf(date) + 1) % 7));
/** The seven days ending on `date`, oldest first. */
export const lastWeek = (date: string) => [6, 5, 4, 3, 2, 1, 0].map((n) => addDays(date, -n));

/** The day a timestamp belongs to on this phone, to say when a friend's meal was shared ("Today, 12:40"). Display only:
 * a day's records are still bucketed by the date captured at write time. */
export const localDayOf = (iso: string) => dayOf(new Date(iso));
/** "08:10": the local clock time of an ISO timestamp, 24 hour. */
export function timeOf(iso: string) {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
/** The ISO timestamp of a local day at "HH:MM"; an hour before the day ends is after its midnight. */
export function atTime(date: string, hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number);
  const d = local(date);
  d.setHours(h < ends ? h + 24 : h, m, 0, 0);
  return d.toISOString();
}

const TITLE = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
/** "Monday, Nov 9": a day as a screen title. */
export const dayTitle = (date: string) => TITLE.format(local(date));
const TITLE_SHORT = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
/** "Mon, Nov 9": a day as the big title on top of Today (three letters, the owner's call). */
export const dayTitleShort = (date: string) => TITLE_SHORT.format(local(date));
/** When something logged now on `date` happened: now, or this clock time on a past day. In the small hours nobody means that
 *  time on another day: it is put at dinner, and can be moved. */
export function stampOn(date: string) {
  if (date === today()) return nowIso();
  const now = timeOf(nowIso());
  return atTime(date, now < '05:00' ? '20:00' : now);
}
const SHORT = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
/** "Nov 9": a day on a chart axis or in a list. */
export const shortDate = (date: string) => SHORT.format(local(date));
const MONTH = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });
const MONTH_SHORT = new Intl.DateTimeFormat('en-US', { month: 'short' });
/** "Nov": a month over a column of days (Progress's training dots). */
export const monthShort = (date: string) => MONTH_SHORT.format(local(date));
/** "November 2026": a month heading. */
export const monthTitle = (date: string) => MONTH.format(local(date));
