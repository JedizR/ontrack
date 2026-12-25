// Logging a meal, every way there is: one photo, words, a number, a food, again. The mock provider answers with a fixture
// through the real /api/analyze handler. Basil pork is 712 kcal and hides oil, so a teaspoon (40) is added.
import { expect, test, type Page } from '@playwright/test';
import { dealPile, MEALS, TODAY, open, rulerType, vision } from './helpers';

const hero = (page: Page) => page.getByTestId('hero-value');
const meals = (page: Page) => page.getByTestId('meal');
const photo = async (page: Page, fixture?: string, s?: string) => {
  if (fixture) await vision(page, s, { fixture });
  await page.getByTestId('add').click();
  await page.getByTestId('photo-input').setInputFiles('tests/fixtures/krapao.jpg');
  await expect(page.getByTestId('add-card')).toBeHidden();
};
const write = async (page: Page, text: string) => {
  await page.getByTestId('add').click();
  await page.getByTestId('add-write').click();
  await expect(page.getByTestId('write-field')).toBeFocused(); // the keyboard is up at once
  await page.getByTestId('write-field').fill(text);
};

test('one photo becomes a meal by itself, oil counted, and can be fixed in words', { tag: '@smoke' }, async ({ page }) => {
  const s = await open(page);
  await photo(page, 'basil-pork', s);
  await expect(meals(page).first()).toContainText('Basil pork with rice and fried egg');
  await expect(hero(page)).toHaveText('752');
  await expect(meals(page).first().locator('img')).toBeVisible();
  // the first photo earns its badge, once: it waits behind the dock until it is looked at
  await dealPile(page);
  await page.getByTestId('say-badge').getByTestId('moment-done').click();
  await expect(page.getByTestId('say-badge')).toHaveCount(0);
  await page.keyboard.press('Escape'); // what lay under it waits
  await expect(page.getByTestId('pile-card')).toBeHidden();

  await meals(page).first().getByRole('button').first().click();
  await expect(page.getByTestId('meal-item')).toHaveCount(4);
  await expect(page.getByTestId('meal-read')).toContainText('Read from your photo.');
  await page.getByTestId('meal-wrong').click();
  await vision(page, s, { fixture: 'fail' });
  await page.getByTestId('meal-fix-text').fill('it was chicken rice');
  await page.getByTestId('meal-fix-send').click();
  await expect(page.getByTestId('meal-fix').getByRole('alert')).toContainText('Could not read');
  await vision(page, s, { fixture: 'chicken-rice' }); // and what was typed is still there
  await page.getByTestId('meal-fix-send').click();
  await expect(page.getByTestId('meal-items')).toContainText('Rice cooked in chicken stock');
  await page.getByTestId('card-close').click();
  await expect(meals(page)).toHaveCount(1);
  await expect(hero(page)).not.toHaveText('752');
});

test('a photo that cannot be read says why and offers another way', async ({ page }) => {
  const s = await open(page);
  await photo(page, 'not-food', s);
  await expect(page.getByTestId('read')).toHaveAttribute('data-state', 'not_food');
  await page.getByTestId('read-type').click();
  await expect(page.getByTestId('write-card')).toBeVisible();
  await page.getByTestId('card-close').click();
  await expect(page.getByTestId('read')).toHaveCount(1); // the photo is still there
  await page.getByTestId('read-type').click();
  await page.getByTestId('write-field').fill('pad thai');
  await vision(page, s, { fixture: 'pad-thai' });
  await page.getByTestId('write-read').click();
  await expect(page.getByTestId('read')).toHaveCount(0);
  await expect(meals(page)).toHaveCount(1);
  await expect(meals(page).locator('img')).toHaveCount(1); // the words became the meal, and kept its photo

  await photo(page, 'fail', s);
  await expect(page.getByTestId('read-retry')).toBeVisible();
  await vision(page, s, { fixture: 'pad-thai' });
  await page.getByTestId('read-retry').click();
  await expect(meals(page).first()).toContainText(/pad thai/i);
});

test('offline, the photo waits on the phone, survives a reload, and is read when the network is back', async ({ page, context }) => {
  const camera = page.waitForResponse(/Camera\.svelte/);
  const s = await open(page);
  await vision(page, s, { fixture: 'pad-thai' });
  await camera; // its code is on the phone before the network goes, and what that asks for in turn
  await page.waitForTimeout(1500);
  await context.setOffline(true);
  await photo(page);
  await expect(page.getByTestId('read')).toHaveAttribute('data-state', 'offline');
  await context.setOffline(false);
  await page.reload();
  await expect(meals(page).first()).toContainText(/pad thai/i, { timeout: 15_000 });
});

test('type a meal, a food in Thai script, or just the calories', { tag: '@smoke' }, async ({ page }) => {
  const s = await open(page);
  await vision(page, s, { fixture: 'oats-banana' });
  await write(page, 'oats with a banana and milk');
  await page.getByTestId('write-read').click();
  await expect(meals(page).first()).toContainText(/oats/i);

  await write(page, 'ข้าวมันไก่');
  await page.getByTestId('result').first().click();
  await expect(page.getByTestId('portion-kcal')).toHaveText('693');
  await page.getByTestId('search-add').click();
  await expect(meals(page)).toHaveCount(2);

  await page.waitForTimeout(900); // the number has finished counting
  const before = Number((await hero(page).textContent())!.replace(',', ''));
  await write(page, '450');
  await page.getByTestId('quick-name').fill('Birthday cake');
  await page.getByTestId('quick-add').click();
  await expect(meals(page).filter({ hasText: 'Birthday cake' })).toHaveCount(1);
  await expect(hero(page)).toHaveText((before + 450).toLocaleString('en-US'));
  await page.getByTestId('toast-action').click(); // Undo
  await expect(meals(page)).toHaveCount(2);
});

test('a corrected food is remembered, and can be forgotten', async ({ page }) => {
  const s = await open(page);
  await photo(page, 'pad-thai', s);
  await meals(page).first().getByRole('button').first().click();
  const item = page.getByTestId('meal-item').first();
  await item.click();
  await page.getByTestId('item-correct-open').click();
  await page.getByTestId('correct-kcal').getByRole('textbox').fill('600');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('meal-card')).toContainText('Yours');
  await page.getByTestId('item-done').click();
  await page.getByTestId('meal-save').click();
  await expect(page.getByTestId('meal-card')).toBeHidden();

  await write(page, 'pad thai with shrimp');
  await page.getByTestId('result').first().click();
  await expect(page.getByTestId('portion-kcal')).toHaveText('600');
  await page.getByTestId('portion-default').click();
  await expect(page.getByTestId('portion-kcal')).toHaveText('515');
});

test('eaten before: one tap from the camera, from the list, or a saved one', async ({ page }) => {
  // seven different ones, so there is something to search
  const more = ['Larb', 'Toast', 'Salmon'].map((title, i) => ({ ...MEALS[3], id: `x${i}`, data: { ...(MEALS[3].data as object), title, items: [{ name: title, kcal: 300, protein: 20, carbs: 20, fat: 15, source: 'manual' }] } }));
  await open(page, '/', [...MEALS, ...more]);
  await expect(meals(page)).toHaveCount(3);
  await page.getByTestId('add').click();
  await page.getByTestId('again-open').click();
  await page.getByTestId('again').filter({ hasText: 'Chicken rice bowl' }).click();
  await expect(meals(page)).toHaveCount(4);
  await page.getByTestId('add').click();
  await page.getByTestId('again-open').click();
  await page.getByTestId('again-all').click();
  await page.getByTestId('again-find').fill('kra pao');
  await expect(page.getByTestId('again-card').locator('[data-row]')).toHaveCount(1);
  await page.getByTestId('again-add').click();
  await expect(meals(page).filter({ hasText: 'Pad kra pao' })).toHaveCount(1);

  // the row opens the plate: half of a kept one, on the day before
  await page.getByTestId('add').click();
  await page.getByTestId('again-open').click();
  await page.getByTestId('again-all').click();
  await page.getByTestId('saved').click();
  await page.getByRole('radio', { name: 'Half' }).click();
  await expect(page.getByTestId('plate-add')).toHaveText('Add 152 kcal');
  await page.getByTestId('plate-add').click();
  await expect(page.getByTestId('again-card')).toBeHidden();
  await expect(meals(page).filter({ hasText: 'Usual breakfast' })).toContainText('152');
});

test('a meal opens, changes, and goes; each comes back with Undo', { tag: '@smoke' }, async ({ page }) => {
  await open(page, '/', MEALS);
  await meals(page).filter({ hasText: 'Chicken rice bowl' }).getByRole('button').first().click();
  await expect(page.getByTestId('meal-total')).toContainText('720');
  await page.getByTestId('meal-item').first().click();
  await rulerType(page, 'item-grams', '150');
  await page.getByTestId('item-done').click();
  await expect(page.getByTestId('meal-total')).toContainText('525');
  await expect(page.getByTestId('meal-save')).toHaveText('Done'); // every way out keeps the change
  await page.getByTestId('meal-save').click();
  await expect(hero(page)).toHaveText('1,645');
  await page.getByTestId('toast-action').click();
  await expect(hero(page)).toHaveText('1,840');

  await meals(page).filter({ hasText: 'Snack' }).getByRole('button').first().click();
  await page.getByTestId('meal-delete').click();
  await expect(meals(page)).toHaveCount(2);
  await page.getByTestId('toast-action').click();
  await expect(meals(page)).toHaveCount(3);

  // two in a row have one Undo, for both
  for (const name of ['Snack', 'Chicken rice bowl']) {
    await meals(page).filter({ hasText: name }).getByRole('button').first().click();
    await page.getByTestId('meal-delete').click();
    await expect(page.getByTestId('meal-card')).toHaveCount(0);
  }
  await expect(meals(page)).toHaveCount(1);
  await expect(page.getByTestId('toast').last()).toContainText('2 meals deleted');
  await page.getByTestId('toast-action').last().click();
  await expect(meals(page)).toHaveCount(3);
  await expect(hero(page)).toHaveText('1,840');
});

test('another food keeps the grams, a changed plate is no longer the reader\'s word, and the pencil takes the whole name', async ({ page }) => {
  const s = await open(page, '/', MEALS);
  await meals(page).filter({ hasText: 'Chicken rice bowl' }).getByRole('button').first().click();
  await page.getByTestId('meal-item').first().click();
  await page.getByTestId('item-replace').click();
  await page.getByTestId('write-field').fill('brown rice');
  await page.getByTestId('results').getByRole('button', { name: /^Add/ }).first().click();
  await expect(page.getByTestId('meal-item').first()).toContainText('300 g');
  await page.getByTestId('meal-rename').click();
  await page.keyboard.type('Rice bowl');
  await expect(page.getByTestId('meal-title')).toHaveValue('Rice bowl');
  await page.getByTestId('card-close').last().click();
  await expect(page.getByTestId('meal-card')).toHaveCount(0);
  await expect(meals(page).filter({ hasText: 'Rice bowl' })).toHaveCount(1);
  await page.getByTestId('toast-action').last().click();
  await expect(hero(page)).toHaveText('1,840');

  await photo(page, 'basil-pork', s);
  await meals(page).filter({ has: page.locator('img') }).getByRole('button').first().click();
  await expect(page.getByTestId('meal-read')).toBeVisible();
  await page.getByRole('radio', { name: 'Half' }).click(); // less of the same foods
  await expect(page.getByTestId('meal-read')).toBeVisible();
  await page.getByTestId('meal-item').first().click();
  await rulerType(page, 'item-grams', '90');
  await page.getByTestId('item-done').click();
  await expect(page.getByTestId('meal-read')).toHaveCount(0);
});

test('a food taken off a meal comes back to that opening of it, and to no other', async ({ page }) => {
  await open(page, '/', MEALS);
  const snack = () => meals(page).filter({ hasText: 'Snack' }).getByRole('button').first().click(), items = page.getByTestId('meal-item');
  await snack();
  await items.first().click();
  await page.getByTestId('item-remove').click();
  await expect(items).toHaveCount(0);
  await page.getByTestId('toast-action').last().click();
  await expect(items).toHaveCount(1);
  await items.first().click();
  await page.getByTestId('item-remove').click();
  await page.getByTestId('card-close').last().click(); // a meal with nothing on it is left as it was
  await expect(page.getByTestId('meal-card')).toHaveCount(0);
  await expect(page.getByTestId('toast-action')).toHaveCount(0);
  await snack();
  await expect(items).toHaveCount(1);
  await expect(hero(page)).toHaveText('1,840');
});

test('typed words say what the button does with them, and a supplement by its name opens its card', async ({ page }) => {
  await open(page);
  await write(page, 'banana');
  await expect(page.getByTestId('result').first()).toBeVisible();
  await expect(page.getByTestId('write-read')).toHaveText('Add what you typed');
  await page.getByTestId('write-field').fill('zzqx thing');
  await expect(page.getByTestId('no-results')).toHaveText('Add it, and Ontrack works out the calories from your words.');
  await expect(page.getByTestId('write-read')).toHaveText('Add this meal');
  await page.getByTestId('write-field').fill('creatine');
  await expect(page.getByTestId('write-supplement')).toContainText('Once a day');
  await page.getByTestId('write-supplement').click();
  await expect(page.getByTestId('write-card')).toHaveCount(0);
  await expect(page.getByTestId('supplement-card').getByTestId('kind-creatine')).toHaveAttribute('aria-pressed', 'true');
});

test('a sport keeps the name it is given, and offers it the next time', async ({ page }) => {
  await open(page);
  const sport = async () => {
    await page.getByTestId('add').click();
    await page.getByTestId('add-more').click();
    await page.getByTestId('add-activity').click();
    await page.getByTestId('activity-sport').click();
  };
  await sport();
  await page.getByTestId('activity-name').fill('Badminton');
  await page.getByTestId('activity-add').click();
  await expect(page.getByTestId('activity-card')).toHaveCount(0);
  await expect(page.getByText('Badminton', { exact: true }).first()).toBeVisible();
  await sport();
  await page.getByTestId('activity-named').click();
  await expect(page.getByTestId('activity-name')).toHaveValue('Badminton');
});

test('how much of it was eaten, and on which day: the whole meal at once', async ({ page }) => {
  await open(page, '/', MEALS);
  const bowl = meals(page).filter({ hasText: 'Chicken rice bowl' });
  await bowl.getByRole('button').first().click();
  await page.getByRole('radio', { name: 'Half' }).click();
  await expect(page.getByTestId('meal-total')).toContainText('360');
  await page.getByTestId('card-close').click(); // closing keeps it too
  await expect(hero(page)).toHaveText('1,480');
  // opened again, all of it is what it is now
  await bowl.getByRole('button').first().click();
  await expect(page.getByRole('radio', { name: 'All' })).toBeChecked();
  await page.getByRole('radio', { name: 'Double' }).click();
  await expect(page.getByTestId('meal-total')).toContainText('720');
  await page.getByTestId('meal-day').selectOption('2026-11-10');
  await page.getByTestId('meal-save').click();
  await expect(page.getByTestId('toast').last()).toContainText('Moved to yesterday');
  await expect(bowl).toHaveCount(0);
  await page.getByTestId('toast-action').last().click();
  await expect(bowl).toContainText('360');
});

/** a finger that stays on a row */
const hold = (page: Page, name: string) => meals(page).filter({ hasText: name }).getByRole('button').first().evaluate((el) => {
  const r = el.getBoundingClientRect(), p = { clientX: r.x + 60, clientY: r.y + 20 };
  el.dispatchEvent(Object.assign(new Event('touchstart', { bubbles: true }), { touches: [p], changedTouches: [p] }));
});

test('held down, a meal is halved, had again, moved or deleted in one tap', async ({ page }) => {
  await open(page, '/', MEALS);
  await hold(page, 'Snack');
  await page.getByTestId('lift-card').getByRole('radio', { name: 'Half' }).click();
  await expect(page.getByTestId('lift-card')).toBeHidden();
  await expect(meals(page).filter({ hasText: 'Snack' })).toContainText('255');
  await hold(page, 'Snack');
  await page.getByTestId('lift-again').click();
  await expect(meals(page).filter({ hasText: 'Snack' })).toHaveCount(2);
  await page.getByTestId('toast-action').last().click();
  await expect(meals(page).filter({ hasText: 'Snack' })).toHaveCount(1);
  await hold(page, 'Snack');
  await page.getByTestId('lift-day').selectOption('2026-11-10');
  await expect(meals(page).filter({ hasText: 'Snack' })).toHaveCount(0);
  await page.getByTestId('toast-action').last().click();
  await hold(page, 'Snack');
  await page.getByTestId('lift-delete').click();
  await expect(meals(page)).toHaveCount(2);
});

test('a repeat keeps the photo when the first one is deleted, and a drawing picked for a name is remembered', async ({ page }) => {
  const s = await open(page, '/', MEALS);
  await photo(page, 'pad-thai', s);
  const thai = meals(page).filter({ hasText: /pad thai/i });
  await thai.getByRole('button').first().click();
  await page.getByTestId('meal-keep').click();
  await expect(page.getByTestId('meal-keep')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('card-close').click();
  await hold(page, 'Pad thai');
  await page.getByTestId('lift-again').click();
  await expect(thai).toHaveCount(2);
  await expect(thai.locator('img')).toHaveCount(2);
  await hold(page, 'Pad thai');
  await page.getByTestId('lift-delete').click();
  await expect(thai).toHaveCount(1);
  await expect(thai.locator('img')).toBeVisible();

  await meals(page).filter({ hasText: 'Snack' }).getByRole('button').first().click();
  await page.getByTestId('meal-mark').click();
  await page.getByTestId('mark-icecream').click();
  await page.getByTestId('step-done').click();
  await page.getByTestId('meal-save').click();
  await write(page, '200');
  await page.getByTestId('quick-name').fill('Snack');
  await page.getByTestId('quick-add').click();
  const drawn = meals(page).filter({ hasText: 'Snack' }).locator('[data-pic] path');
  await expect(drawn).toHaveCount(2);
  expect(new Set(await drawn.evaluateAll((all) => all.map((p) => p.getAttribute('d')))).size).toBe(1);
});

test('a finger that lifted a meal and then slides does not delete it, and every portion is one of the whole', async ({ page }) => {
  await open(page, '/', MEALS);
  await hold(page, 'Snack');
  await expect(page.getByTestId('lift-card')).toBeVisible();
  await meals(page).filter({ hasText: 'Snack' }).getByRole('button').first().evaluate((el) => {
    for (const [type, x] of [['touchmove', 180], ['touchmove', 40], ['touchend', 40]] as const) el.dispatchEvent(Object.assign(new Event(type, { bubbles: true }), { touches: type === 'touchend' ? [] : [{ clientX: x, clientY: 400 }], changedTouches: [{ clientX: x, clientY: 400 }] }));
  });
  await page.waitForTimeout(600);
  await expect(meals(page).filter({ hasText: 'Snack' })).toHaveCount(1);
  await page.getByTestId('lift-card').getByRole('radio', { name: 'A third' }).click();
  await page.getByTestId('lift-card').getByRole('radio', { name: 'All', exact: true }).click();
  await expect(page.getByTestId('lift-card')).toBeHidden();
  await expect(meals(page).filter({ hasText: 'Snack' })).toContainText('510');
});

test('a meal put away by something else keeps what was changed', async ({ page }) => {
  await open(page, '/', MEALS);
  await meals(page).filter({ hasText: 'Snack' }).getByRole('button').first().click();
  await page.getByTestId('meal-card').getByRole('radio', { name: 'Half' }).click();
  await page.evaluate(() => { (window as unknown as { ontrack: { cards: { meal: string | null } } }).ontrack.cards.meal = null; });   // a widget does this
  await expect(meals(page).filter({ hasText: 'Snack' })).toContainText('255');
});

test('a food picked over a photo that cannot be read takes its place, and Undo brings the photo back', async ({ page }) => {
  const s = await open(page);
  await photo(page, 'not-food', s);
  await page.getByTestId('read-type').click();
  await page.getByTestId('write-field').fill('banana');
  await page.getByTestId('results').getByRole('button', { name: /^Add/ }).first().click();
  await expect(page.getByTestId('read')).toHaveCount(0);
  await expect(meals(page).filter({ hasText: /banana/i })).toHaveCount(1);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(meals(page).filter({ hasText: /banana/i })).toHaveCount(0);
  await expect(page.getByTestId('read')).toHaveCount(1);
});
