import type { Look } from '../../scripts/look.ts';
import { MEALS, open } from '../e2e/helpers.ts';

/** The ring past its target: a little over and still on track, well over, twice over. */
const look: Look = async ({ page, shot }) => {
  for (const [name, kcal] of [['on track', 700], ['over', 1200], ['far over', 2900]] as const) {
    await open(page, '/', MEALS);
    await page.waitForTimeout(500);
    await page.getByTestId('add').click();
    await page.getByTestId('add-write').click();
    await page.getByTestId('write-field').fill(String(kcal));
    await page.getByTestId('quick-add').click();
    await page.waitForTimeout(700);
    await shot(`${name}, on the way`);
    await page.waitForTimeout(2400);
    await shot(name);
  }
};
export default look;
