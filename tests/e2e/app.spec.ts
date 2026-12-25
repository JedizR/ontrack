// The shell and what floats over it: places, cards, theme and text size.
import { expect, test, type Page } from '@playwright/test';
import { MEALS, open, swipeAt, withPrefs } from './helpers';

const title = (page: Page) => page.getByRole('heading', { level: 1 });

test('three places from the dock or a swipe, and the last one is remembered', { tag: '@smoke' }, async ({ page }) => {
  await open(page);
  await expect(title(page)).toHaveText('Today');
  await page.getByTestId('tab-1').click();
  await expect(title(page)).toHaveText('Train');
  await swipeAt(page, -120);
  await expect(title(page)).toHaveText('Progress');
  await swipeAt(page, -30); // a short drag is not a swipe
  await expect(title(page)).toHaveText('Progress');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('ot-ui')!).tab)).toBe(2); // it has landed
  await page.reload();
  await expect(title(page)).toHaveText('Progress');
});

test('a card takes the focus, closes with Escape, the backdrop or a drag, and gives the focus back', { tag: '@smoke' }, async ({ page }) => {
  await open(page, '/', MEALS);
  const row = page.getByTestId('meal').first().getByRole('button').first(), card = page.getByTestId('meal-card');
  await row.focus();
  await page.keyboard.press('Enter');
  await expect(card).toBeVisible();
  await expect(page.getByTestId('shell')).toHaveAttribute('inert', '');
  await page.keyboard.press('Escape');
  await expect(card).toBeHidden();
  await expect(row).toBeFocused();

  await row.click();
  await page.getByTestId('scrim').click({ position: { x: 5, y: 300 } }); // beside the card, however tall it is
  await expect(card).toBeHidden();

  await row.click();
  await expect(card).toBeVisible();
  await page.waitForTimeout(600);
  await card.evaluate((el) => {
    const fire = (type: string, y: number) => { const e = new Event(type, { bubbles: true, cancelable: true }); const touches = type === 'touchend' ? [] : [{ clientX: 190, clientY: y }]; Object.assign(e, { touches, changedTouches: [{ clientX: 190, clientY: y }] }); el.querySelector('p')!.dispatchEvent(e); };
    fire('touchstart', 300); for (let y = 310; y <= 480; y += 10) fire('touchmove', y); fire('touchend', 480);
  });
  await expect(card).toBeHidden();
});

test('the camera falls back to photos and typing when it cannot open', async ({ page }) => {
  await open(page);
  await page.getByTestId('add').click();
  const card = page.getByTestId('add-card');
  await expect(card).toContainText('Camera access is off');
  await expect(page.getByTestId('add-photo')).toBeVisible();
  await page.getByTestId('card-close').click();
  await expect(card).toBeHidden();
});

test('theme and text size apply before the app runs', async ({ page }) => {
  await withPrefs(page, { theme: 'dark', fontSize: 'xl' });
  await page.goto('/', { waitUntil: 'commit' });
  await page.waitForFunction(() => document.documentElement.dataset.theme);
  expect(await page.evaluate(() => [document.documentElement.dataset.theme, document.documentElement.dataset.fs, getComputedStyle(document.documentElement).getPropertyValue('--fs')])).toEqual(['dark', 'xl', '1.4']);
});

test('nothing on the page can be zoomed by an input, and pinch zoom stays', async ({ page }) => {
  await open(page);
  expect(await page.locator('meta[name=viewport]').getAttribute('content')).not.toContain('maximum-scale');
  await page.getByTestId('add').click();
  await page.getByTestId('add-write').click();
  expect(await page.getByTestId('write-field').evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
});

test('reduced motion: every change lands at once, and nothing keeps moving', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, '/', MEALS);
  const moving = () => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && Number(a.effect?.getComputedTiming().duration) > 20).map((a) => `${(a.effect as KeyframeEffect).target?.className} ${JSON.stringify((a.effect as KeyframeEffect).getKeyframes()).slice(0, 160)}`));
  await page.getByTestId('meal').first().getByRole('button').first().click();
  await expect(page.getByTestId('meal-card')).toBeVisible();
  await expect.poll(moving, { timeout: 1000 }).toEqual([]); // a card may still fade, for 160 ms
  await page.getByTestId('card-close').click();
  await page.getByTestId('tab-1').click();
  await expect(title(page)).toHaveText('Train');
  await expect.poll(moving, { timeout: 1000 }).toEqual([]); // a card may still fade, for 160 ms
});
