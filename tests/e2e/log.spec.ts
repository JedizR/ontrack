// Logging a meal, every way there is: one photo, words, a number, a food, again. The mock provider answers with a fixture
// through the real /api/analyze handler. Basil pork is 712 kcal and hides oil, so a teaspoon (40) is added.
import { expect, test, type Page } from '@playwright/test';
import { MEALS, TODAY, open, vision } from './helpers';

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
  // the first photo earns its badge, once
  await page.getByTestId('moment-done').click();

  await meals(page).first().getByRole('button').first().click();
  await expect(page.getByTestId('meal-item')).toHaveCount(4);
  await vision(page, s, { fixture: 'chicken-rice' });
  await page.getByTestId('meal-fix-text').fill('it was chicken rice');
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
  const s = await open(page);
  await vision(page, s, { fixture: 'pad-thai' });
  await page.waitForTimeout(1500); // the camera's own code is on the phone before the network goes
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
  await page.getByTestId('moment-done').click();
  await meals(page).first().getByRole('button').first().click();
  const item = page.getByTestId('meal-item').first();
  await item.getByRole('button').first().click();
  await page.getByTestId('item-correct-open').click();
  await page.getByTestId('correct-kcal').getByRole('textbox').fill('600');
  await page.keyboard.press('Enter');
  await expect(item).toContainText('Yours');
  await page.getByTestId('meal-save').click();
  await expect(page.getByTestId('meal-card')).toBeHidden();

  await write(page, 'pad thai with shrimp');
  await page.getByTestId('result').first().click();
  await expect(page.getByTestId('portion-kcal')).toHaveText('600');
  await page.getByTestId('portion-default').click();
  await expect(page.getByTestId('portion-kcal')).toHaveText('515');
});

test('eaten before: one tap from the camera, from the list, or a saved one', async ({ page }) => {
  await open(page, '/', MEALS);
  await expect(meals(page)).toHaveCount(3);
  await page.getByTestId('add').click();
  await page.getByTestId('again').filter({ hasText: 'Chicken rice bowl' }).click();
  await expect(meals(page)).toHaveCount(4);
  await page.getByTestId('add').click();
  await page.getByTestId('again-all').click();
  await page.getByTestId('again-find').fill('kra pao');
  await page.getByTestId('again-add').click();
  await expect(meals(page).filter({ hasText: 'Pad kra pao' })).toHaveCount(1);
});

test('a meal opens, changes, and goes; each comes back with Undo', { tag: '@smoke' }, async ({ page }) => {
  await open(page, '/', MEALS);
  await meals(page).filter({ hasText: 'Chicken rice bowl' }).getByRole('button').first().click();
  await expect(page.getByTestId('meal-total')).toContainText('720');
  await page.getByTestId('meal-item').first().getByRole('button').first().click();
  await page.getByRole('button', { name: 'Half', exact: true }).click();
  await page.getByTestId('meal-save').click();
  await expect(hero(page)).toHaveText('1,645');
  await page.getByTestId('toast-action').click();
  await expect(hero(page)).toHaveText('1,840');

  await meals(page).filter({ hasText: 'Snack' }).getByRole('button').first().click();
  await page.getByTestId('meal-delete').click();
  await expect(meals(page)).toHaveCount(2);
  await page.getByTestId('toast-action').click();
  await expect(meals(page)).toHaveCount(3);
});
