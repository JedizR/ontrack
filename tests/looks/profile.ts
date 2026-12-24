import type { Look } from '../../scripts/look.ts';
import { MEALS, open, withPrefs } from '../e2e/helpers.ts';

/** Settings and every page under it. LOOK_XL=1: the largest text. LOOK_PAGES=food,look: only these. */
const look: Look = async ({ page, shot }) => {
  if (process.env.LOOK_XL) await withPrefs(page, { fontSize: 'xl' });
  const only = process.env.LOOK_PAGES?.split(',');
  await open(page, '/', [...MEALS, { collection: 'social', id: 'social', updatedAt: 1, data: { handle: 'nan_eats', name: 'Nan' } }]);
  await page.getByTestId('avatar').click();
  await page.waitForTimeout(1500);
  const card = page.getByTestId('me-sheet');
  if (!only) {
    await shot('settings');
    await card.getByTestId('set-checkin').click();
    await page.waitForTimeout(600);
    await shot('check-in day');
    await card.getByTestId('set-checkin-day').getByRole('radio', { name: 'Sunday' }).click();
    await page.waitForTimeout(1200);
    await card.getByTestId('account-signout').scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await shot('foot');
  }
  for (const id of only ?? ['profile', 'food', 'reminders', 'look', 'photos', 'data', 'about']) {
    await card.getByTestId(`set-${id}`).click();
    await page.waitForTimeout(700);
    await shot(id);
    if (id === 'data') {
      await card.getByTestId('account-delete').click();
      await page.waitForTimeout(700);
      await shot('delete');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(500);
    }
    await page.getByTestId('card-back').click();
    await page.waitForTimeout(500);
  }
  if (only) return;
  await card.getByTestId('set-goal-open').click();
  await page.waitForTimeout(800);
  await shot('goal');
  await page.getByTestId('set-goal').getByRole('radio').first().click();
  await page.waitForTimeout(900);
  await page.getByTestId('set-target').scrollIntoViewIfNeeded();
  await shot('goal changed');
  await page.getByTestId('goal-save').click();
  await page.waitForTimeout(1500);
  await shot('saved');
};
export default look;
