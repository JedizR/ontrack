// Onboarding's line closes into the ring Today keeps, and the ring breaks at its top and lies down as the line. It has to leave
// and arrive exactly, never cross itself, stay on the screen, and not climb over the words above it on the way.
import { expect, test } from 'vitest';
import { beat, bend, flat, N, ring, stairs, week, type Box } from '$features/onboarding/shapes';

const page: Box = { x: 20, y: 120, w: 350, h: 170 };
const rings = { plan: ring({ x: 20, y: 72, w: 350, h: 190 }, 1).points, plate: ring({ x: 65, y: 60, w: 260, h: 260 }, 1).points };
const lines = { flat: flat(page, 1).points, stairs: stairs(page, 1).points, week: week(page, [1, 3, 5], 'both').points };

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
const off = (a: Float64Array, b: Float64Array) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));

const ways = Object.entries(rings).flatMap(([r, circle]) => Object.entries(lines).flatMap(([l, line]) => [[`${r} to ${l}`, circle, line], [`${l} to ${r}`, line, circle]] as [string, Float64Array, Float64Array][]));
test.each(ways)('%s', (_, from, to) => {
  const at = bend(from, to), now = new Float64Array(N * 2), top = Math.min(...axis(from, 1), ...axis(to, 1));
  at(now, 0); expect(off(now, from)).toBeLessThan(1e-6);
  for (let k = 0.05; k < 1; k += 0.05) {
    at(now, k);
    expect(crossings(now), `at ${k.toFixed(2)}`).toBe(0);
    expect(wide(now)).toBeGreaterThan(Math.min(wide(from), wide(to)) - 1);   // it never goes in
    expect(wide(now)).toBeLessThan(Math.max(wide(from), wide(to)) + 1);
    expect(top - Math.min(...axis(now, 1)), `at ${k.toFixed(2)}`).toBeLessThan(1);
  }
  at(now, 1); expect(off(now, to)).toBeLessThan(1e-6);
});

test('it breaks at the top: the ends part, the bottom stays', () => {
  const now = new Float64Array(N * 2);
  bend(rings.plate, rings.plate.map((v, i) => (i % 2 ? 320 : 20 + (350 * (i / 2)) / (N - 1))))(now, 0.1);
  expect(now[0]).toBeLessThan(195 - 10); expect(now[N * 2 - 2]).toBeGreaterThan(195 + 10);   // the left end is the line's first point
  expect(now[N - 1]).toBeCloseTo(195, 0);
});

test('one heartbeat is as strong as the other', () => {
  const work = (lead: number) => axis(beat(page, 1, lead).points, 1).reduce((sum, y) => sum + Math.abs(y - (page.y + page.h / 2)), 0);
  expect(work(1) / work(-1)).toBeCloseTo(1, 2);
  expect(work(0) / work(1)).toBeCloseTo(1, 2);
  expect(off(beat(page, 1, 1).points, beat(page, 1, -1).points)).toBeGreaterThan(20);
});
