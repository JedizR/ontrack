import type { Look } from '../../scripts/look.ts';
import { MEALS, SUPPLEMENTS, open } from '../e2e/helpers.ts';

/** The plus: the camera, what lies over it, its two modes. Best with `camera`. */
const look: Look = async ({ page, shot }) => {
  await open(page, '/', [...MEALS, ...SUPPLEMENTS]);
  await page.waitForTimeout(500);
  await page.getByTestId('add').click();
  await page.waitForTimeout(1600);
  await shot('camera');
  await page.getByTestId('again-open').click();
  await page.waitForTimeout(130);
  await shot('again, rising');
  await page.waitForTimeout(900);
  await shot('again');
  await page.getByTestId('add-more').click();
  await page.waitForTimeout(900);
  await shot('more');
  await page.getByTestId('mode-label').click();
  await page.waitForTimeout(120);
  await shot('refocus');
  await page.waitForTimeout(700);
  await shot('label');
};
export default look;
