// The ruler's maths. Ticks run from min to max by step.

/** Rounds away float noise: 0.1 + 0.2 is 0.3 here. */
const tidy = (v: number) => Math.round(v * 1e6) / 1e6;
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** How many ticks there are. */
export const count = (min: number, max: number, step: number) => Math.round((max - min) / step) + 1;
/** The tick a value sits on (values between ticks go to the nearest). */
export const indexOf = (value: number, min: number, step: number) => Math.round((value - min) / step);
/** The value at a tick. */
export const valueAt = (i: number, min: number, step: number) => tidy(min + i * step);

/** A typed number: a comma reads as a point. NaN when it is not a number. */
export function parse(text: string) {
  const t = text.trim().replace(',', '.');
  return t === '' ? NaN : Number(t);
}
/** A typed whole number: commas and spaces are thousands separators ("1,500" is 1500). */
export const parseWhole = (text: string) => parse(text.replace(/[,\s]/g, ''));
/** A typed value made legal: inside min and max, on a tick. */
export const snap = (v: number, min: number, max: number, step: number) => valueAt(indexOf(clamp(v, min, max), min, step), min, step);

/** Let go at `x` px with `v` px a ms: the tick it stops at and how long it takes, on a curve that starts at 4 times its average
 *  speed (quart out), so the line leaves the finger at the finger's speed. A quick flick goes further than its speed alone says. */
export function flick(x: number, v: number, last: number, gap: number) {
  const far = Math.sign(v) * Math.min(2400, Math.abs(v) * (180 + 60 * Math.abs(v)));
  const to = Math.round(clamp((x + far) / gap, 0, last));
  return { to, ms: v ? clamp((4 * Math.abs(to * gap - x)) / Math.abs(v), 240, 2000) : 240 };
}
