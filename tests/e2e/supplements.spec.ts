// Supplements on the mock backend. Whey: a 32 g scoop with 120 kcal and 24 g protein; a 250 ml glass of whole milk is
// 157 kcal in the food table.
import { expect, test, type Page } from '@playwright/test';
import { open } from './helpers';

const hero = (page: Page) => page.getByTestId('hero-value');
const card = (page: Page) => page.getByTestId('supplement-card');
async function type(page: Page, testid: string, value: string) {
  const field = page.getByTestId(testid).getByRole('textbox');
  await field.fill(value);
  await field.press('Enter');
}
const WHEY = { collection: 'supplement', id: 'sup-whey', updatedAt: 1, data: { name: 'Whey protein', kind: 'whey', scoopG: 32, perScoop: { kcal: 120, protein: 24, carbs: 3, fat: 1.5 }, lastScoops: 2 } };
async function fromPlus(page: Page, testid: string) {
  await page.getByTestId('add').click();
  await page.getByTestId(testid === 'supplement' ? 'again-open' : 'add-more').click();
  await page.getByTestId(testid).click();
}

test('whey: typical values, then set from the tub by its barcode, then logged', { tag: '@smoke' }, async ({ page }) => {
  await open(page);
  await fromPlus(page, 'supplement-entry');
  // whey is picked already, on the food table's average
  await expect(page.getByTestId('supplement-serving').getByRole('textbox')).toHaveValue('30');
  await expect(page.getByTestId('supplement-why')).toContainText('USDA FoodData Central');
  await page.getByTestId('supplement-save').click();
  await expect(page.getByTestId('supplement-add')).toHaveText('Add 106 kcal');

  await page.getByTestId('supplement-define').click();
  await page.getByTestId('scanner-type').or(page.getByTestId('barcode-field')).first().waitFor();
  if (await page.getByTestId('scanner-type').isVisible()) await page.getByTestId('scanner-type').click();
  await page.getByTestId('barcode-field').fill('0748927028669');
  await page.getByTestId('barcode-find').click();
  await expect(page.getByTestId('supplement-kcal').getByRole('textbox')).toHaveValue('120');
  await expect(page.getByTestId('supplement-why')).toHaveText('From Open Food Facts. Check them against your tub.');
  await expect(page.getByTestId('supplement-name')).toHaveValue('Whey protein'); // the user's name stays
  await page.getByTestId('supplement-save').click();
  await expect(page.getByTestId('supplement-define')).toHaveCount(0);
  await page.getByTestId('supplement-add').click();
  await expect(hero(page)).toContainText('120');
});

test('a label photo leaves what it does not show empty; creatine is logged as taken', async ({ page }) => {
  await open(page);
  await fromPlus(page, 'supplement-entry');
  await page.getByTestId('kind-creatine').click();
  await type(page, 'supplement-serving', '5');
  await expect(page.getByTestId('supplement-zero')).toBeVisible();
  await page.getByTestId('supplement-save').click();
  await expect(page.getByTestId('supplement-mix')).toHaveCount(0);
  await page.getByTestId('supplement-add').click();
  await expect(page.getByText('Creatine taken')).toBeVisible();
  await expect(page.getByTestId('taken')).toHaveText('Creatine');
});

test('a mass gainer is typed as its label prints it: 4 scoops in a 165 g serving', async ({ page }) => {
  await open(page);
  await fromPlus(page, 'supplement-entry');
  await page.getByTestId('kind-gainer').click();
  for (const [id, v] of [['serving', '165'], ['per', '4'], ['kcal', '650'], ['protein', '200'], ['carbs', '100'], ['fat', '6']]) await type(page, `supplement-${id}`, v);
  await expect(page.getByTestId('supplement-heavy')).toBeVisible();
  await expect(page.getByTestId('supplement-save')).toBeDisabled();
  await type(page, 'supplement-protein', '50');
  await page.getByTestId('supplement-save').click();
  await expect(page.getByTestId('supplement-add')).toHaveText('Add 163 kcal'); // kept as one scoop
});

test('mixed with milk, edited with its time, deleted and undone; the supplement removed and undone', async ({ page }) => {
  await open(page, '/', [WHEY]);
  await fromPlus(page, 'supplement');
  await page.getByTestId('supplement-mix').getByRole('button', { name: 'Whole milk' }).click();
  await expect(page.getByTestId('supplement-milk').getByRole('textbox')).toHaveValue('250');
  await expect(page.getByTestId('supplement-add')).toHaveText('Add 397 kcal');
  await page.getByTestId('supplement-add').click();
  await expect(hero(page)).toContainText('397');

  const row = page.getByTestId('meal').first();
  await row.getByRole('button').first().click();
  await page.getByTestId('supplement-scoops').getByRole('button', { name: 'Less Scoops' }).click();
  await page.getByTestId('supplement-time').fill('07:30');
  await page.getByTestId('supplement-add').click();
  await expect(hero(page)).toContainText('337');
  await expect(row).toContainText('07:30');

  await row.getByRole('button').first().click();
  await page.getByTestId('supplement-delete').click();
  await expect(page.getByTestId('meal')).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).last().click();
  await expect(hero(page)).toContainText('337');

  await fromPlus(page, 'supplement');
  await page.getByTestId('supplement-edit').click();
  await page.getByTestId('supplement-remove').click();
  await expect(card(page)).toBeHidden();
  await page.getByRole('button', { name: 'Undo' }).last().click();
  await page.getByTestId('add').click();
  await page.getByTestId('again-open').click();
  await expect(page.getByTestId('supplement')).toContainText('Whey');
});
