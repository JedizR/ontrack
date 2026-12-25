import type { Look } from '../../scripts/look.ts';
import { MEALS, open } from '../e2e/helpers.ts';

/** The day being closed: plates onto the ring, the ring into the week. */
const look: Look = async ({ page, shot }) => {
  await open(page, '/', MEALS);
  await page.clock.setFixedTime('2026-11-11T21:30:00+07:00').catch(() => undefined);
  await page.waitForTimeout(1200);
  if (!(await page.getByTestId('day-finish').isVisible())) { await page.getByTestId('week').getByRole('button').nth(-5).click(); await page.waitForTimeout(500); }
  await page.getByTestId('day-finish').click();
  for (let i = 0; i < 9; i++) await shot(`closing ${i}`);
  await page.waitForTimeout(900);
  await shot('closed');
};
export default look;
