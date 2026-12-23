import type { Look } from '../../scripts/look.ts';
import { openSeeded, showMetric, withPrefs } from '../e2e/helpers.ts';

const look: Look = async ({ page, shot }) => {
  const wait = () => page.waitForTimeout(900);
  const close = async () => { await page.getByTestId('card-close').last().click(); await wait(); };
  // XL=1: the largest text size. The days kept are old news, so no badge lands over the page
  await withPrefs(page, { badges: ['photo', 3, 7, 14, 30], ...(process.env.XL ? { fontSize: 'xl' } : {}) });
  await openSeeded(page, 'need_data');
  await page.getByTestId('tab-2').click();
  await wait();
  await page.getByTestId('weight-chart').locator('svg').click({ position: { x: 150, y: 60 } });
  await shot('weight');
  await page.evaluate(() => scrollTo(0, 450));
  await wait();
  await shot('below');
  await page.evaluate(() => scrollTo(0, 2000));
  await wait();
  await shot('foot');
  await page.evaluate(() => scrollTo(0, 0));
  for (const m of ['Calories', 'Protein', 'Training'] as const) { await showMetric(page, m); await wait(); await shot(m); }
  await page.getByTestId('days-kept').click(); await wait(); await shot('badges'); await close();
  await page.getByTestId('checkin-ready').click(); await page.getByTestId('checkin-weigh').waitFor(); await wait(); await shot('weigh first');
  await page.getByTestId('checkin-skip').click(); await wait(); await shot('result'); await page.getByTestId('checkin-numbers').click(); await wait(); await shot('numbers'); await close();
  await page.getByTestId('progress-goal-row').click(); await wait(); await shot('goal');
  await page.getByTestId('set-goal').getByRole('radio').first().click(); await wait(); await shot('goal changed'); await close();
  await page.getByTestId('ask-open').click(); await wait(); await page.getByTestId('ask-chip').first().click(); await page.waitForTimeout(2000); await shot('ask'); await close();
  await page.getByTestId('progress-history').click(); await wait(); await shot('history'); await close();
};
export default look;
