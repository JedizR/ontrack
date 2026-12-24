// Packaged food on the mock backend, in WebKit, which has no camera: barcodes are typed into Type, labels come from the
// phone's photos. camera.spec.ts reads a barcode through Chromium's fake camera. Mama tom yum, 8850987101021: 260 kcal in
// its 55 g serving.
import { expect, test, type Page } from '@playwright/test';
import { open, vision } from './helpers';

const hero = (page: Page) => page.getByTestId('hero-value');
const card = (page: Page) => page.getByTestId('product-card');
const kcal = (page: Page) => page.getByTestId('product-kcal');
async function barcode(page: Page, code: string) {
  await page.getByTestId('add').click();
  await page.getByTestId('add-write').click();
  await page.getByTestId('write-field').fill(code);
  await page.getByTestId('write-code').click();
}
async function photograph(page: Page) {
  await page.getByTestId('label-photo').click();
  await page.getByTestId('capture-input').setInputFiles('tests/fixtures/meal.jpg');
}
async function type(page: Page, testid: string, value: string) {
  const field = page.getByTestId(testid).getByRole('textbox');
  await field.fill(value);
  await field.press('Enter');
}

test('a known barcode is logged at an amount; the user can correct it and go back to the default values', { tag: '@smoke' }, async ({ page }) => {
  await open(page);
  await barcode(page, '8850987101021');
  await expect(kcal(page)).toContainText('260');
  await expect(page.getByTestId('product-source')).toContainText('Values from Open Food Facts');
  await card(page).getByRole('button', { name: '100 g' }).click();
  await expect(kcal(page)).toContainText('473');
  await type(page, 'product-grams', '112'); // between two ticks, it stays as typed
  await expect(page.getByTestId('product-grams').getByRole('textbox')).toHaveValue('112');
  await card(page).getByRole('button', { name: '2 servings' }).click();
  await expect(kcal(page)).toContainText('520');

  await page.getByTestId('product-correct').click();
  await type(page, 'label-kcal', '300');
  await page.getByTestId('label-save').click();
  await expect(page.getByTestId('product-source')).toContainText('Yours');
  await page.getByTestId('product-default').click();
  await expect(page.getByTestId('product-source')).toContainText('Open Food Facts');

  await card(page).getByRole('button', { name: '1 serving' }).click();
  await page.getByTestId('product-add').click();
  await expect(card(page)).toBeHidden();
  await expect(hero(page)).toContainText('260');
});

test('an unknown barcode is read from its label, saved, then found offline', async ({ page, context }) => {
  const space = await open(page);
  await vision(page, space, { fixture: 'label-snack' });
  await barcode(page, '8850999220017');
  await expect(card(page)).toContainText('The next scan finds it, for everyone.');
  await photograph(page);
  await expect(page.getByTestId('label-name')).toHaveValue('Rice crackers, seaweed');
  await expect(page.getByTestId('label-kcal').getByRole('textbox')).toHaveValue('120');
  await page.getByTestId('label-save').click();
  await expect(page.getByTestId('product-source')).toContainText('Label');
  await expect(page.getByText('Added for everyone. Thank you')).toBeVisible();
  await card(page).getByRole('button', { name: 'Whole pack' }).click();
  await page.getByTestId('product-add').click();
  await expect(hero(page)).toContainText('240');

  await context.setOffline(true);
  await barcode(page, '8850999220017');
  await expect(kcal(page)).toContainText('240');
  await page.getByTestId('card-close').last().click();
  await barcode(page, '8851717040016');
  await expect(page.getByTestId('product-failed')).toContainText('Finding a new product needs a connection.');
});

test('a photo that is not a label leads to typing; a macro the label did not show waits', async ({ page }) => {
  const space = await open(page);
  await vision(page, space, { fixture: 'not-label' });
  await barcode(page, '8851234567898');
  await expect(card(page)).toContainText('Green tea, honey lemon has no nutrition yet.');
  await photograph(page);
  await expect(page.getByTestId('label-failed')).toContainText('We could not read a nutrition label in that photo.');
  await vision(page, space, { fixture: 'label-drink' });
  await page.getByTestId('label-retry').click();
  await page.getByTestId('capture-input').setInputFiles('tests/fixtures/meal.jpg');
  await expect(page.getByTestId('label-problem')).toHaveText('Fill in protein and carbs from the label.');
  await expect(page.getByTestId('label-save')).toBeDisabled();
  await type(page, 'label-protein', '0');
  await type(page, 'label-carbs', '20');
  await page.getByTestId('label-save').click();
  await expect(page.getByTestId('product-source')).toContainText('Yours');
  await page.getByTestId('product-add').click();
  await expect(hero(page)).toContainText('80');
});
