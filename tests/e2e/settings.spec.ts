// You, one full screen: the settings save on the tap, a new goal shows its target before saving, the exports, the
// sources, and signing in. "Today" is 2026-11-11, a training day for the seeded gain plan: 2,460 kcal.
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { MEALS, TODAY, open, openFresh, pickerSave } from './helpers';
import { C } from '$core/engine/constants';

type Win = { ontrack: { db: { get: (c: string, id: string) => unknown; live: (c: string) => { data: unknown }[] } } };
const profile = (page: Page) => page.evaluate(() => (window as unknown as Win).ontrack.db.get('profile', 'profile'));
const plans = (page: Page) => page.evaluate(() => (window as unknown as Win).ontrack.db.live('plan').map((r) => r.data));
const prefs = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('ot-ui')!));
async function me(page: Page) {
  await page.getByTestId('avatar').click();
  const card = page.getByTestId('me-sheet');
  await expect(card).toBeVisible();
  return card;
}

test('who you are, and every setting saves on the tap', { tag: '@smoke' }, async ({ page }) => {
  await open(page, '/', MEALS);
  const s = await me(page);
  await expect(s.getByTestId('me-name')).toHaveText('me@example.com');
  await expect(s.getByTestId('me-days')).toContainText('2');
  await expect(s.getByTestId('set-goal-open')).toContainText('Build muscle');
  await expect(s.getByTestId('set-how')).toContainText('2,460');
  await s.getByRole('switch', { name: 'Same target every day' }).click();
  await expect(s.getByTestId('set-how')).toContainText('2,360');
  await s.getByRole('radiogroup', { name: 'Units' }).getByRole('radio', { name: 'Imperial' }).click();
  await expect.poll(() => profile(page)).toMatchObject({ units: 'imperial', calorieMode: 'even' });
  await s.getByText('In search results').click(); // the whole row is the switch
  await expect(s.getByRole('switch', { name: 'Thai dishes first' })).toHaveAttribute('aria-checked', 'true');
  await s.getByRole('switch', { name: 'Evening easy adds' }).click();
  await s.getByTestId('set-remind-at').fill('15:00');
  await s.getByRole('radiogroup', { name: 'Theme' }).getByRole('radio', { name: 'Dark' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await s.getByRole('button', { name: 'Large', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-fs', 'l');
  expect(await prefs(page)).toMatchObject({ thai: true, remind: { easy: false, mealAt: '15:00' } });

  await s.getByTestId('set-checkin').click();
  await s.getByRole('button', { name: 'Thursday' }).click();
  await s.getByTestId('card-back').click();
  await expect(s.getByTestId('set-checkin')).toContainText('Thursday');
  await s.getByTestId('card-close').click();
  await expect(s).toBeHidden();
});

test('a new pace and a new height show their target before saving, from tomorrow', async ({ page }) => {
  await open(page);
  const s = await me(page);
  await s.getByTestId('set-goal-open').click();
  await expect(s.getByTestId('set-save')).toBeDisabled();
  await s.getByTestId('set-pace').getByRole('radio', { name: 'Lean' }).click();
  await expect(s.getByTestId('set-target')).toContainText('2,290 kcal on training days');
  await s.getByTestId('set-save').click();
  await expect(page.getByText('Saved. Your targets change from tomorrow')).toBeVisible();
  expect(await plans(page)).toContainEqual(expect.objectContaining({ effectiveFrom: '2026-11-12', ratePctPerWeek: 0.25, source: 'edit' }));

  await s.getByTestId('set-profile').click();
  await s.getByTestId('set-height').click();
  await pickerSave(page, '180');
  await s.getByTestId('set-move').getByRole('radio', { name: 'Some walking' }).click();
  await s.getByTestId('set-save').click();
  await expect.poll(() => profile(page)).toMatchObject({ heightCm: 180, neat: 'light' });
});

test('exports download where files cannot be shared', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'canShare', { value: undefined }));
  await open(page, '/', MEALS);
  const s = await me(page);
  const json = page.waitForEvent('download');
  await s.getByTestId('set-export-all').click();
  expect(JSON.parse(readFileSync((await (await json).path())!, 'utf8')).records.meal).toHaveLength(4);
  const csv = page.waitForEvent('download');
  await s.getByTestId('set-export-meals').click();
  expect((await csv).suggestedFilename()).toBe(`ontrack-meals-${TODAY}.csv`);
});

test('the sources list every constant; delete waits for the email', async ({ page }) => {
  await open(page);
  const s = await me(page);
  await s.getByTestId('set-science').click();
  for (const key of Object.keys(C)) await expect(s.getByTestId(`science-${key}`)).toHaveCount(1);
  await s.getByTestId('science-mifflin').click();
  await expect(s.getByTestId('science-mifflin').getByTestId('science-cite')).toContainText('Mifflin MD');
  await s.getByTestId('card-back').click();
  await s.getByTestId('account-delete').click();
  await expect(s.getByTestId('delete-confirm-button')).toBeDisabled();
  await s.getByTestId('delete-confirm').fill('ME@example.com');
  await expect(s.getByTestId('delete-confirm-button')).toBeEnabled();
});

test('sign in by code: a wrong one says so, a pasted one with a space signs in', async ({ page }) => {
  await openFresh(page);
  await page.getByTestId('landing-signin').click();
  await expect(page.getByTestId('signin-legal').getByRole('link', { name: 'Terms' })).toHaveAttribute('href', '/terms.html');
  await page.getByTestId('signin-email').fill('me@example.com');
  await page.getByTestId('signin-send').click();
  await expect(page.getByTestId('signin-resend')).toBeDisabled();
  await page.getByTestId('signin-code').fill('000000');
  await expect(page.getByTestId('signin-error')).toHaveText('That code did not match.');
  await page.getByTestId('signin-code').fill('123 456');
  await expect(page.getByTestId('signin-sheet')).toHaveCount(0);
});
