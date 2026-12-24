import type { Look } from '../../scripts/look.ts';
import { seedAccount, withPrefs } from '../e2e/helpers.ts';

/** The plans, the welcome, Pro on trial, and Pro given without a period. LOOK_XL=1: the largest text. */
const look: Look = async ({ page, shot }) => {
  if (process.env.LOOK_XL) await withPrefs(page, { fontSize: 'xl' });
  const open = async () => { await page.getByTestId('avatar').click(); await page.getByTestId('set-plan').click(); await page.waitForTimeout(1200); };
  const s = await seedAccount(page, { plan: 'free' });
  await page.goto('/');
  await open();
  await shot('paywall');
  await page.getByTestId('paywall-month').click();
  await page.waitForTimeout(600);
  await shot('monthly');
  await page.getByTestId('paywall-go').click();
  await page.getByTestId('paywall-welcome').waitFor();
  await page.waitForTimeout(1200);
  await shot('welcome');
  await page.getByTestId('paywall-done').click();
  await page.waitForTimeout(600);
  await open();
  await shot('pro');
  await page.request.post('/__mock/plan', { headers: { 'x-mock-space': s }, data: { pro: true } });
  await page.reload();
  await open();
  await shot('pro, no period');
};
export default look;
