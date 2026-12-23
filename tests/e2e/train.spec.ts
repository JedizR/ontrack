// Train (F7, F8), on the mock backend. "Today" is Wednesday 2026-11-11; the seeded program trains Monday, Wednesday,
// Friday and Saturday, an hour of moderate strength each.
import { expect, test, type Page } from '@playwright/test';
import { open } from './helpers';

const train = async (page: Page) => { await open(page); await page.getByTestId('tab-1').click(); };
const day = (page: Page, d: number) => page.getByTestId(`train-day-${d}`);
const sheet = (page: Page) => page.getByTestId('train-session-sheet');

test('Done counts the week, a new session and its exercises change the week, delete has Undo', { tag: '@smoke' }, async ({ page }) => {
  await train(page);
  await expect(page.getByTestId('train-week-done')).toHaveText('0 of 4 done');
  await page.getByTestId('train-session-done').click();
  await expect(page.getByTestId('train-week-done')).toHaveText('1 of 4 done');
  await expect(page.getByTestId('train-week-kcal')).toHaveText('240 kcal burned'); // (5 - 1) MET x 60 kg x 1 h
  await expect(day(page, 2)).toHaveAttribute('data-state', 'done');
  await page.getByTestId('train-session-done').click();
  await expect(day(page, 2)).toHaveAttribute('data-state', 'planned');

  // a hard run on Tuesday, a rest day still to come is Thursday's
  await day(page, 3).click();
  await page.getByTestId('train-rest-add').click();
  await sheet(page).getByTestId('session-type-cardio').click();
  await sheet(page).getByRole('radio', { name: 'Hard' }).click();
  await sheet(page).getByTestId('session-minutes').getByRole('radio', { name: '45' }).click();
  await expect(sheet(page).getByTestId('session-kcal')).toHaveText('Adds 360 kcal to the day'); // (9 - 1) MET x 60 kg x 45 min
  await sheet(page).getByTestId('session-save').click();
  await expect(day(page, 3)).toHaveAttribute('data-state', 'planned');
  await expect(page.getByTestId('train-session-done')).toBeDisabled(); // not yet that day

  // an exercise, picked and tuned inside the same card
  await day(page, 0).click();
  await page.getByTestId('train-session').click();
  await sheet(page).getByTestId('exercise-add').click();
  await page.getByRole('button', { name: 'Back', exact: true }).last().click();
  await page.getByTestId('exercise-option').filter({ hasText: 'Pull-up' }).click();
  await sheet(page).getByRole('button', { name: 'More Sets' }).click();
  await sheet(page).getByTestId('exercise-done').click();
  await expect(sheet(page).getByTestId('session-exercise')).toContainText('4 sets of 8 to 12 reps');
  await sheet(page).getByTestId('session-save').click();
  await expect(page.getByTestId('train-session')).toContainText('4 x 8 to 12');

  await page.getByTestId('train-balance').getByRole('button').first().click();
  await expect(page.getByTestId('muscle-back')).toContainText('4');
  const rec = page.getByTestId('rec').first();
  await rec.getByTestId('rec-why').click();
  await expect(rec.getByTestId('rec-source')).toContainText('Schoenfeld BJ');

  await page.getByTestId('train-session').click();
  await sheet(page).getByTestId('session-delete').click();
  await expect(day(page, 0)).toHaveAttribute('data-state', 'rest');
  await page.getByTestId('toast').filter({ hasText: 'Session deleted' }).getByTestId('toast-action').click();
  await expect(day(page, 0)).toHaveAttribute('data-state', 'planned');
});

test('another program and other days change the calorie target at once', async ({ page }) => {
  await train(page);
  await page.getByTestId('train-edit').click();
  await page.getByTestId('train-change').click();
  await page.getByTestId('template-full-body-cardio-3').click();
  await expect(page.getByTestId('template-cardio')).toHaveText('150 cardio minutes a week. 150 to 300 is the range');
  await page.getByTestId('template-confirm').click();
  await page.getByTestId('train-edit').click();
  await expect(page.getByTestId('train-sessions')).toHaveText('6 sessions');
  await expect(page.getByTestId('train-minutes')).toHaveText('300 min a week');
  await expect(day(page, 2)).toHaveAttribute('data-state', 'planned');

  // Wednesday's lift and ride move to Thursday, so today rests
  await page.getByTestId('train-days').click();
  for (const i of [2, 3]) await page.getByTestId('days-session').nth(i).getByRole('radio', { name: 'Thursday' }).click();
  await page.getByTestId('days-save').click();
  await expect(day(page, 2)).toHaveAttribute('data-state', 'rest');
  await day(page, 3).click();
  await expect(page.getByTestId('train-session')).toHaveCount(2);
  await page.getByTestId('tab-0').click();
  await expect(page.getByTestId('hero')).toContainText('of 2,220 kcal');
});

test('with no program there are two ways to start', async ({ page }) => {
  await open(page);
  await page.evaluate(() => (window as unknown as { ontrack: { actions: { saveProgram(p: object): void } } }).ontrack.actions.saveProgram({ name: '', sessions: [] }));
  await page.getByTestId('tab-1').click();
  await expect(page.getByTestId('train-pick')).toBeVisible();
  await page.getByTestId('train-build').click();
  await sheet(page).getByTestId('session-save').click();
  await expect(page.getByTestId('train-week-done')).toHaveText('0 of 1 done');
});
