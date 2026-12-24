// R5 freemium: the free plan's daily AI logs, the plans sheet, the mock Checkout (the 0 THB preview), Pro's trial
// with cancel and keep, and Pro features offered from where they live.
import { expect, test, type Page } from '@playwright/test';
import { openSeeded, seedAccount, setPlan, TODAY, vision } from './helpers';

/** A photo from the library button under the camera: the row lands on Today. */
async function addPhoto(page: Page) {
  await page.getByTestId('add').click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByTestId('add-photo').click();
  await (await chooser).setFiles('tests/fixtures/meal.jpg');
}

test('a free account gets its daily AI logs, then the plans, then Pro through Checkout', async ({ page }) => {
  await page.clock.setFixedTime(new Date(`${TODAY}T10:00:00+07:00`));
  const s = await seedAccount(page, { plan: 'free' });
  await page.goto('/');
  await expect(page.getByTestId('dock')).toBeVisible();
  await vision(page, s, { fixture: 'basil-pork', used: 3 });

  // the fourth of five (27 Nov) lands; past the limit its row says so and offers Pro
  await addPhoto(page);
  await expect(page.getByTestId('meals').getByText(/kcal/).first()).toBeVisible();
  await vision(page, s, { used: 5 });
  await addPhoto(page);
  await expect(page.getByTestId('read')).toContainText('5 free');
  await page.getByTestId('read-pro').click();
  await expect(page.getByTestId('paywall-hero')).toContainText("Today's free photo reads are used");
  await expect(page.getByTestId('paywall-year')).toContainText('Save 45%');
  await page.getByTestId('paywall-month').click();
  await expect(page.getByTestId('paywall-fine')).toContainText('7 days free, then ฿149 a month.');

  // the mock's Checkout comes straight back, as a 0 THB bill does: welcome, and Pro in Settings with its trial
  await page.getByTestId('paywall-go').click();
  await expect(page.getByTestId('paywall-welcome')).toBeVisible();
  expect(new URL(page.url()).search).toBe('');
  await page.getByTestId('paywall-done').click();
  await page.getByTestId('avatar').click();
  await expect(page.getByTestId('set-plan')).toContainText('Free trial until');
  await page.getByTestId('set-plan').click();
  await page.getByTestId('set-plan-change').click();
  await expect(page.getByTestId('paywall-status')).toContainText('then Free');
  await page.getByTestId('set-plan-change').click();
  await expect(page.getByTestId('paywall-status')).toContainText('Free trial until');
});

test('on the free plan Ask Ontrack answers, says what is left this month, and offers Pro once it is used (27 Nov)', async ({ page }) => {
  const s = await openSeeded(page, 'raise');
  await setPlan(page, s!, 'free');
  await page.reload();
  await expect(page.getByTestId('dock')).toBeVisible();
  await page.getByTestId('tab-2').click();
  await page.getByTestId('ask-open').click();
  await expect(page.getByTestId('ask-sheet')).toBeVisible();
  for (let n = 9; n >= 0; n--) {
    await page.getByTestId('ask-field').fill(`How is my protein, take ${n}?`);
    await page.getByTestId('ask-send').click();
    await expect(page.getByTestId('ask-left').last()).toHaveText(n === 1 ? '1 free answer left this month' : `${n} free answers left this month`);
  }
  await page.getByTestId('ask-field').fill('And my weight?');
  await page.getByTestId('ask-send').click();
  await expect(page.getByTestId('ask-a').last()).toContainText("You have used this month's 10 free answers.");
  await page.getByTestId('ask-pro').click();
  await expect(page.getByTestId('paywall-hero')).toContainText("This month's free coach answers are used");
});

test('your profile on the free plan says what it has and offers Pro, and staying free is one tap', async ({ page }) => {
  await page.clock.setFixedTime(new Date(`${TODAY}T10:00:00+07:00`));
  await seedAccount(page, { plan: 'free' });
  await page.goto('/');
  await page.getByTestId('avatar').click();
  await expect(page.getByTestId('set-plan')).toContainText('You are on Free');
  await page.getByTestId('set-plan').click();
  await expect(page.getByTestId('paywall-hero')).toContainText('Log every meal with one photo');
  await expect(page.getByTestId('paywall')).toContainText('5 a day on Free');
  await expect(page.getByTestId('paywall')).toContainText('10 a month on Free');
  await page.getByTestId('paywall-free').click();
  await expect(page.getByTestId('paywall')).toHaveCount(0);
  await expect(page.getByTestId('set-plan')).toContainText('You are on Free');
});

test('Pro given without a period or a subscription still says that it is on, and what it adds', async ({ page }) => {
  await openSeeded(page, 'raise');
  await page.getByTestId('avatar').click();
  await page.getByTestId('set-plan').click();
  await expect(page.getByTestId('paywall-status')).toHaveText('Pro is on for your account.');
  await expect(page.getByTestId('paywall')).toContainText('Unlimited');
  await expect(page.getByTestId('set-plan-change')).toHaveCount(0); // nothing to cancel
});
