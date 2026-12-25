import type { Look } from '../../scripts/look.ts';
import { space, useSpace } from '../e2e/helpers.ts';

/** What the app opens on the first time (`?welcome` in a browser), to the first question. */
const look: Look = async ({ page, shot }) => {
  const rest = (ms: number) => page.waitForTimeout(ms), on = () => page.getByTestId('continue').click();
  await useSpace(page, space('welcome'));
  if (process.env.LOOK_FONT) await page.addInitScript((v) => localStorage.setItem('ot-ui', JSON.stringify({ fontSize: v })), process.env.LOOK_FONT);
  await page.goto('/?welcome');
  await page.getByTestId('welcome').waitFor();
  await rest(260);
  await shot('arriving');
  await rest(1500);
  await shot('the quietest');
  await on(); await rest(420);
  await shot('the ring opens');
  await rest(900);
  await shot('it goes round');
  await rest(1700);
  await shot('one number');
  await on(); await rest(380);
  await shot('it rolls off');
  await rest(2600);
  await shot('two days');
  await on(); await rest(300);
  await shot('into the first question');
  await rest(1200);
  await shot('goal');
  await page.getByTestId('back').click(); await rest(1500);
  await shot('and back');
};
export default look;
