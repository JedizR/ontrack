// Training without a program: a week with nothing in it, and one with walks.
import type { Look } from '../../scripts/look.ts';
import { open, seedAccount, TODAY } from '../e2e/helpers.ts';
import { WALKS } from './trained.ts';

const look: Look = async ({ page, shot }) => {
  await open(page, '/', WALKS.slice(0, 2));
  await page.getByTestId('tab-1').click();
  await page.waitForTimeout(1500);
  await shot('nothing yet');
  await page.evaluate(() => scrollTo(0, 9999)); await page.waitForTimeout(300);
  await shot('its end');
  await page.addInitScript(() => sessionStorage.removeItem('ot-seeded'));
  await seedAccount(page, { records: WALKS, email: 'walks@example.com' });
  await page.goto('/');
  await page.waitForTimeout(1800);
  await shot(`walks, ${TODAY}`);
};
export default look;
