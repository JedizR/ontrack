import type { Look } from '../../scripts/look.ts';
import { openSeeded, withPrefs } from '../e2e/helpers.ts';

const look: Look = async ({ page, shot }) => {
  const wait = (ms = 900) => page.waitForTimeout(ms);
  const tap = async (id: string) => { await page.getByTestId(id).first().click(); await wait(); };
  const close = () => tap('card-close');
  const over = async (chart: string, x: number) => { const b = (await page.getByTestId(chart).locator('svg').boundingBox())!; await page.mouse.move(b.x + x, b.y + 60); await wait(300); };
  // XL=1: the largest text size. OUTCOME=raise, lower, on_track, adherence, need_data. The days kept are old news, so no badge lands
  await withPrefs(page, { badges: ['photo', 3, 7, 14, 30], ...(process.env.XL ? { fontSize: 'xl' } : {}) });
  await openSeeded(page, (process.env.OUTCOME as 'raise') ?? 'raise');
  await tap('tab-2');
  await wait(700);
  await shot('due');
  for (const y of [420, 2000]) { await page.evaluate((y) => scrollTo(0, y), y); await wait(); await shot(`down ${y}`); }
  await page.evaluate(() => scrollTo(0, 0));
  await over('weight-chart', 120); await shot('a finger on the weight');
  await tap('progress-food'); await shot('food'); await over('day-chart', 100); await shot('a finger on the food');
  await page.getByRole('radio', { name: 'Protein' }).click(); await wait(); await shot('protein'); await close();
  await tap('progress-training'); await shot('training'); await close();
  await tap('progress-history'); await shot('month'); await page.getByTestId('month-earlier').click(); await wait(); await shot('the month before'); await close();
  await tap('days-kept'); await page.getByTestId('badge').nth(2).locator('button').click(); await wait(); await shot('badges'); await close();
  await tap('ask-open'); await wait(1200); await shot('ask'); await close();
  await tap('progress-how'); await shot('how'); await close();
  await tap('progress-goal-row'); await shot('goal'); await page.getByTestId('set-pace').getByRole('radio').first().click(); await wait(); await shot('another pace'); await tap('goal-save'); await wait(); await shot('and Progress');
};
export default look;
