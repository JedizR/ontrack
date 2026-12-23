import type { Look } from '../../scripts/look.ts';
import { openFresh } from '../e2e/helpers.ts';

/** The landing page as it is scrolled: the held first screen in steps, then each scene. `LOOK_FILM=1` takes the first two seconds instead. */
const look: Look = async ({ page, shot }) => {
  if (process.env.LOOK_FILM) {
    await page.goto('/', { waitUntil: 'commit' });
    await page.getByTestId('landing-hero').waitFor();
    for (let i = 0; i < 8; i++) { await shot(`film ${i}`); await page.waitForTimeout(90); }
    return;
  }
  await openFresh(page);
  await page.waitForTimeout(1800);
  await shot('hero');
  const held = await page.evaluate(() => document.querySelector('.go')!.clientHeight - innerHeight);
  if (held > 400) for (const p of [0.1, 0.2, 0.32, 0.42, 0.55, 0.605, 0.7, 0.8, 1]) {
    await page.evaluate((y) => scrollTo(0, y), held * p);
    await page.waitForTimeout(p === 0.8 ? 1600 : 350);
    await shot(`held ${Math.round(p * 100)}%`);
  }
  else { await page.evaluate(() => document.querySelector('.frame')!.scrollIntoView({ block: 'center' })); await page.waitForTimeout(1400); await shot('the number'); }
  for (const id of ['thai', 'move', 'check', 'table', 'plans', 'sources', 'end']) {
    await page.evaluate((s) => document.querySelector(`[data-testid="landing-${s}"]`)!.scrollIntoView({ block: 'center' }), id);
    await page.waitForTimeout(1300);
    await shot(id);
  }
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(400);
  await shot('foot');
};
export default look;
