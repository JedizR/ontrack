import type { Look } from '../../scripts/look.ts';
import { MEALS, SUPPLEMENTS, open, vision } from '../e2e/helpers.ts';

/** A supplement set up, the activity card, how the target is worked out. */
const look: Look = async ({ page, shot }) => {
  const s = await open(page, '/', [...MEALS, SUPPLEMENTS[0]]);
  await vision(page, s, { fixture: 'label-snack' });
  const wait = (ms = 900) => page.waitForTimeout(ms);
  const close = async () => { await page.getByTestId('card-close').last().click(); await wait(500); };
  await page.getByTestId('add').click();
  await page.getByTestId('supplement-entry').click();
  await wait();
  await shot('set up');
  await page.getByTestId('tub-scan').click();
  await wait();
  await shot('tub camera');
  await close();
  // today is a training day, so the activity card is opened from the day before
  await page.evaluate(async () => { const m = await import('/src/ui/cards.svelte.ts' as string); m.cards.activity = '2026-11-10'; });
  await wait();
  await shot('activity');
  await close();
  await page.getByTestId('hero-open').click();
  await wait();
  await shot('how');
};
export default look;
