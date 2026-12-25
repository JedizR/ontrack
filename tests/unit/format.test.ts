import { describe, expect, it, test } from 'vitest';
import { num } from '$core/format';
import { oddWeight, weightGap } from '$core/units';
import { dayName } from '$ui/day-name';

describe('num', () => {
  it('groups thousands and shows decimals only when needed', () => {
    expect(num(1840)).toBe('1,840');
    expect(num(72.5)).toBe('72.5');
    expect(num(72.456)).toBe('72.46');
    expect(num(2459.6, 0)).toBe('2,460');
  });
});

test('one weigh-in against the last is said as both are shown', () => {
  expect(weightGap(59.2, 59.6, 'metric')).toEqual({ less: true, text: '0.4 kg' });
  expect(weightGap(60.1, 59.6, 'metric')).toEqual({ less: false, text: '0.5 kg' });
  expect(weightGap(59.6, 59.64, 'metric')).toBeNull();       // both read 59.6
  expect(weightGap(59.2, 59.6, 'imperial')).toEqual({ less: true, text: '0.9 lb' });
});

test('a day by the name people use for it', () => {
  const now = '2026-11-11';
  expect(['2026-11-11', '2026-11-10', '2026-11-09', '2026-11-05', '2026-11-04', '2026-11-12'].map((d) => dayName(d, now))).toEqual(['Today', 'Yesterday', 'Monday', 'Thursday', 'Nov 4', 'Nov 12']);
});

test('a weight far from the last is asked about, and more is let pass after a long while', () => {
  expect(oddWeight(62.9, 60, 1)).toBe(false);
  expect(oddWeight(63.2, 60, 1)).toBe(true);
  expect(oddWeight(90, 60, 1)).toBe(true);
  expect(oddWeight(56.5, 60, 1)).toBe(true);
  expect(oddWeight(64.5, 60, 28)).toBe(false);
});
