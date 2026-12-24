// The cards that change a program, and a week with no program at all.
import type { Look } from '../../scripts/look.ts';
import { open, seedAccount } from '../e2e/helpers.ts';
import { OWNER, trained } from './trained.ts';

const look: Look = async ({ page, shot }) => {
  await open(page, '/', trained(9));
  await page.getByTestId('tab-1').click();
  await page.waitForTimeout(1200);
  const card = async (id: string, label: string) => { await page.getByTestId(id).first().click(); await page.waitForTimeout(1000); await shot(label); };
  const close = async () => { await page.keyboard.press('Escape'); await page.waitForTimeout(700); };
  await card('train-edit', 'change');
  await card('train-change', 'programs');
  await card('template-full-body-cardio-3', 'a program');
  await close();
  await page.getByTestId('train-edit').click(); await page.waitForTimeout(600);
  await card('train-days', 'days');
  await close();
  await page.getByTestId('train-edit').click(); await page.waitForTimeout(600);
  await card('program-ai-open', 'ai');
  await card('program-ai-chip', 'ai, a week');
  await close();
  await card('train-session', 'session');
  await page.getByTestId('session-after').scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
  await shot('session, exercises');
  await page.getByTestId('session-name').scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
  await shot('session, end');
  await card('session-exercise', 'exercise');
  await card('exercise-done', 'back');
  await card('exercise-add', 'picker');
  await close();
  // four sessions with one name
  const same = OWNER.filter((s) => s.type === 'strength').map((s) => ({ ...s, name: 'Strength', exercises: undefined }));
  await page.addInitScript(() => sessionStorage.removeItem('ot-seeded'));
  await seedAccount(page, { records: [...trained(3).filter((r) => r.collection !== 'program'), { collection: 'program', id: 'program', updatedAt: 3, data: { name: '', sessions: same } } as never], email: 'same@example.com' });
  await page.goto('/');
  await page.waitForTimeout(1600);
  await page.getByTestId('train-edit').click(); await page.waitForTimeout(600);
  await card('train-days', 'one name');
};
export default look;
