import type { Look } from '../../scripts/look.ts';
import { MEALS, open } from '../e2e/helpers.ts';

const look: Look = async ({ page, shot }) => {
  await open(page, '/', MEALS);
  await page.waitForTimeout(1500);
  await shot('today');
  await page.evaluate(() => scrollTo(0, 500));
  await page.waitForTimeout(400);
  await shot('scrolled');
  await page.getByTestId('meals').locator('button').first().click();
  await page.waitForTimeout(900);
  await shot('meal');
  await page.getByTestId('card-close').last().click();
  await page.waitForTimeout(500);
  await page.getByTestId('add').click();
  await page.waitForTimeout(260);
  await shot('camera opening');
  await page.waitForTimeout(900);
  await shot('camera');
  await page.getByTestId('add-write').click();
  await page.waitForTimeout(900);
  await shot('write');
  await page.getByTestId('write-field').fill('pad kra');
  await page.waitForTimeout(900);
  await shot('found');
};
export default look;
