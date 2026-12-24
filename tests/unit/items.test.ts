import { describe, expect, test } from 'vitest';
import { PARTS, differ, lineOf, partOf, scaled } from '$features/log/items';

test('a line scales from the original item, so changes never compound', () => {
  const rice = { name: 'White rice', grams: 158, kcal: 205, protein: 4.3, carbs: 44.5, fat: 0.4, source: 'db' as const, foodId: 'rice-white' };
  const line = lineOf(rice);
  expect(scaled(line)).toBe(rice);
  line.factor = 1.5;
  expect(scaled(line)).toEqual({ ...rice, grams: 237, kcal: 308, protein: 6.5, carbs: 66.8, fat: 0.6 });
  line.factor = 1;
  expect(scaled(line)).toEqual(rice);
  expect(scaled({ base: { name: 'Snack', kcal: 300, protein: 0, carbs: 0, fat: 0, source: 'manual' }, factor: 0.5 })).toEqual({ name: 'Snack', kcal: 150, protein: 0, carbs: 0, fat: 0, source: 'manual' });
});

test('how much of the whole meal goes on top of each food\'s own amount, and all of it is where it began', () => {
  const rice = { name: 'White rice', grams: 158, kcal: 205, protein: 4.3, carbs: 44.5, fat: 0.4, source: 'db' as const };
  const of = Object.fromEntries(PARTS) as Record<string, number>;
  expect(PARTS.map(([, k]) => scaled(lineOf(rice), k).kcal)).toEqual([68, 103, 205, 410]);
  expect(scaled({ base: rice, factor: 2 }, of.half)).toEqual({ ...rice });
  // all of a meal kept at a third is that third, and it still knows how much of the plate that was, for reading it again
  expect(partOf({}, of.all)).toEqual({});
  expect(partOf(partOf({}, of.third), of.all)).toEqual({ part: of.third });
  expect(partOf(partOf({}, of.half), of.double)).toEqual({ part: 1 });
  expect(partOf({ part: 0.1 }, of.third).part).toBeCloseTo(0.0333); // a third of a third of a third is still what it is
  expect(partOf({ part: 0.001 }, of.third)).toEqual({ part: 0.001 }); // never outside what a record holds
});

describe('differ', () => {
  test('keeps only the words that tell the names apart', () => {
    expect(differ(['Pad kra pao crispy pork with rice and fried egg', 'Pad kra pao pork with rice and fried egg', 'Pad kra pao tofu with rice and fried egg'])).toEqual(['crispy pork', 'pork', 'tofu']);
    expect(differ(['Khao man kai', 'Khao man kai tod'])).toEqual(['Khao man kai', 'tod']);
    expect(differ(['Banana', 'Apple'])).toEqual(['Banana', 'Apple']);
  });
});
