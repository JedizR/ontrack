import { expect, test } from '@playwright/test';
import { SCENES } from '../motion/scenes';
import { cut, judge, roll } from '../motion/watch';

// Every animation, played as a person sets it off and measured frame by frame: it starts, passes through places in between
// without a leap, and comes to rest. On a production build, because the build's CSS minifier has broken motion that worked in
// development (E2E_BASE_URL, as pwa.spec.ts). Scenes are in tests/motion/scenes.ts; `pnpm film <name>` shows one.
test.skip(!process.env.E2E_BASE_URL, 'needs a production build: pnpm test:motion');

for (const s of SCENES) {
  test(`${s.name}${s.camera ? ' @camera' : ''}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => { if (!e.message.startsWith('ResizeObserver loop')) errors.push(e.message); });   // a size read again next frame, not a fault
    await s.open(page);
    await roll(page, s.moves);
    await s.act(page);
    await page.waitForTimeout(s.ms ?? 900);
    const { times, tracks, running } = await cut(page);
    // the longest anything stood still for: GAPS=1 pnpm test:motion lists them
    if (process.env.GAPS) console.log(`gap ${Math.round(Math.max(...times.slice(1).map((t, i) => t - times[i])))} ms  ${s.name}`);
    const wrong = s.moves.flatMap((m, i) => { const w = judge(m, tracks[i], times); return w ? [`${m.el} ${m.css ?? m.what} ${w}`] : []; });
    expect(wrong, 'how it moved').toEqual([]);
    expect(running, 'still going').toEqual([]);
    expect(errors).toEqual([]);
  });
}
