import type { Look } from '../../scripts/look.ts';
import { open } from '../e2e/helpers.ts';

const PROGRAM = [{ collection: 'program', id: 'program', updatedAt: 2, data: { name: 'Upper lower 4 days', sessions: [0, 2, 4, 5].map((weekday, i) => ({ key: `s${i}`, weekday, name: i % 2 ? 'Lower A' : 'Upper A', type: 'strength', minutes: 60, intensity: 'moderate', exercises: [{ exerciseId: 'bench-press', sets: 4, repsMin: 6, repsMax: 8 }, { exerciseId: 'db-fly', sets: 3, repsMin: 10, repsMax: 12 }] })) } }];

const look: Look = async ({ page, shot }) => {
  await open(page, '/', PROGRAM);
  await page.getByTestId('tab-1').click();
  await page.waitForTimeout(1500);
  await shot('train');
  await page.getByTestId('train-session-done').click();
  await page.waitForTimeout(900);
  await shot('done');
  await page.getByTestId('train-balance').locator('button').first().click();
  await page.waitForTimeout(600);
  await page.getByTestId('train-muscles').scrollIntoViewIfNeeded();
  await shot('muscles');
  await page.evaluate(() => scrollTo(0, 9999));
  await page.waitForTimeout(500);
  await shot('bottom');
  const card = async (id: string, label: string) => {
    await page.getByTestId(id).click();
    await page.waitForTimeout(900);
    await shot(label);
  };
  const close = async () => { await page.getByTestId('card-close').last().click(); await page.waitForTimeout(600); };
  await page.evaluate(() => scrollTo(0, 0));
  await card('train-edit', 'change the week');
  await card('train-change', 'programs');
  await card('template-full-body-cardio-3', 'program');
  await close();
  await page.getByTestId('train-edit').click(); await page.waitForTimeout(600);
  await card('train-days', 'days');
  await close();
  await page.getByTestId('train-edit').click(); await page.waitForTimeout(600);
  await card('program-ai-open', 'ai');
  await close();
  await card('train-session', 'session');
  await page.getByTestId('session-exercise').first().click();
  await page.waitForTimeout(600);
  await shot('exercise');
  await page.getByTestId('exercise-done').click();
  await card('exercise-add', 'picker');
  await close();
  await page.getByTestId('train-day-1').click();
  await page.waitForTimeout(400);
  await shot('rest day');
};
export default look;
