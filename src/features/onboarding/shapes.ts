// What the line does for each question. Every shape is the same number of points, so any one can become any other; the
// dot is a share of the way along. A box is where the page leaves room for it.
export type Box = { x: number; y: number; w: number; h: number };
export type Shape = { points: Float64Array; at: number; thick: number; dot: number; /** comes round to where it began: a line opens into it */ round?: boolean; /** round: how much of it is in ink, when that is not up to the dot */ ink?: number };

export const N = 281;
const THIN = 4, DOT = 8;

/** A line across the box, up by f(u) of its reach at each share u of the way. */
function across(b: Box, f: (u: number) => number, at: number, dot = DOT): Shape {
  const points = new Float64Array(N * 2), reach = Math.min(b.h * 0.36, 78), inset = dot + 2;
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1);
    points[i * 2] = b.x + inset + u * (b.w - inset * 2);
    points[i * 2 + 1] = b.y + b.h / 2 - f(u) * reach;
  }
  return { points, at, thick: THIN, dot };
}
const ease = (u: number) => u * u * (3 - 2 * u);
/** one hump, 1 in its middle and 0 from half a width away */
const hump = (z: number) => (Math.abs(z) < 0.5 ? Math.cos(Math.PI * z) ** 2 : 0);
const bell = (u: number, middle: number, width: number) => Math.exp(-(((u - middle) / width) ** 2));

export const flat = (b: Box, at = 0) => across(b, () => 0, at);
/** down to lose, up to gain, by -1 to 1 */
export const slope = (b: Box, by: number) => across(b, (u) => (ease(u) * 2 - 1) * by, 1);
/** energy at rest: one beat */
export const beat = (b: Box, at: number) => across(b, (u) => 0.16 * bell(u, 0.36, 0.035) - 0.22 * bell(u, 0.455, 0.014) + bell(u, 0.5, 0.018) - 0.4 * bell(u, 0.545, 0.016) + 0.26 * bell(u, 0.68, 0.045), at);
/** stands up from the ground, as tall as you: the dot is the head */
export function figure(b: Box, cm: number): Shape {
  const points = new Float64Array(N * 2), dot = 15, tall = Math.min(b.h - dot * 2, 210) * (cm / 210), foot = b.y + b.h - 4;
  for (let i = 0; i < N; i++) { points[i * 2] = b.x + b.w / 2; points[i * 2 + 1] = foot - (i / (N - 1)) * tall; }
  return { points, at: 1, thick: THIN, dot };
}
/** a rope with you on it */
export const rope = (b: Box, kg: number) => {
  const deep = Math.max(0.15, Math.min(1.3, (kg - 25) / 90));
  return across(b, (u) => 0.5 - (1 - Math.abs(2 * u - 1) ** 1.7) * deep, 0.5, 12);
};
/** steps through the day: more of them, and higher, the more you move. 0 to 3 */
export const walk = (b: Box, how: number, at = 1) => across(b, (u) => Math.sin(u * Math.PI * 2 * [1, 3, 4, 5][how]) * [0.05, 0.28, 0.55, 0.9][how] * Math.sin(Math.PI * Math.min(1, u * 8, (1 - u) * 8) / 2), at);
/** the week, Sunday first: a rise on each training day, square for lifting, two strides for cardio, a square then a stride for both */
export function week(b: Box, days: number[], kind?: 'lifting' | 'cardio' | 'both') {
  const on = new Set(days);
  return across(b, (u) => {
    const day = Math.min(6, Math.floor(u * 7)), z = u * 7 - day - 0.5;
    if (!on.has(day)) return 0;
    const block = (z: number, half: number) => Math.min(1, Math.max(0, (half - Math.abs(z)) * 14)), run = (z: number) => (Math.abs(z) < 0.5 ? 0.6 * Math.sin(z * Math.PI * 2) ** 2 : 0);
    if (kind === 'lifting') return block(z, 0.34);
    if (kind === 'cardio') return run(z);
    if (kind === 'both') return z < 0 ? block(z + 0.24, 0.2) : 0.6 * hump((z - 0.24) / 0.48);
    return hump(z);
  }, days.length ? 1 : 0);
}
/** years as stairs */
export const stairs = (b: Box, steps: number) => across(b, (u) => { const v = u * (steps + 1), i = Math.min(steps, Math.floor(v)), r = i && Math.min(1, (v - i) * 8); return ((i ? i - 1 + ease(r as number) : 0) / 3) * 2 - 1 + (3 - steps) / 3; }, 1);
/** the ring Today keeps: Meter.svelte's track, from its top middle, clockwise */
export function ring({ x, y, w, h }: Box, at: number): Shape {
  const S = 14, r = (h - S) / 2, a = Math.max(0, w - h) / 2, turn = Math.PI * r, len = 4 * a + 2 * turn, cx = x + w / 2, cy = y + h / 2, points = new Float64Array(N * 2);
  for (let i = 0; i < N; i++) {
    const d = (i / (N - 1)) * len;
    const [px, py] =
      d <= a ? [d, -r]
      : d <= a + turn ? [a + r * Math.sin((d - a) / r), -r * Math.cos((d - a) / r)]
      : d <= 3 * a + turn ? [a - (d - a - turn), r]
      : d <= 3 * a + 2 * turn ? [-a - r * Math.sin((d - 3 * a - turn) / r), r * Math.cos((d - 3 * a - turn) / r)]
      : [-a + (d - 3 * a - 2 * turn), -r];
    points[i * 2] = cx + px;
    points[i * 2 + 1] = cy + py;
  }
  return { points, at, thick: S, dot: S / 2 + 1.5, round: true };
}

/** The ring lying shut on a line: its two halves are the same line, one over the other, in the ring's own order. From there every
    point goes straight to its place, so a line opens into the ring as an eye does: as wide as it was all the way, and never across
    itself or the words over it. The other way round, the ring shuts into the next line. */
export function shut(line: Float64Array, ring: Float64Array) {
  const out = new Float64Array(N * 2);
  let l = Infinity, r = -Infinity;
  for (let i = 0; i < N * 2; i += 2) { l = Math.min(l, ring[i]); r = Math.max(r, ring[i]); }
  for (let i = 0; i < N * 2; i += 2) {
    const u = ((ring[i] - l) / (r - l)) * (N - 1), j = Math.min(N - 2, Math.floor(u)) * 2, f = u - j / 2;
    out[i] = line[j] + (line[j + 2] - line[j]) * f;
    out[i + 1] = line[j + 1] + (line[j + 3] - line[j + 1]) * f;
  }
  return out;
}
/** where on the shut ring the line's dot is, on the upper half: from its left end (3/4 round) over the top (0) to its right end (1/4) */
export const lid = (at: number) => (at < 0.5 ? 0.75 + at / 2 : (at - 0.5) / 2);
