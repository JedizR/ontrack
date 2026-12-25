// The landing page's example has to be the app's own answer: the plate from the food table, the correction from the engine.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { before, corrected, lost, parts, plate, target, zone } from '$features/landing/sample';
import type { Food } from '$core/tables/foods';

const foods = JSON.parse(readFileSync('src/core/tables/foods.json', 'utf8')) as Food[];
const of = (id: string, grams: number) => (foods.find((f) => f.id === id)!.per100.kcal * grams) / 100;

test("the plate's parts are the table's, and sum to its dish", () => {
  const [pork, rice, egg, oil] = parts;
  const fried = of('oil-vegetable', 15); // the pork is fried in 15 g, the egg keeps 8 g
  expect(pork.kcal).toBe(Math.round(of('kra-pao-minced-pork', pork.grams + 15) - fried));
  expect(rice.kcal).toBe(Math.round(of('rice-white', rice.grams)));
  expect(egg.kcal).toBe(Math.round(of('egg-fried', egg.grams)));
  expect(oil.kcal).toBe(Math.round(of('oil-vegetable', oil.grams)));
  expect(Math.abs(plate - of('kra-pao-minced-pork-rice-egg', 398))).toBeLessThan(5);
  expect(readFileSync('src/features/onboarding/Welcome.svelte', 'utf8'), 'the welcome shows the same plate').toContain(`PLATE = ${plate},`);
});

test('the plate brings the day into its zone, and three weeks of results raise the target', () => {
  expect(before).toBeLessThan(zone[0]);
  expect(before + plate).toBeGreaterThanOrEqual(zone[0]);
  expect(before + plate).toBeLessThanOrEqual(target.train);
  expect(target.train - target.rest).toBeGreaterThan(0);
  expect(corrected).toBeGreaterThan(target.train);
  expect(lost).toBe('0.2');
});
