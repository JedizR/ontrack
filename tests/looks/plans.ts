import type { Look } from '../../scripts/look.ts';
import { seedAccount } from '../e2e/helpers.ts';

const look: Look = async ({ page, shot }) => {
  await seedAccount(page, { plan: 'free' });
  await page.goto('/');
  await page.getByTestId('avatar').click();
  await page.getByTestId('set-plan').click();
  await page.waitForTimeout(900);
  await shot('paywall');
  await page.getByTestId('paywall-go').click();
  await page.getByTestId('paywall-welcome').waitFor();
  await page.waitForTimeout(900);
  await shot('welcome');
  await page.getByTestId('paywall-done').click();
  await page.getByTestId('avatar').click();
  await page.getByTestId('set-plan').click();
  await page.waitForTimeout(900);
  await shot('pro');
};
export default look;
