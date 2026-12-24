// Onboarding's line opens into the ring Today keeps. It has to leave and arrive exactly, stay as wide as it is, and never cross
// itself, or climb over the words above it, on the way.
import { expect, test } from 'vitest';
import { flat, lid, N, ring, shut, stairs, week, type Box } from '$features/onboarding/shapes';

const page: Box = { x: 20, y: 120, w: 350, h: 170 }, plan: Box = { x: 20, y: 72, w: 350, h: 190 };
const lines = { flat: flat(page, 1), stairs: stairs(page, 1), week: week(page, [1, 3, 5], 'both') };
const to = ring(plan, 1).points;

const side = (p: Float64Array, a: number, b: number, c: number) => (p[b * 2] - p[a * 2]) * (p[c * 2 + 1] - p[a * 2 + 1]) - (p[b * 2 + 1] - p[a * 2 + 1]) * (p[c * 2] - p[a * 2]);
/** how many pieces cross another that is not their neighbour */
function crossings(p: Float64Array) {
  let n = 0;
  for (let i = 0; i < N - 1; i++) for (let j = i + 3; j < N - 1; j++)
    if (side(p, i, i + 1, j) * side(p, i, i + 1, j + 1) < 0 && side(p, j, j + 1, i) * side(p, j, j + 1, i + 1) < 0) n++;
  return n;
}
const axis = (p: Float64Array, from: 0 | 1) => p.filter((_, i) => i % 2 === from);
const wide = (p: Float64Array) => Math.max(...axis(p, 0)) - Math.min(...axis(p, 0));

test.each(Object.entries(lines))('%s opens into the ring, as wide as it is all the way', (_, line) => {
  const closed = shut(line.points, to);
  // shut, it is the line: every point of the ring lies on it
  for (let i = 0; i < N; i++) {
    const x = closed[i * 2], j = Math.min(N - 2, Math.max(0, axis(line.points, 0).filter((v) => v <= x).length - 1)), [ax, ay, bx, by] = line.points.slice(j * 2, j * 2 + 4);
    expect(closed[i * 2 + 1]).toBeCloseTo(ay + ((by - ay) * (x - ax)) / (bx - ax), 3);
  }
  const top = Math.min(...axis(line.points, 1), ...axis(to, 1));
  for (let k = 0.05; k <= 1; k += 0.05) {
    const now = closed.map((v, i) => v + (to[i] - v) * k);
    expect(crossings(now), `at ${k.toFixed(2)}`).toBe(0);
    expect(wide(now)).toBeGreaterThan(0.92 * wide(to));
    expect(Math.min(...axis(now, 1))).toBeGreaterThanOrEqual(top - 1e-9);
  }
});

test('the dot stays on its spot when the line becomes a shut ring', () => {
  const line = lines.week.points, closed = shut(line, to);
  for (const at of [0, 0.5, 1]) {
    const i = Math.round(lid(at) * (N - 1)) * 2, j = Math.round(at * (N - 1)) * 2;
    expect(Math.hypot(closed[i] - line[j], closed[i + 1] - line[j + 1])).toBeLessThan(1.5);
  }
});
