// Onboarding's line closes into the ring by bending. It has to leave and arrive exactly, and never cross itself on the way.
import { expect, test } from 'vitest';
import { bend, flat, N, ring, stairs, week, type Box } from '$features/onboarding/shapes';

const page: Box = { x: 20, y: 120, w: 350, h: 170 }, plan: Box = { x: 20, y: 150, w: 350, h: 190 };
const lines = { flat: flat(page, 1), stairs: stairs(page, 1), week: week(page, [1, 3, 5], 'both') };

const side = (p: Float64Array, a: number, b: number, c: number) => (p[b * 2] - p[a * 2]) * (p[c * 2 + 1] - p[a * 2 + 1]) - (p[b * 2 + 1] - p[a * 2 + 1]) * (p[c * 2] - p[a * 2]);
/** how many pieces cross another that is not their neighbour */
function crossings(p: Float64Array) {
  let n = 0;
  for (let i = 0; i < N - 1; i++) for (let j = i + 3; j < N - 1; j++)
    if (side(p, i, i + 1, j) * side(p, i, i + 1, j + 1) < 0 && side(p, j, j + 1, i) * side(p, j, j + 1, i + 1) < 0) n++;
  return n;
}

test.each(Object.entries(lines))('%s bends into the ring and back out of it', (_, line) => {
  const to = ring(plan, 1), out = new Float64Array(N * 2);
  for (const [a, b] of [[line.points, to.points], [to.points, line.points]]) {
    const at = bend(a, b);
    for (const [k, want] of [[0, a], [1, b]] as const) { at(out, k); expect(Math.max(...out.map((v, i) => Math.abs(v - want[i])))).toBeLessThan(0.01); }
    for (let k = 0.05; k < 1; k += 0.05) { at(out, k); expect(crossings(out), `at ${k.toFixed(2)}`).toBe(0); }
  }
});
