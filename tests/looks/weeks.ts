// The history of training (features/train/Weeks.svelte) as a year, a few weeks, one week and a person without a program see it.
import type { Look } from '../../scripts/look.ts';
import { seedAccount, TODAY } from '../e2e/helpers.ts';
import { trained, WALKS } from './trained.ts';

const look: Look = async ({ page, shot }) => {
  await page.addInitScript('globalThis.__name = (f) => f'); // tsx names functions this way
  const show = async (label: string, records: ReturnType<typeof trained>, read = false) => {
    await page.addInitScript(() => sessionStorage.removeItem('ot-seeded'));   // the next account signs in over the one before
    await page.clock.setFixedTime(new Date(`${TODAY}T10:00:00+07:00`));
    await seedAccount(page, { records, email: `${label.replace(/\W/g, '')}@example.com` });
    await page.goto('/');
    await page.waitForTimeout(900);
    // on its own, as wide as a card makes it
    await page.evaluate(async () => {
      const load = (at: string) => import(/* @vite-ignore */ at);
      const [{ mount }, { default: Weeks }] = await Promise.all([load('/@id/svelte'), load('/src/features/train/Weeks.svelte')]);
      const on = document.createElement('div');
      on.className = 'bg-surface fixed inset-x-3.5 top-10 z-50 rounded-xl p-5 shadow-float';
      document.body.append(on);
      mount(Weeks, { target: on });
    });
    await page.waitForTimeout(1600);
    await shot(label);
    if (read) {
      const b = (await page.getByTestId('ridge').last().boundingBox())!;
      await page.mouse.move(b.x + 80, b.y + 160); await page.mouse.down(); await page.mouse.move(b.x + 150, b.y + 170, { steps: 6 }); await page.waitForTimeout(400);
      await shot('read'); await page.mouse.up();
    }
  };
  await show('a year', trained(30), true);
  await show('five weeks', trained(5));
  await show('one week', trained(1));
  await show('walks, no program', WALKS);
};
export default look;
