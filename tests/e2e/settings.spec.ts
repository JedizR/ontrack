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

test('who you are, how everything is set, and every setting saves on the tap', { tag: '@smoke' }, async ({ page }) => {
  await open(page, '/', MEALS);
  const s = await me(page), back = () => page.getByTestId('card-back').click();
  await expect(s.getByTestId('me-name')).toHaveText('me@example.com');
  await expect(s.getByTestId('me-days')).toContainText('2');
  await expect(s.getByTestId('set-goal-open')).toContainText('2,460 kcal today'); // the number Today shows
  await expect(s.getByTestId('set-profile')).toContainText('60 kg');

  await s.getByTestId('set-food').click();
  await s.getByRole('radiogroup', { name: 'Units' }).getByRole('radio', { name: 'Imperial' }).click();
  await expect.poll(() => profile(page)).toMatchObject({ units: 'imperial' });
  await s.getByText('When you search for a food').click(); // the whole row is the switch
  await expect(s.getByRole('switch', { name: 'Thai dishes first' })).toHaveAttribute('aria-checked', 'true');
  await back();
  await expect(s.getByTestId('set-food')).toContainText('Imperial');
  await expect(s.getByTestId('set-profile')).toContainText('lb');

  await s.getByTestId('set-reminders').click();
  await s.getByRole('switch', { name: 'Easy foods in the evening' }).click();
  await back();
  await expect(s.getByTestId('set-reminders')).toContainText('1 on');

  await s.getByTestId('set-look').click();
  await s.getByRole('radiogroup', { name: 'Theme' }).getByRole('radio', { name: 'Dark' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await s.getByRole('radiogroup', { name: 'Text size' }).getByRole('radio', { name: 'Large', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-fs', 'l');
  await back();
  await expect(s.getByTestId('set-look')).toContainText('Dark');
  expect(await prefs(page)).toMatchObject({ thai: true, remind: { easy: false } });

  // the check-in day changes in its row, which turns back by itself
  await s.getByTestId('set-checkin').click();
  await s.getByTestId('set-checkin-day').getByRole('radio', { name: 'Thursday' }).click();
  await expect(s.getByTestId('set-checkin')).toContainText('Thursday');
  await expect(s.getByTestId('set-checkin-day')).toHaveCount(0);
  await page.getByTestId('card-close').click();
  await expect(s).toBeHidden();
});

test('a page goes back to the row it came from, and the list is where it was', async ({ page }) => {
  await open(page);
  const s = await me(page), row = s.getByTestId('set-about');
  await row.scrollIntoViewIfNeeded();
  const y = (await row.boundingBox())!.y;
  await row.click();
  await expect(s.getByRole('heading', { name: 'Help and about' })).toBeVisible();
  await page.getByTestId('card-back').click();
  await expect.poll(async () => Math.round((await row.boundingBox())!.y - y)).toBe(0);
});

test('the same target every day is chosen in the goal, and Settings shows it for today', async ({ page }) => {
  await open(page);
  const s = await me(page);
  await s.getByTestId('set-goal-open').click();
  const goal = page.getByTestId('goal-sheet');
  await goal.getByRole('switch', { name: 'Same target every day' }).click();
  await expect(goal.getByTestId('set-target')).toContainText('2,360');
  expect(await profile(page)).not.toMatchObject({ calorieMode: 'even' }); // nothing changes before it is saved
  await goal.getByTestId('goal-save').click();
  await expect(goal).toBeHidden();
  await expect.poll(() => profile(page)).toMatchObject({ calorieMode: 'even' });
  await expect(s.getByTestId('set-goal-open')).toContainText('2,360 kcal today');
});

test('a day that ends at two in the morning takes the late meal, and midnight starts a new one', async ({ page }) => {
  await open(page);
  const s = await me(page);
  await s.getByTestId('set-food').click();
  await s.getByRole('radiogroup', { name: 'My day ends at' }).getByRole('radio', { name: '02:00' }).click();
  await page.getByTestId('card-back').click();
  await expect(s.getByTestId('set-food')).toContainText('Day ends 02:00');
  await page.getByTestId('card-close').click();

  await page.clock.setFixedTime(new Date('2026-11-12T01:30:00+07:00'));
  await page.reload();
  await page.getByTestId('add').click();
  await page.getByTestId('add-write').click();
  await page.getByTestId('write-field').fill('450');
  await page.getByTestId('quick-add').click();
  await expect(page.getByTestId('hero-value')).toHaveText('450');
  expect(await page.evaluate(() => (window as unknown as Win).ontrack.db.live('meal').map((r) => (r.data as { date: string }).date))).toEqual([TODAY]);

  await me(page);
  await s.getByTestId('set-food').click();
  await s.getByRole('radio', { name: 'Midnight' }).click();
  await page.getByTestId('card-close').click();
  await expect(page.getByTestId('hero-value')).toHaveText('0'); // the twelfth has begun, and the meal stays where it was logged
});

test('a new pace and a new height show their target before saving, from tomorrow', async ({ page }) => {
  await open(page);
  const s = await me(page);
  await s.getByTestId('set-goal-open').click();
  const goal = page.getByTestId('goal-sheet');
  await expect(goal.getByTestId('goal-save')).toBeDisabled();
  await goal.getByTestId('set-pace').getByRole('radio', { name: 'Lean' }).click();
  await expect(goal.getByTestId('set-target')).toContainText('2,290');
  await goal.getByTestId('goal-save').click();
  await expect(goal).toBeHidden();
  expect(await plans(page)).toContainEqual(expect.objectContaining({ effectiveFrom: '2026-11-12', ratePctPerWeek: 0.25, source: 'edit' }));

  await s.getByTestId('set-profile').click();
  await s.getByTestId('set-height').click();
  await pickerSave(page, '180');
  await expect(s.getByTestId('set-target')).toContainText('From tomorrow');
  await s.getByTestId('set-move').getByRole('radio', { name: 'Some walking' }).click();
  await s.getByTestId('set-save').click();
  await expect.poll(() => profile(page)).toMatchObject({ heightCm: 180, neat: 'light' });
  await expect(s.getByTestId('set-profile')).toContainText('180 cm');
});

test('exports download where files cannot be shared', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'canShare', { value: undefined }));
  await open(page, '/', MEALS);
  const s = await me(page);
  await s.getByTestId('set-data').click();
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
  await s.getByTestId('set-about').click();
  for (const key of Object.keys(C)) await expect(s.getByTestId(`science-${key}`)).toHaveCount(1);
  await s.getByTestId('science-mifflin').click();
  await expect(s.getByTestId('science-mifflin').getByTestId('science-cite')).toContainText('Mifflin MD');
  await page.getByTestId('card-back').click();
  await s.getByTestId('set-data').click();
  await s.getByTestId('account-delete').click();
  await expect(page.getByTestId('delete-confirm-button')).toBeDisabled();
  await page.getByTestId('delete-confirm').fill('ME@example.com');
  await expect(page.getByTestId('delete-confirm-button')).toBeEnabled();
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
