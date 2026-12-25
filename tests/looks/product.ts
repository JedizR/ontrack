import type { Look } from '../../scripts/look.ts';
import { MEALS, SUPPLEMENTS, open, vision } from '../e2e/helpers.ts';

/** A typed barcode's product and its label, one nobody has, a supplement logged and set up, the activity card. */
const look: Look = async ({ page, shot }) => {
  const s = await open(page, '/', [...MEALS, SUPPLEMENTS[0]]);
  await vision(page, s, { fixture: 'label-snack' });
  const wait = (ms = 900) => page.waitForTimeout(ms);
  const close = async () => { await page.getByTestId('card-close').last().click(); await wait(500); };
  const barcode = async (code: string) => {
    await page.getByTestId('add').click();
    await page.getByTestId('add-write').click();
    await page.getByTestId('write-field').fill(code);
    await page.getByTestId('write-code').click();
    await wait(1500);
  };
  await barcode('8850987101021');
  await shot('product');
  await close();
  await barcode('8850999220017');
  await shot('missing');
  await page.getByTestId('label-photo').click();
  await wait();
  await shot('camera');
  await page.getByTestId('capture-input').setInputFiles('tests/fixtures/meal.jpg');
  await wait(2000);
  await shot('label');
  await close();
  await page.getByTestId('add').click();
  await page.getByTestId('again-open').click();
  await page.getByTestId('supplement').click();
  await wait();
  await shot('supplement');
  await page.getByTestId('supplement-mix').getByRole('button', { name: 'Whole milk' }).click();
  await wait(600);
  await shot('milk');
  await close();
};
export default look;
