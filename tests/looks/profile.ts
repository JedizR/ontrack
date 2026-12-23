import type { Look } from '../../scripts/look.ts';
import { MEALS, open, withPrefs } from '../e2e/helpers.ts';

const look: Look = async ({ page, shot }) => {
  if (process.env.LOOK_XL) await withPrefs(page, { fontSize: 'xl' });
  await open(page, '/', MEALS);
  await page.getByTestId('avatar').click();
  await page.waitForTimeout(1200);
  await shot('me');
  const card = page.getByTestId('me-sheet');
  await card.getByTestId('set-remind-checkin').scrollIntoViewIfNeeded();
  await shot('reminders');
  await card.getByTestId('set-text-size').scrollIntoViewIfNeeded();
  await shot('look');
  await card.getByTestId('account-delete').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await shot('foot');
  for (const id of ['set-checkin', 'set-goal-open', 'account-delete']) {
    await card.getByTestId(id).click();
    await page.waitForTimeout(700);
    await shot(id);
    await card.getByTestId('card-back').click();
    await page.waitForTimeout(500);
  }
};
export default look;
