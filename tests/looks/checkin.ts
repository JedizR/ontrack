// The check-in's story, page by page, then what it is before the day comes. OUTCOME picks the ending, XL=1 the largest text
import type { Look } from '../../scripts/look.ts';
import { openSeeded, withPrefs } from '../e2e/helpers.ts';

const look: Look = async ({ page, shot }) => {
  const wait = (ms = 1100) => page.waitForTimeout(ms);
  const tap = async (id: string) => { await page.getByTestId(id).first().click(); await wait(); };
  await withPrefs(page, { badges: ['photo', 3, 7, 14, 30], ...(process.env.XL ? { fontSize: 'xl' } : {}) });
  await openSeeded(page, (process.env.OUTCOME as 'raise') ?? 'raise');
  await tap('tab-2');
  await tap('checkin-ready');
  if (await page.getByTestId('checkin-skip').isVisible()) { await shot('weigh first'); await tap('checkin-skip'); }
  await wait(); await shot('days');
  while (await page.getByTestId('checkin-next').isVisible()) { await tap('checkin-next'); await wait(400); await shot(); }
  if (await page.getByTestId('checkin-use').isVisible()) { await tap('checkin-use'); await wait(300); await shot('the line on its way'); await wait(2000); await shot('used'); }
  await tap('checkin-done');
  await shot('after');
  await tap('checkin-strip'); await shot('before the next');
  await page.getByTestId('checkin-row').scrollIntoViewIfNeeded(); await tap('checkin-row'); await shot('a past one');
};
export default look;
