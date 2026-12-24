// Progress and the weekly check-in on the dev seeder's accounts (dev/seed.ts): four weeks of logs, the check-in due on
// TODAY. `raise` is vector F of docs/SCIENCE.md; `need_data` has no weigh-in today.
import { expect, test, type Page } from '@playwright/test';
import type { Outcome } from '../../dev/seed';
import { longAccount, open, openSeeded, pickerSave, withPrefs } from './helpers';

type Win = { ontrack: { db: { live(c: string): { data: Record<string, unknown> }[] } } };
const plansOf = (page: Page) => page.evaluate(() => (window as unknown as Win).ontrack.db.live('plan').map((r) => r.data));
const card = (page: Page) => page.getByTestId('checkin-sheet');
async function seeded(page: Page, outcome: Outcome) {
  await withPrefs(page, { badges: ['photo', 3, 7, 14, 30] }); // the days kept are old news: nothing lands over the page
  await openSeeded(page, outcome);
  await page.getByTestId('tab-2').click();
}

test('the check-in tells its story a page at a time, and Use writes the plan', { tag: '@smoke' }, async ({ page }) => {
  await seeded(page, 'raise');
  await page.getByTestId('checkin-ready').click();
  await expect(card(page)).toContainText('12 of 21');
  await expect(page.getByTestId('checkin-ate')).toHaveText('You ate 2,300 kcal a day on them.');
  await page.getByTestId('checkin-next').click();
  await expect(page.getByTestId('checkin-rate')).toHaveText('+0.1 kg');
  await page.getByTestId('checkin-next').click();
  // eaten, less what the weight took, is what was burned
  await expect(page.getByTestId('checkin-intake')).toContainText('2,300 kcal');
  await expect(page.getByTestId('checkin-stored')).toContainText('-80 kcal');
  await expect(page.getByTestId('checkin-maintenance')).toContainText('2,220');
  await page.getByTestId('card-back').click();
  await expect(page.getByTestId('checkin-rate')).toBeVisible();
  await page.getByTestId('checkin-end').click();
  await expect(page.getByTestId('checkin-proposal')).toHaveText(/^2,460\s*to\s*2,560\s*$/);
  await expect(page.getByTestId('checkin-rest')).toHaveText('2,220 to 2,320 on rest days');
  await expect(page.getByTestId('checkin-sentence')).toContainText('You are gaining slower than planned, so you need a little more.');
  await expect(page.getByTestId('checkin-use')).toHaveText('Use 2,560 kcal');
  await page.getByTestId('checkin-use').click();
  await expect(page.getByTestId('checkin-proposal')).toHaveText('2,560 kcal on training days');
  // what is true tomorrow, a rest day; then the line, drawn on to four weeks from now
  await expect(page.getByTestId('checkin-from')).toHaveText('Starts tomorrow with 2,320 kcal');
  await expect(page.getByTestId('ahead')).toHaveText('Around 61.2 kg by Dec 9');
  await expect(page.getByTestId('checkin-after')).toHaveText('Your next check-in is Wed, Nov 25, after two weeks of the new target.');
  await page.getByTestId('checkin-done').click();
  await expect(card(page)).toBeHidden();
  expect((await plansOf(page)).filter((p) => p.source === 'checkin')).toMatchObject([{ effectiveFrom: '2026-11-12', tdeeSource: 'measured' }]);
  // the wait starts again, and the one just made is there to read
  await expect(page.getByTestId('checkin-ready')).toHaveCount(0);
  await expect(page.getByTestId('checkin-strip')).toContainText('Wed, Nov 25, in 14 days');
  await page.getByTestId('checkin-strip').click();
  await expect(page.getByTestId('checkin-row')).toContainText('Raised by 100 kcal');
  await page.getByTestId('checkin-row').click();
  await expect(card(page)).toContainText('You took the new target');
});

test('in a hurry: two taps from the open check-in to the new target, or to the old one kept', async ({ page }) => {
  await seeded(page, 'lower');
  await page.getByTestId('checkin-ready').click();
  await page.getByTestId('checkin-end').click();
  await page.getByTestId('checkin-keep').click();
  await expect(card(page)).toBeHidden();
  expect((await plansOf(page)).some((p) => p.source === 'checkin')).toBe(false);
  await page.getByTestId('checkin-strip').click();
  await expect(page.getByTestId('checkin-row')).toContainText('Kept your target');
});

test('no weigh-in today: the check-in asks for one first, then changes nothing without enough of them', async ({ page }) => {
  await seeded(page, 'need_data');
  await page.getByTestId('checkin-ready').click();
  await page.getByTestId('checkin-weigh').click();
  await pickerSave(page, '60');
  await page.getByTestId('checkin-end').click();
  await expect(card(page)).toContainText('Your target stays');
  await page.getByTestId('checkin-done').click();
  await expect(card(page)).toBeHidden();
  expect((await plansOf(page)).some((p) => p.source === 'checkin')).toBe(false);
  await page.getByTestId('checkin-strip').click();
  await expect(page.getByTestId('checkin-row')).toContainText('Not enough weigh-ins yet');
});

test('weight, food and training each say one thing, read by a finger, and a past day opens in Today', async ({ page }) => {
  await seeded(page, 'raise');
  await expect(page.getByTestId('chart-dot')).toHaveCount(18);
  await expect(page.getByTestId('chart-scale')).toHaveText(['59.5', '60', '60.5']);
  await expect(page.getByTestId('range')).toHaveCount(0); // four weeks in: no other length would change it
  const chart = page.getByTestId('weight-chart').locator('svg');
  await chart.hover();
  await expect(page.getByTestId('progress-line')).toContainText('Trend');
  await expect(page.getByTestId('progress-label')).toContainText('weighed in');
  await expect(page.getByTestId('progress-food')).toContainText('This week, 35 over target'); // its two full days
  await page.getByTestId('progress-food').click();
  await expect(page.getByTestId('food-label')).toHaveText('Eaten a day, since you started');
  await expect(page.getByTestId('food-line')).toHaveText("On average 20 under each day's target");
  await expect(page.getByTestId('food-dots')).toHaveText(/8 on track\s*8 over\s*1 under\s*6 part days/);
  await expect(page.getByTestId('food-burn')).toContainText('2,220');
  await expect(page.getByTestId('food-balance')).toContainText('+80');
  await expect(page.getByTestId('mark')).toHaveCount(17);
  await page.getByTestId('card-close').click();
  await page.getByTestId('progress-training').click();
  await expect(page.getByTestId('training-strength')).toContainText('4');
  await page.getByTestId('card-close').click();
  await page.getByTestId('days-kept').click();
  await expect(page.getByTestId('badge')).toHaveCount(9);
  await page.getByTestId('card-close').click();
  await page.getByTestId('progress-history').click();
  await expect(page.getByTestId('history-sheet')).toContainText('November 2026');
  await expect(page.getByTestId('month-sum')).toContainText('9 days logged');
  await page.getByTestId('month-earlier').click();
  await expect(page.getByTestId('month-sum')).toContainText('14 days logged');
  await page.getByTestId('month-later').click();
  await expect(page.getByTestId('history-sheet')).toContainText('November 2026');
  await page.getByRole('button', { name: /^Tuesday, Nov 3/ }).click();
  await expect(page.getByTestId('meal')).toHaveCount(3);
});

test('five months in: the goal line, the day it will be reached, the months before and what the weekends do', async ({ page }) => {
  await withPrefs(page, { badges: ['photo', 3, 7, 14, 30, 60, 100] });
  await open(page, '/', longAccount());
  await page.getByTestId('tab-2').click();
  await expect(page.getByTestId('progress-goal-by')).toHaveText('Jan to Feb at this pace');
  await expect(page.getByTestId('progress-finding')).toHaveText('You eat about 500 kcal more at weekends');
  await expect(page.getByTestId('progress-history').getByTestId('plate-over')).toHaveCount(1); // Sunday went past its target
  await expect(page.getByTestId('chart-goal')).toHaveCount(0); // too far to share a scale with one month
  await page.getByTestId('range-0').click();
  await expect(page.getByTestId('chart-goal')).toHaveCount(1); // a flat line has no height to be visible by
  // the length picked holds in the food card too, now a week a dot
  await page.getByTestId('progress-food').click();
  await expect(page.getByTestId('food-card').getByTestId('range-0')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('mark')).toHaveCount(22);
});

test('a new pace is the plan at once, and a goal weight is kept as it is picked', async ({ page }) => {
  await seeded(page, 'raise');
  await page.getByTestId('progress-goal-row').click();
  await page.getByTestId('set-goal-weight').click();
  await pickerSave(page, '64');
  await expect(page.getByTestId('toast')).toContainText('Goal weight saved');
  await page.getByTestId('set-goal-weight').click();
  await page.getByTestId('picker-clear').click();
  await expect(page.getByTestId('toast').last()).toContainText('Goal weight taken off');
  await page.getByTestId('toast-action').last().click(); // Undo
  await expect(page.getByTestId('set-goal-weight')).toContainText('64 kg');
  await page.getByTestId('card-close').click();
  await expect(page.getByTestId('progress-goal-row')).toContainText('64 kg');
  await page.getByTestId('progress-goal-row').click();
  await page.getByTestId('set-pace').getByRole('radio', { name: 'Lean' }).click();
  await expect(page.getByTestId('set-target')).toContainText('From tomorrow. Next check-in Wed, Nov 25');
  await page.getByTestId('goal-save').click();
  await expect(page.getByTestId('progress-line')).toHaveText('Up 0.1 kg a week. The plan is up 0.2 kg');
  expect((await plansOf(page)).map((p) => p.goalWeightKg)).toEqual([64, 64]);
});

test('back after a break: a week without a full day has no number', async ({ page }) => {
  await withPrefs(page, { badges: ['photo', 3, 7, 14, 30, 60, 100] });
  await open(page, '/', longAccount().filter((r) => r.collection !== 'meal' || (r.data as { date: string }).date < '2026-11-01'));
  await page.getByTestId('tab-2').click();
  await expect(page.getByTestId('progress-food')).toHaveText(/^\s*Food\s*No full day yet this week\s*$/);
  await page.getByTestId('progress-food').click();
  await expect(page.getByTestId('food-label')).toHaveText('Eaten a day, over 1 month');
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

test('one day in: one weigh-in is a dot, and every card says what is missing', async ({ page }) => {
  await open(page);
  await page.getByTestId('tab-2').click();
  await expect(page.getByTestId('chart-now')).toBeVisible();
  await expect(page.getByTestId('progress-line')).toHaveText('Two weigh-ins draw your trend');
  await expect(page.getByTestId('checkin-missing')).toHaveText('7 more weigh-ins');
  await page.getByTestId('checkin-strip').click();
  await expect(page.getByTestId('checkin-need')).toContainText('1 of 8');
  await expect(page.getByTestId('checkin-rule')).toHaveText('The first comes two weeks after a new target, then one every week. It needs 8 weigh-ins over 14 days.');
  await page.getByTestId('card-close').click();
  await page.getByTestId('progress-food').click();
  await expect(page.getByTestId('chart-empty')).toBeVisible();
  await page.getByTestId('food-add').click();
  await expect(page.getByTestId('add-card')).toBeVisible();
});
