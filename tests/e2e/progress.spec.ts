// Progress and the weekly check-in on the dev seeder's accounts (dev/seed.ts): four weeks of logs, the check-in due on
// TODAY. `raise` is vector F of docs/SCIENCE.md; `need_data` has no weigh-in today.
import { expect, test, type Page } from '@playwright/test';
import type { Outcome } from '../../dev/seed';
import { open, openSeeded, pickerSave, showMetric, withPrefs } from './helpers';

type Win = { ontrack: { db: { live(c: string): { data: Record<string, unknown> }[] } } };
const plansOf = (page: Page) => page.evaluate(() => (window as unknown as Win).ontrack.db.live('plan').map((r) => r.data));
const card = (page: Page) => page.getByTestId('checkin-sheet');
async function seeded(page: Page, outcome: Outcome) {
  await withPrefs(page, { badges: ['photo', 3, 7, 14, 30] }); // the days kept are old news: nothing lands over the page
  await openSeeded(page, outcome);
  await page.getByTestId('tab-2').click();
}

test('the check-in shows the old and new target and why, and Use writes the plan', { tag: '@smoke' }, async ({ page }) => {
  await seeded(page, 'raise');
  await page.getByTestId('checkin-ready').click();
  await expect(page.getByTestId('checkin-was')).toHaveText('Now 2,460');
  await expect(page.getByTestId('checkin-proposal')).toHaveText('2,560');
  await expect(page.getByTestId('checkin-rest')).toHaveText('2,320 on rest days');
  await expect(page.getByTestId('checkin-sentence')).toHaveText('You are gaining slower than planned while eating to your target. Your body uses more than we estimated.');
  await page.getByTestId('checkin-numbers').click();
  await expect(page.getByTestId('checkin-intake')).toContainText('2,300 kcal');
  await expect(page.getByTestId('checkin-days')).toContainText('12 of 21');
  await expect(page.getByTestId('checkin-maintenance')).toContainText('2,220');
  await page.getByTestId('card-back').click();
  await expect(page.getByTestId('checkin-use')).toHaveText('Use 2,560 kcal');
  await page.getByTestId('checkin-use').click();
  await expect(card(page)).toBeHidden();
  expect((await plansOf(page)).find((p) => p.source === 'checkin')).toMatchObject({ effectiveFrom: '2026-11-12', tdeeSource: 'measured' });
  await expect(page.getByTestId('checkin-ready')).toHaveCount(0);
  await expect(page.getByTestId('progress-checkins')).toContainText('Raised by 100 kcal');
  await page.getByTestId('progress-checkins').click();
  await page.getByTestId('checkin-row').click();
  await expect(card(page)).toContainText('You took the new target.');
});

test('no weigh-in today: the check-in asks for one first, then changes nothing without enough of them', async ({ page }) => {
  await seeded(page, 'need_data');
  await page.getByTestId('checkin-ready').click();
  await page.getByTestId('checkin-weigh').click();
  await pickerSave(page, '60');
  await expect(card(page)).toContainText('Your target stays');
  await page.getByTestId('checkin-done').click();
  await expect(card(page)).toBeHidden();
  expect((await plansOf(page)).some((p) => p.source === 'checkin')).toBe(false);
  await expect(page.getByTestId('progress-checkins')).toContainText('Not enough weigh-ins yet');
});

test('one number and its chart for each metric, the days kept, and a past day opened in Today', async ({ page }) => {
  await seeded(page, 'raise');
  await expect(page.getByTestId('chart-dot')).toHaveCount(18);
  await expect(page.getByRole('radio', { name: '3 months' })).toHaveCount(0); // longer than the account
  await page.getByTestId('weight-chart').locator('svg').click();
  await expect(page.getByTestId('chart-read')).toContainText('Trend');
  await showMetric(page, 'Calories');
  await expect(page.getByTestId('progress-maintenance')).toContainText('2,220');
  await expect(page.getByTestId('day-chart').getByTestId('bar').first()).toBeVisible();
  await showMetric(page, 'Training');
  await expect(page.getByTestId('progress-value')).toHaveText('15');
  await expect(page.getByTestId('dot-done').first()).toBeVisible();
  await page.getByTestId('days-kept').click();
  await expect(page.getByTestId('badge')).toHaveCount(9);
  await page.getByTestId('card-close').click();
  await page.getByTestId('progress-history').click();
  await expect(page.getByTestId('history-day')).toHaveCount(28);
  await page.getByTestId('history-day').filter({ hasText: 'Tuesday, Nov 3' }).click();
  await expect(page.getByTestId('meal')).toHaveCount(3);
});

test('the goal: a new one shows its target live and saves it from tomorrow', async ({ page }) => {
  await seeded(page, 'raise');
  await page.getByTestId('progress-goal-row').click();
  await expect(page.getByTestId('goal-save')).toBeDisabled();
  await page.getByTestId('set-goal').getByRole('radio', { name: 'Maintain' }).click();
  await expect(page.getByTestId('set-target')).toContainText('From tomorrow');
  await page.getByTestId('goal-save').click();
  await expect(page.getByTestId('goal-sheet')).toBeHidden();
  expect((await plansOf(page)).find((p) => p.source === 'edit')).toMatchObject({ goal: 'maintain', effectiveFrom: '2026-11-12' });
});

test('one day in: the charts are drawn and say what is missing', async ({ page }) => {
  await open(page);
  await page.getByTestId('tab-2').click();
  await expect(page.getByTestId('chart-empty')).toHaveText('No data yet');
  await expect(page.getByTestId('progress-pace')).toContainText('1 of 8 weigh-ins');
  await expect(page.getByTestId('progress-checkins')).toContainText('two weeks after your plan starts');
  await showMetric(page, 'Calories');
  await expect(page.getByTestId('chart-empty')).toBeVisible();
  await expect(page.getByTestId('progress-add')).toBeVisible();
});
