// Train (F7, F8), on the mock backend. "Today" is Wednesday 2026-11-11; the seeded program trains Monday, Wednesday,
// Friday and Saturday, an hour of moderate strength each.
import { expect, test, type Page } from '@playwright/test';
import { open, SEED, swipeAt } from './helpers';

const train = async (page: Page, records?: typeof SEED) => { await open(page, '/', records); await page.getByTestId('tab-1').click(); };
const day = (page: Page, d: number) => page.getByTestId(`train-day-${d}`);
const sheet = (page: Page) => page.getByTestId('train-session-sheet');
const undo = (page: Page, said: string | RegExp) => page.getByTestId('toast').filter({ hasText: said }).getByTestId('toast-action').click();

test('Done counts the week, a new session and its exercises change the week, delete has Undo', { tag: '@smoke' }, async ({ page }) => {
  await train(page);
  await expect(page.getByTestId('train-week-done')).toHaveText('4 sessions a week');
  await expect(page.locator('[data-hills]')).toHaveCount(0);
  await page.getByTestId('train-session-done').click();
  await expect(page.getByTestId('train-week-done')).toHaveText('1 session done');
  await expect(page.getByTestId('train-week-kcal')).toHaveText('240 kcal burned'); // (5 - 1) MET x 60 kg x 1 h
  await expect(page.locator('[data-hills]')).toHaveCount(1); // today's hill
  await expect(day(page, 2)).toHaveAttribute('data-state', 'done');
  await page.getByTestId('train-session-done').click();
  await expect(day(page, 2)).toHaveAttribute('data-state', 'planned');

  // a hard run on Thursday, a rest day still to come
  await page.getByTestId('train-plus-3').click();
  await sheet(page).getByTestId('session-type-cardio').click();
  await sheet(page).getByRole('radio', { name: 'Hard' }).click();
  await sheet(page).getByTestId('session-minutes').getByRole('radio', { name: '45' }).click();
  await expect(sheet(page).getByTestId('session-kcal')).toHaveText('Adds 360 kcal to the day'); // (9 - 1) MET x 60 kg x 45 min
  await sheet(page).getByTestId('session-save').click();
  await expect(day(page, 3)).toHaveAttribute('data-state', 'planned');
  await expect(day(page, 3)).toContainText('Treadmill');
  await expect(page.getByTestId('train-done-3')).toHaveCount(0); // nothing to tick before the day comes
  await expect(page.getByTestId('train-grip-3')).toBeVisible();
  await expect(page.getByTestId('train-done-0')).toHaveCount(0); // nor on Monday, before the account began

  // an exercise, picked and tuned inside the same card
  await day(page, 0).click();
  await page.getByTestId('train-session').click();
  await sheet(page).getByTestId('exercise-add').click();
  await page.getByTestId('exercise-picker').getByRole('button', { name: 'Back', exact: true }).click();
  await page.getByTestId('exercise-option').filter({ hasText: 'Pull-up' }).click();
  await sheet(page).getByRole('button', { name: 'More Sets' }).click();
  await sheet(page).getByTestId('exercise-done').click();
  await expect(sheet(page).getByTestId('session-exercise')).toContainText('4 sets of 8 to 12 reps');
  // swapped for another of the same muscle: its sets and reps stay
  await sheet(page).getByTestId('session-exercise').click();
  await sheet(page).getByTestId('exercise-swap').click();
  await expect(page.getByTestId('exercise-picker').getByRole('button', { name: 'Back', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('exercise-option').filter({ hasText: 'Lat pulldown' }).click();
  await expect(sheet(page).getByTestId('session-exercise')).toHaveText('Lat pulldown 4 sets of 8 to 12 reps');
  await sheet(page).getByTestId('session-save').click();
  await expect(page.getByTestId('train-board')).toContainText('4 x 8 to 12');

  await page.getByTestId('train-balance').getByRole('button').first().click();
  await expect(page.getByTestId('muscle-back')).toContainText('4');
  const rec = page.getByTestId('rec').first();
  await rec.getByTestId('rec-why').click();
  await expect(rec.getByTestId('rec-source')).toContainText('Schoenfeld BJ');

  await page.getByTestId('train-session').click();
  await sheet(page).getByTestId('session-delete').click();
  await expect(day(page, 0)).toHaveAttribute('data-state', 'rest');
  await undo(page, 'Session deleted');
  await expect(day(page, 0)).toHaveAttribute('data-state', 'planned');
});

test('another program shows its week before it is used; a day already trained keeps its own, and the change starts tomorrow', async ({ page }) => {
  await train(page);
  const pick = async (id: string) => { await page.getByTestId('train-edit').click(); await page.getByTestId('train-change').click(); await page.getByTestId(id).click(); };
  const target = async (kcal: string) => { await page.getByTestId('tab-0').click(); await expect(page.getByTestId('hero')).toContainText(`of ${kcal} kcal`); await page.getByTestId('tab-1').click(); };
  await page.getByTestId('train-session-done').click();
  await target('2,460');
  await pick('template-full-body-cardio-3');
  await expect(page.getByTestId('template-cardio')).toHaveText('150 cardio minutes a week. 150 to 300 is the range');
  await expect(page.getByTestId('template-week').getByRole('listitem')).toHaveCount(7);
  await expect(page.getByTestId('template-week')).toContainText('Was Strength, 60 min');
  await page.getByTestId('template-confirm').click();
  await expect(page.getByTestId('toast')).toContainText('Program saved. It starts tomorrow');
  await expect(day(page, 2)).toHaveAccessibleName('Wednesday, today, Strength, Done');
  await expect(page.getByTestId('train-later')).toHaveText(['From next Wednesday: Full body B, 75 min', 'From next Wednesday: Cycling, 25 min']);
  await expect(day(page, 4)).toContainText('Full body C, Cycling');
  await target('2,460');

  // not done after all: the next change counts from today
  await page.getByTestId('train-session-done').click();
  await expect(day(page, 2)).toHaveAttribute('data-state', 'planned');
  await pick('template-before'); // back to the one before
  await page.getByTestId('template-confirm').click();
  await expect(page.getByTestId('train-week-done')).toHaveText('4 sessions a week');
  await expect(page.getByTestId('train-later')).toHaveCount(0);
  await pick('template-before'); // and the other way
  await page.getByTestId('template-confirm').click();
  await expect(page.getByTestId('train-week-done')).toHaveText('6 sessions a week');
  await page.getByTestId('train-edit').click();
  await expect(page.getByTestId('train-sessions')).toHaveText('6 sessions');
  await expect(page.getByTestId('train-minutes')).toHaveText('300 min a week');
  await expect(day(page, 2)).toHaveAttribute('data-state', 'planned');

  // Wednesday's lift and ride move to Thursday, so today rests. Three rides are three names
  await page.getByTestId('train-days').click();
  await expect(page.getByTestId('days-session').filter({ hasText: 'Wednesday cycling' })).toHaveCount(1);
  for (const i of [2, 3]) await page.getByTestId('days-session').nth(i).getByRole('radio', { name: 'Thursday' }).click();
  await page.getByTestId('days-save').click();
  await expect(day(page, 2)).toHaveAttribute('data-state', 'rest');
  await day(page, 3).click();
  await expect(page.getByTestId('train-session')).toHaveCount(2);
  await page.getByTestId('tab-0').click();
  await expect(page.getByTestId('hero')).toContainText('of 2,220 kcal');
});

test('a day moves to another with a tap, or held and carried there, and Undo brings it back', async ({ page }) => {
  await train(page, [{ ...SEED[1], updatedAt: 2, data: { ...SEED[1].data, effectiveFrom: '2026-11-01' } as never }]);
  const states = () => Promise.all([0, 1, 2, 3, 4, 5, 6].map((d) => day(page, d).getAttribute('data-state')));
  const before = ['planned', 'rest', 'planned', 'rest', 'planned', 'planned', 'rest'];
  await expect.poll(states).toEqual(before);
  await page.getByTestId('train-move').click();
  await page.getByTestId('train-move-to').getByRole('radio', { name: 'Thursday' }).click();
  await expect.poll(states).toEqual(['planned', 'rest', 'rest', 'planned', 'planned', 'planned', 'rest']);
  await undo(page, 'Strength moves to Thursday, every week');
  await expect.poll(states).toEqual(before);

  // to a day already gone: this week rests on it as it did, and it opens to say from when
  await page.getByTestId('train-move').click();
  await page.getByTestId('train-move-to').getByRole('radio', { name: 'Tuesday' }).click();
  await expect.poll(states).toEqual(['planned', 'rest', 'rest', 'rest', 'planned', 'planned', 'rest']);
  await expect(page.getByTestId('train-later')).toHaveText('From next Tuesday: Strength, 60 min');
  await undo(page, 'Strength moves to Tuesday, every week');
  await expect.poll(states).toEqual(before);
  await day(page, 2).click();

  // Friday, by its handle, to Thursday
  await day(page, 2).click(); // closed, so every row is one line
  await page.waitForTimeout(700);
  const grip = page.getByTestId('train-grip-4');
  await grip.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const b = (await grip.boundingBox())!, x = b.x + b.width / 2, y = b.y + b.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 52, { steps: 6 });
  await page.waitForTimeout(300);
  // the card under it goes out where it is put down, not back where it came from
  const cards = page.evaluate(async () => {
    const shown = (d: number) => Number(getComputedStyle(document.querySelector(`.what:has([data-testid="train-day-${d}"]) > .paper`)!).opacity), seen = { from: 0, to: 0 };
    await new Promise((ok) => addEventListener('pointerup', ok, { once: true }));
    for (let i = 0; i < 6; i++) { await new Promise(requestAnimationFrame); seen.from = Math.max(seen.from, shown(4)); seen.to = Math.max(seen.to, shown(3)); }
    return seen;
  });
  await page.mouse.up();
  const { from, to } = await cards;
  expect(from).toBe(0);
  expect(to).toBeGreaterThan(0.3);   // a slow machine sees its first frames late, when it has faded further
  await expect.poll(states).toEqual(['planned', 'rest', 'planned', 'planned', 'rest', 'planned', 'rest']);
  await undo(page, 'Strength moves to Thursday, every week');
  await expect.poll(states).toEqual(before);

  // a finger that rested on the hills first has them: moving on, it neither scrolls the page nor turns it
  const taken = await page.getByTestId('ridge').evaluate(async (el) => {
    const r = el.getBoundingClientRect(), p = { bubbles: true, cancelable: true, pointerId: 1, clientX: r.x + 60, clientY: r.y + 30 };
    const move = () => { const e = new Event('touchmove', { bubbles: true, cancelable: true }); Object.assign(e, { touches: [p], changedTouches: [p] }); el.dispatchEvent(e); return e.defaultPrevented; };
    el.setPointerCapture = () => undefined; // no finger is really there to capture
    el.dispatchEvent(new PointerEvent('pointerdown', { ...p, pointerType: 'touch' }));
    const before = move();
    await new Promise((ok) => setTimeout(ok, 300));
    const after = move();
    el.dispatchEvent(new PointerEvent('pointercancel', { ...p, pointerType: 'touch' }));
    return [before, after, move()];
  });
  expect(taken).toEqual([false, true, false]);

  // a finger drawn across a day, or across the hills, turns to the next tab: only one held on a day carries it
  for (const from of [day(page, 1), page.getByTestId('ridge')]) {
    await from.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    const at = (await from.boundingBox())!;
    await swipeAt(page, 160, { x: 90, y: at.y + at.height / 2 });
    await expect(page.getByTestId('tab-0')).toHaveAttribute('aria-current', 'page');
    await expect(page.getByTestId('tab-train')).toBeHidden(); // the page has turned
    await page.getByTestId('tab-1').click();
    await expect(page.getByTestId('tab-train')).toBeVisible();
    await page.waitForTimeout(500);
  }
});

test('with no program the week is still useful: an activity counts, and two days are one tap away', async ({ page }) => {
  await train(page);
  await page.getByTestId('train-edit').click();
  await page.getByTestId('train-change').click();
  await page.getByTestId('template-none').click();
  await page.getByTestId('template-confirm').click();
  await expect(page.getByTestId('train-week-done')).toHaveText('Your week is open');
  await expect(page.getByTestId('train-pick')).toBeVisible();
  await page.getByTestId('train-activity').click();
  await page.getByTestId('activity-add').click();
  await expect(page.getByTestId('train-week-done')).toHaveText('1 session done');
  await expect(day(page, 2)).toHaveAccessibleName('Wednesday, today, Walk, Done');
  await page.getByTestId('train-two').click();
  await page.getByTestId('template-confirm').click();
  await expect(page.getByTestId('train-program')).toHaveText('Minimal 2 days');
  await expect(page.getByTestId('train-week-done')).toHaveText('1 session done');
});
