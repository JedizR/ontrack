import type { Look } from '../../scripts/look.ts';
import { MEALS, open } from '../e2e/helpers.ts';

/** How things float: a card dealt and thrown away, a card on a card, a place. */
const look: Look = async ({ page, shot }) => {
  await open(page, '/', MEALS);
  await page.waitForTimeout(900);
  const strip = async (name: string, n: number) => { for (let i = 0; i < n; i++) await shot(`${name} ${i}`); };
  await page.getByTestId('weigh-open').click();
  await strip('dealt', 5);
  await page.waitForTimeout(500);
  await shot('a card');
  await page.getByTestId('card-close').click();
  await strip('leaves', 3);
  await page.waitForTimeout(600);
  await page.getByTestId('hero-open').click();
  await page.waitForTimeout(900);
  await shot('how');
  await page.getByTestId('card-close').click();
  await page.waitForTimeout(600);
  await page.getByTestId('avatar').click();
  await page.waitForTimeout(900);
  await shot('a place');
};
export default look;
