import { expect, test } from 'vitest';
import { smoothPath } from '../../src/ui/TrendChart.svelte';

test('the trend path passes through its points and never overshoots them', () => {
  const points: [number, number][] = [[0, 10], [10, 10], [20, 30], [30, 20]];
  const path = smoothPath(points);
  expect(path.startsWith('M0,10C')).toBe(true);
  for (const [x, y] of points.slice(1)) expect(path).toContain(` ${x},${y}`);
  const ys = [...path.matchAll(/,(-?[\d.]+)/g)].map((m) => Number(m[1]));
  expect(Math.min(...ys)).toBeGreaterThanOrEqual(10);
  expect(Math.max(...ys)).toBeLessThanOrEqual(30);
  expect(smoothPath([[1, 2]])).toBe('M1,2');
  expect(smoothPath([])).toBe('');
});
