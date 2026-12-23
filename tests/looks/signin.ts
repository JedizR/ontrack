import type { Look } from '../../scripts/look.ts';
import { openFresh } from '../e2e/helpers.ts';

const look: Look = async ({ page, shot }) => {
  await openFresh(page);
  await page.getByTestId('landing-signin').click();
  await page.waitForTimeout(900);
  await shot('email');
  await page.getByTestId('signin-email').fill('me@example.com');
  await page.getByTestId('signin-send').click();
  await page.waitForTimeout(900);
  await shot('code');
  await page.getByTestId('signin-code').fill('000 000');
  await page.waitForTimeout(700);
  await shot('wrong');
};
export default look;
