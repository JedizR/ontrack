import type { Look } from '../../scripts/look.ts';
import { open } from '../e2e/helpers.ts';

/** The first day: no meal yet. Then a past day. */
const look: Look = async ({ page, shot }) => {
  await open(page);
  await page.waitForTimeout(1200);
  await shot('first day');
  await page.evaluate(() => scrollTo(0, 900));
  await page.waitForTimeout(300);
  await shot('below');
  await page.evaluate(() => scrollTo(0, 0));
  await page.getByTestId("hero-open").click();
  await page.waitForTimeout(900);
  await shot('how');
};
export default look;
