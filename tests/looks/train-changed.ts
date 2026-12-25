// A program changed on a day already trained: today and the days gone keep theirs, and say what comes. A swap, the way back,
// no plan, and the first day of an account.
import type { Look } from '../../scripts/look.ts';
import { open, seedAccount } from '../e2e/helpers.ts';
import { OWNER, trained } from './trained.ts';

const look: Look = async ({ page, shot }) => {
  await open(page, '/', trained(9));
  await page.getByTestId('tab-1').click();
  await page.waitForTimeout(1200);
  const tap = async (id: string, label?: string) => { await page.getByTestId(id).first().click(); await page.waitForTimeout(900); if (label) await shot(label); };
  const list = async (label?: string) => { await tap('train-edit'); await tap('train-change', label); };
  await tap('train-session');
  await tap('session-exercise', 'an exercise');
  await tap('exercise-swap', 'swap');
  await page.keyboard.press('Escape'); await page.waitForTimeout(700);
  if (await page.getByTestId('train-session-sheet').count()) { await page.getByTestId('train-session-sheet').getByRole('button', { name: 'Close' }).click(); await page.waitForTimeout(700); }
  for (const tick of await page.getByTestId('train-session-done').all()) await tick.click();
  await list();
  await tap('template-full-body-cardio-3');
  await page.getByText('It replaces').scrollIntoViewIfNeeded(); await page.waitForTimeout(200); await shot('today is done');
  await tap('template-confirm', 'used');
  await page.evaluate(() => scrollTo(0, 230)); await page.waitForTimeout(200); await shot('today keeps its own');
  await tap('train-day-0', 'a day gone');
  await page.waitForTimeout(3500);
  await tap('train-day-4'); await tap('train-move'); await page.getByTestId('train-move-to').getByRole('radio', { name: 'Tuesday' }).click(); await page.waitForTimeout(900);
  await shot('moved to a day gone');
  await page.evaluate(() => scrollTo(0, 0));
  await list('the one before');
  await tap('template-before', 'back to it');
  await page.getByRole('button', { name: 'Back', exact: true }).last().click(); await page.waitForTimeout(900);
  await page.getByTestId('template-none').scrollIntoViewIfNeeded(); await page.waitForTimeout(200); await shot('the list, its end');
  await tap('template-none', 'no plan');
  await tap('template-confirm', 'without one');
  await page.waitForTimeout(4500);
  await page.evaluate(() => scrollTo(0, 9999)); await page.waitForTimeout(300); await shot('its end');
  await page.getByTestId('tab-0').click(); await page.waitForTimeout(1200); await shot('Today, still trained');
  // begun today, a Wednesday: Monday is no missed session
  await page.addInitScript(() => sessionStorage.removeItem('ot-seeded'));
  await seedAccount(page, { records: [{ collection: 'program', id: 'program', updatedAt: 3, data: { name: 'Upper lower 4 days', sessions: OWNER } }], email: 'new@example.com' });
  await page.goto('/');
  await page.waitForTimeout(1600);
  await page.getByTestId('tab-1').click(); await page.waitForTimeout(1200);
  await tap('train-day-0', 'its first day');
};
export default look;
