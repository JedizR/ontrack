// What the line does for each question. Every shape is the same number of points, so any one can become any other; the
// dot is a share of the way along. A box is where the page leaves room for it.
export type Box = { x: number; y: number; w: number; h: number };
export type Shape = { points: Float64Array; at: number; thick: number; dot: number; /** its ends meet: it is in ink from the dot to its last point, not up to the dot */ round?: boolean; /** all of it in ink, this much, on its way between a line and a ring */ ink?: number };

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
/** A heart at rest: the same two beats for everybody, one full and one soft. `lead` says which comes first, 1 or -1, and is all that
    differs, so neither line is the stronger; 0 makes them alike. */
export const beat = (b: Box, at: number, lead = 0) => across(b, (u) => [0.29, 0.71].reduce((y, middle, i) => {
  const z = (u - middle) / 0.72;
  return y + (0.72 + 0.28 * lead * (i ? -1 : 1)) * (0.16 * bell(z, -0.14, 0.035) - 0.22 * bell(z, -0.045, 0.014) + bell(z, 0, 0.018) - 0.4 * bell(z, 0.045, 0.016) + 0.26 * bell(z, 0.18, 0.045));
}, 0), at);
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
/** The ring Today keeps, Meter.svelte's track. Its points run as a line's do, left end first: from its top, down the left side and
    up the right. So it is a line whose ends meet, and `done` of it is in ink from the last point back. */
export function ring({ x, y, w, h }: Box, done: number): Shape {
  const S = 14, r = (h - S) / 2, a = Math.max(0, w - h) / 2, turn = Math.PI * r, len = 4 * a + 2 * turn, cx = x + w / 2, cy = y + h / 2, points = new Float64Array(N * 2);
  for (let i = 0; i < N; i++) {
    const d = (i / (N - 1)) * len;
    const [px, py] =
      d <= a ? [-d, -r]
      : d <= a + turn ? [-a - r * Math.sin((d - a) / r), -r * Math.cos((d - a) / r)]
      : d <= 3 * a + turn ? [-a + (d - a - turn), r]
      : d <= 3 * a + 2 * turn ? [a + r * Math.sin((d - 3 * a - turn) / r), r * Math.cos((d - 3 * a - turn) / r)]
      : [a - (d - 3 * a - 2 * turn), -r];
    points[i * 2] = cx + px;
    points[i * 2 + 1] = cy + py;
  }
  return { points, at: 1 - done, thick: S, dot: S / 2 + 1.5, round: true };
}

const MID = (N - 1) / 2;
/** A line as somebody walks it: which way each step goes and how long it is, turns counted on from the middle step. */
function steps(p: Float64Array) {
  const way = new Float64Array(N - 1), long = new Float64Array(N - 1);
  for (let i = 0; i < N - 1; i++) {
    const dx = p[i * 2 + 2] - p[i * 2], dy = p[i * 2 + 3] - p[i * 2 + 1];
    [way[i], long[i]] = [Math.atan2(dy, dx), Math.hypot(dx, dy)];
  }
  const on = (i: number, from: number) => { way[i] -= Math.round((way[i] - way[from]) / (2 * Math.PI)) * 2 * Math.PI; };
  for (let i = MID + 1; i < N - 1; i++) on(i, i - 1);
  for (let i = MID - 1; i >= 0; i--) on(i, i + 1);
  return { way, long, turn: Math.abs(way[N - 2] - way[0]) };
}
const reach = (p: Float64Array, from: 0 | 1) => { let l = Infinity, r = -Infinity; for (let i = from; i < N * 2; i += 2) { l = Math.min(l, p[i]); r = Math.max(r, p[i]); } return [l, r]; };
/** The ring breaks at its top and its ends swing out and down until it lies as the line, like wire let go; or a line's ends rise
    and meet. Every step turns from its old way to its new one, so nothing is squeezed; its sides go straight to their places, so
    it is never narrower than it was or will be; what the line draws grows as it lies down. Writes the shape at `u`, 0 to 1. */
export function bend(from: Float64Array, to: Float64Array) {
  const opens = steps(from).turn > steps(to).turn, flat = (opens ? to : from).slice();
  const drawn = Float64Array.from({ length: N }, (_, i) => flat[i * 2 + 1]), level = drawn.reduce((sum, y) => sum + y, 0) / N;
  for (let i = 0; i < N; i++) { drawn[i] -= level; flat[i * 2 + 1] = level; }
  const [p, q] = opens ? [from, flat] : [flat, to], a = steps(p), b = steps(q), [l0, r0] = reach(p, 0), [l1, r1] = reach(q, 0);
  const top = Math.min(reach(from, 1)[0], reach(to, 1)[0]);
  return (out: Float64Array, u: number) => {
    const c = Math.max(0, Math.min(1, u)), line = opens ? c * c : (1 - c) ** 2;
    for (const by of [1, -1]) {
      let x = 0, y = 0;
      for (let i = MID; ; i += by) {
        out[i * 2] = x; out[i * 2 + 1] = y;
        if (i === (by > 0 ? N - 1 : 0)) break;
        const k = by > 0 ? i : i - 1, w = a.way[k] + (b.way[k] - a.way[k]) * u, l = (a.long[k] + (b.long[k] - a.long[k]) * c) * by;
        x += Math.cos(w) * l; y += Math.sin(w) * l;
      }
    }
    const [l, r] = reach(out, 0), left = l0 + (l1 - l0) * c, size = (r0 + (r1 - r0) * c - left) / (r - l), foot = p[N] + (q[N] - p[N]) * u;
    for (let i = 0; i < N; i++) { out[i * 2] = left + (out[i * 2] - l) * size; out[i * 2 + 1] = foot + out[i * 2 + 1] * size + drawn[i] * line; }
    const over = top - reach(out, 1)[0];   // its ends would reach the words above it
    if (over > 0) for (let i = 1; i < N * 2; i += 2) out[i] += over;
  };
}
