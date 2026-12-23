import { describe, expect, test } from 'vitest';
import { count, indexOf, parse, parseWhole, snap, valueAt } from '$ui/ruler';
import { feet, readFeet } from '$core/units';

describe('ticks', () => {
  test('a value and its tick go round trip', () => {
    for (const [min, step, v] of [[1916, 1, 1996], [100, 1, 168], [5, 1, 20], [30, 0.1, 82.4], [0, 5, 45]] as const)
      expect(valueAt(indexOf(v, min, step), min, step)).toBe(v);
  });
  test('tick counts include both ends', () => {
    expect(count(1916, 2026, 1)).toBe(111);
    expect(count(66, 661, 1)).toBe(596);
    expect(count(0, 9, 1)).toBe(10);
  });
  test('a value between ticks goes to the nearest', () => expect(indexOf(172.6, 100, 1)).toBe(73));
});

describe('feet and inches', () => {
  test('are written and read back as people write them', () => {
    expect(feet(69)).toBe(`5'9"`);
    expect(feet(72)).toBe(`6'0"`);
    for (const said of [`5'9"`, '5 9', '5ft 9in', '69', '5.9', `5'9`]) expect(readFeet(said)).toBe(69);
    expect(readFeet('6')).toBe(72);
    expect(readFeet('tall')).toBeNaN();
  });
});

describe('typing', () => {
  test('a comma reads as a point', () => expect(parse('82,4')).toBe(82.4));
  test('in a whole number a comma groups thousands', () => {
    expect(parseWhole('1,500')).toBe(1500);
    expect(parseWhole(' 2 460 ')).toBe(2460);
  });
  test('empty and words are not numbers', () => {
    expect(parse('')).toBeNaN();
    expect(parse('abc')).toBeNaN();
  });
  test('snap clamps and rounds to the step', () => {
    expect(snap(400, 30, 300, 0.1)).toBe(300);
    expect(snap(82.46, 30, 300, 0.1)).toBe(82.5);
    expect(snap(1850, 1916, 2026, 1)).toBe(1916);
    expect(snap(47, 10, 240, 5)).toBe(45);
  });
});
