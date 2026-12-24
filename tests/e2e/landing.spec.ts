// The landing page: what someone signed out, with no answers yet, sees. Each test is a fresh browser in its own mock space.
import { expect, test, type Page } from '@playwright/test';
import { choose, open, openFresh, seedAccount, signIn, space, startPlan, useSpace, withPrefs } from './helpers';

/** Marks the window if the landing page is ever on screen, even for a moment. */
const watch = (page: Page) => page.addInitScript(() => {
  new MutationObserver(() => { if (document.querySelector('[data-testid="landing"]')) (window as unknown as { flashed: boolean }).flashed = true; }).observe(document, { childList: true, subtree: true });
});
const flashed = (page: Page) => page.evaluate(() => (window as unknown as { flashed?: boolean }).flashed ?? false);
const to = (page: Page, id: string) => page.evaluate((s) => document.querySelector(`[data-testid="${s}"]`)!.scrollIntoView({ block: 'center' }), id);
const wider = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

test('Start goes to the first question, and back keeps the answer', { tag: '@smoke' }, async ({ page }) => {
  await openFresh(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The quietest calorie tracker.');
  await startPlan(page);
  await expect(page.getByTestId('landing')).toHaveCount(0);
  await choose(page, 'choice-gain');
  await expect(page.getByTestId('step-screening')).toBeVisible();
  await page.getByTestId('back').click();
  await page.getByTestId('back').click();
  await expect(page.getByTestId('landing')).toBeVisible();
  await startPlan(page);
  await expect(page.getByTestId('choice-gain')).toHaveAttribute('aria-checked', 'true');
});

test('Sign in brings an account with a plan to Today', async ({ page }) => {
  const s = await seedAccount(page, { signedIn: false });
  await openFresh(page, s);
  await signIn(page); // from the page's own Sign in
  await expect(page.getByTestId('tab-today')).toBeVisible();
  await expect(page.getByTestId('landing')).toHaveCount(0);
});

test('someone who has been here never sees it: signed in, or halfway through the questions', async ({ page, browser }) => {
  await open(page);
  await watch(page);
  await page.reload();
  await expect(page.getByTestId('tab-today')).toBeVisible();
  expect(await flashed(page)).toBe(false);

  const halfway = await (await browser.newContext()).newPage();
  await watch(halfway);
  await useSpace(halfway, space('draft'));
  await withPrefs(halfway, { draft: { at: 'screening', units: 'metric', goal: 'gain' } });
  await halfway.goto('/');
  await expect(halfway.getByTestId('step-screening')).toBeVisible({ timeout: 15_000 });
  expect(await flashed(halfway)).toBe(false);
  await halfway.context().close();
});

test('scrolled, the plate lands and the day is on track; Start stays in reach, and the last one works', async ({ page }) => {
  await openFresh(page);
  const meter = page.getByTestId('landing-day').getByTestId('meter');
  await expect(meter).toHaveAttribute('data-reached', 'false');
  await expect(page.getByTestId('landing-float')).toBeHidden();
  await page.evaluate(() => scrollTo(0, document.querySelector<HTMLElement>('[data-testid="landing-hero"]')!.offsetHeight - innerHeight));
  await expect(meter).toHaveAttribute('data-reached', 'true');
  await expect(page.getByTestId('landing-day')).toContainText('2,261');
  await expect(page.getByTestId('landing-start')).toBeHidden(); // gone from sight is gone from reach
  await to(page, 'landing-move');
  await expect(page.getByTestId('landing-float').getByRole('button')).toBeVisible();
  // the target answers a tap
  await expect(page.getByTestId('landing-move')).toContainText('2,400');
  await page.getByRole('radio', { name: 'Rest day' }).click();
  await expect(page.getByTestId('landing-move')).toContainText('2,130');
  await to(page, 'landing-end');
  await expect(page.getByTestId('landing-float')).toBeHidden();
  await page.getByTestId('landing-start-end').click();
  await expect(page.getByTestId('step-goal')).toBeVisible();
});

test('it fits: a small phone at the largest text, and a laptop', async ({ page }) => {
  await withPrefs(page, { fontSize: 'xl' });
  for (const size of [{ width: 375, height: 548 }, { width: 1280, height: 800 }]) {
    await page.setViewportSize(size);
    await openFresh(page);
    expect(await wider(page), `${size.width}`).toBeLessThanOrEqual(0);
    await expect(page.getByTestId('landing-start')).toBeInViewport({ ratio: 1 });
    await expect(page.getByTestId('landing-signin')).toBeInViewport({ ratio: 1 });
  }
});

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('the page stands still, finished', async ({ page }) => {
    await openFresh(page);
    const hidden = () => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-testid="landing"] :is(h1, h2, p, dl, img:not(.soft), button)')].filter((e) => !e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest('[data-testid="landing-float"]')).map((e) => e.outerHTML.slice(0, 80)));
    await to(page, 'landing-thai');
    await expect.poll(hidden).toEqual([]);
    await page.getByTestId('landing-day').scrollIntoViewIfNeeded();
    await expect(page.getByTestId('landing-day').getByTestId('meter')).toHaveAttribute('data-reached', 'true');
    await expect.poll(() => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)).toBe(0);
  });
});
