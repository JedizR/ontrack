import { expect, test } from 'vitest';
import { smoothPath, ticks } from '../../src/ui/TrendChart.svelte';
import { reachOf } from '../../src/ui/DayChart.svelte';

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

test('a scale is two or three round numbers inside what is drawn', () => {
  expect(ticks(59.4, 60.6)).toEqual([59.5, 60, 60.5]);
  expect(ticks(64, 78.2)).toEqual([65, 70, 75]);
  expect(ticks(0, 163)).toEqual([0, 100]);
  for (let hi = 1.3; hi < 4000; hi *= 1.7) expect(ticks(0, hi).length, String(hi)).toBeGreaterThan(1);
});

test('the target stands between two labelled lines, and the farthest day fits', () => {
  expect(reachOf([120, -80], 163)).toEqual({ step: 100, over: 163, under: 163 });
  expect(reachOf([1200, -80], 163)).toEqual({ step: 1000, over: 1200, under: 1000 });
});
