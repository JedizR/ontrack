// The line of a week: flat, with a smooth hill on each day trained. Pure; Ridge.svelte draws it.

/** how far a hill reaches from its day's middle, in days: it touches the next one and no further */
export const REACH = 0.68;
/** a little of the line before Sunday and after Saturday, in days, so an edge hill comes down before it ends */
export const EDGE = 0.18;
const hill = (u: number) => (Math.abs(u) < REACH ? (1 + Math.cos((Math.PI * u) / REACH)) / 2 : 0);

/** How high the line is `x` days into the week (0.5 is the middle of the first day), from each day's height. */
export const heightAt = (days: number[], x: number) => days.reduce((a, h, i) => a + h * hill(x - i - 0.5), 0);

/** The line from one place in the week to another, as a path in a box `w` wide standing on `base`. */
export function ridge(days: number[], w: number, base: number, from = -EDGE, to = days.length + EDGE) {
  const X = xOf(days.length, w), n = Math.ceil((to - from) / 0.06);
  return Array.from({ length: n + 1 }, (_, k) => {
    const x = from + ((to - from) * k) / n;
    return `${k ? 'L' : 'M'}${X(x).toFixed(1)} ${(base - heightAt(days, x)).toFixed(1)}`;
  }).join('');
}
/** Where a moment of the week is across the box, and back. */
export const xOf = (n: number, w: number) => (x: number) => ((x + EDGE) / (n + 2 * EDGE)) * w;
export const dayAt = (n: number, w: number) => (px: number) => (px / w) * (n + 2 * EDGE) - EDGE;
