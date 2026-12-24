// Progress at its two ends: a first day, then five months with photos, a goal weight and heavier weekends
import { readFileSync } from 'node:fs';
import type { Look } from '../../scripts/look.ts';
import { EMAIL, longAccount, open, seedAccount, TODAY, withPrefs } from '../e2e/helpers.ts';

const look: Look = async ({ page, shot }) => {
  const wait = (ms = 1100) => page.waitForTimeout(ms);
  const tap = async (id: string) => { await page.getByTestId(id).first().click(); await wait(); };
  await withPrefs(page, { badges: ['photo', 3, 7, 14, 30, 60, 100] });
  if (process.env.NEW) {
    await open(page);
    await tap('tab-2'); await shot('a first day');
    await page.evaluate(() => scrollTo(0, 2000)); await wait(); await shot('below');
    await tap('progress-food'); await shot('no food yet'); await tap('card-close');
    await tap('progress-training'); await shot('no training yet'); await tap('card-close');
    await tap('checkin-strip'); await shot('the check-in'); await tap('card-close');
    await tap('progress-history'); await shot('no month yet');
    return;
  }
  const records = longAccount();
  await page.clock.setFixedTime(new Date(`${TODAY}T10:00:00+07:00`));
  const s = await seedAccount(page, { account: records });
  const { token } = (await (await page.request.post('/__mock/auth/verify', { headers: { 'x-mock-space': s }, data: { email: EMAIL, code: '123456' } })).json()) as { token: string };
  for (const r of records) if ((r.data as { thumb?: true }).thumb) await page.request.put(`/__mock/thumb/${r.id}`, { headers: { 'x-mock-space': s, authorization: `Bearer ${token}` }, data: readFileSync('tests/fixtures/krapao.jpg') });
  await page.goto('/');
  await wait(1500);
  await tap('tab-2'); await wait(); await shot('five months');
  await page.evaluate(() => scrollTo(0, 420)); await wait(); await shot('below');
  await page.evaluate(() => scrollTo(0, 0)); await page.getByTestId('range').scrollIntoViewIfNeeded(); await tap('range-0'); await shot('all of it');
  await tap('progress-food'); await shot('food, by week'); await page.getByTestId('food-card').getByTestId('range-28').click(); await wait(); await shot('food, by day'); await tap('card-close');
  await tap('progress-history'); await wait(); await shot('the month'); await tap('card-close');
  await page.evaluate(() => scrollTo(0, 0)); await tap('checkin-ready'); await shot('the check-in');
};
export default look;
