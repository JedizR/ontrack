// The day: the target follows training, any day in the strip opens the same way, and one suggestion speaks at a time.
// The seeded plan starts on TODAY, a Wednesday with a strength session: 2,460 kcal with it, 2,220 without.
import { expect, test, type Page } from '@playwright/test';
import { MEALS, TODAY, open, pickerSave, seedAccount } from './helpers';

const hero = (page: Page) => page.getByTestId('hero');
const title = (page: Page) => page.getByRole('heading', { level: 1 });
const at = async (page: Page, iso: string, records: Parameters<typeof seedAccount>[1] = {}) => {
  await page.clock.setFixedTime(new Date(`${iso}+07:00`));
  await seedAccount(page, records);
  await page.goto('/');
  await expect(page.getByTestId('dock')).toBeVisible();
};

test('a session done keeps the target, one skipped lowers it, and the maths is one tap away', { tag: '@smoke' }, async ({ page }) => {
  await open(page, '/', MEALS);
  await expect(hero(page)).toContainText('of 2,460 kcal');
  await page.getByTestId('session-done').click();
  await expect(page.getByTestId('session-done')).toHaveAttribute('aria-pressed', 'true');
  await expect(hero(page)).toContainText('of 2,460 kcal');
  await page.getByTestId('session-done').click();
  await page.getByTestId('session-more').click();
  await page.getByTestId('session-skip').click();
  await expect(hero(page)).toContainText('of 2,220 kcal');
  await page.getByTestId('hero-open').click();
  await expect(page.getByTestId('how-card')).toContainText('2,220');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('how-card')).toBeHidden();
});

test('a past day opens in place, takes a meal and an activity, and today is one tap back', async ({ page }) => {
  await open(page, '/', MEALS);
  await page.getByTestId('week').getByRole('button', { name: /Tuesday, November 10/ }).click();
  await expect(title(page)).toHaveText('Tue, Nov 10');
  await expect(page.getByTestId('hero-value')).toHaveText('2,300');
  await expect(hero(page)).toContainText('on track');
  await page.getByTestId('rest-add').click();
  await page.getByTestId('activity-run').click();
  await page.getByTestId('activity-add').click();
  await expect(hero(page)).not.toContainText('of 2,220 kcal');
  await page.getByTestId('toast-action').click(); // Undo
  await expect(hero(page)).toContainText('of 2,220 kcal');
  await page.getByTestId('week').getByRole('button', { name: /Wednesday, November 11/ }).click();
  await expect(title(page)).toHaveText('Today');
});

test('the first day asks for one photo; the guide follows the first meal and finishes with the week', async ({ page }) => {
  await open(page);
  await expect(page.getByTestId('first-meal')).toContainText('Take your first photo');
  await expect(page.getByTestId('say-guide')).toHaveCount(0);
  await page.getByTestId('first-meal').click();
  await expect(page.getByTestId('add-card')).toBeVisible();
});

test('the guide counts what is done and leaves the day after', async ({ page }) => {
  await at(page, '2026-11-12T10:00:00', { records: [MEALS[0], { collection: 'slog', id: `slog:${TODAY}:s1`, updatedAt: 1, data: { date: TODAY, sessionKey: 's1', status: 'done' } }] });
  await expect(page.getByTestId('say-guide')).toContainText('2 of 3 done');
  await page.getByTestId('weigh-open').click();
  await pickerSave(page, '60.4');
  await expect(page.getByTestId('weigh')).toContainText('60.4 kg');
  await expect(page.getByTestId('say-guide')).toContainText('first check-in');
  await page.clock.setFixedTime(new Date('2026-11-13T10:00:00+07:00'));
  await page.reload();
  await expect(page.getByTestId('meals')).toBeVisible();
  await expect(page.getByTestId('say-guide')).toHaveCount(0);
});

test('after quiet days it says welcome back, and nothing was lost', async ({ page }) => {
  await at(page, '2026-11-17T12:00:00', { records: MEALS });
  await expect(page.getByTestId('say-back')).toContainText('Your 2 days are all still here');
  await page.getByTestId('back-add').click();
  await expect(page.getByTestId('add-card')).toBeVisible();
});

test('in the evening the day can be finished, and opened again', async ({ page }) => {
  await at(page, `${TODAY}T20:30:00`, { records: MEALS });
  await page.getByTestId('day-finish').click();
  await expect(page.getByTestId('list')).toContainText('Finished for the day');
  await page.getByTestId('day-finish').click();
  await expect(page.getByTestId('list')).toContainText('Finished eating');
});
