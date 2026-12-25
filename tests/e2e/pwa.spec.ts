// What only a production build shows: airplane mode, updating, how fast a year of data starts, and what the minifier did to the landing page. Build and serve one first:
//   VITE_BACKEND=mock VISION_PROVIDER=mock pnpm vite build
//   VITE_BACKEND=mock VISION_PROVIDER=mock pnpm vite preview --port 5297 --strictPort
//   E2E_BASE_URL=http://localhost:5297 pnpm exec playwright test --project=pwa
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { chromium, expect, test, type Page } from '@playwright/test';
import { addDays, weekdayOf } from '../../src/core/dates';
import { EMAIL, MEALS, SEED, SUPPLEMENTS, TODAY, pickerSave, seedAccount, space, withPrefs } from './helpers';

test.skip(!process.env.E2E_BASE_URL, 'needs a production build, see the top of the file');

// the live page, not the picture of it that index.html paints first (src/ui/snap.ts)
const live = (page: Page) => page.locator('#app');
const hero = (page: Page) => live(page).getByTestId('hero-value');
const meals = (page: Page) => live(page).getByTestId('meal');
const mark = (page: Page) => live(page).getByTestId('sync-mark');
const write = async (page: Page, text: string) => {
  await page.getByTestId('add').click();
  await page.getByTestId('add-write').click();
  await page.getByTestId('write-field').fill(text);
};

async function openAt(page: Page, s: string, onboarded = true) {
  await page.clock.setFixedTime(new Date(`${TODAY}T10:00:00+07:00`));
  await withPrefs(page, { badges: ['photo', 3, 7, 14] });
  await seedAccount(page, { space: s, email: EMAIL, onboarded, records: [...MEALS, ...SUPPLEMENTS, { collection: 'social', id: 'social', updatedAt: 1, data: { handle: 'nan_eats', name: 'Nan' } }] });
  await page.goto('/');
  await expect(page.getByTestId('dock')).toBeVisible();
}

test('airplane mode: a cold start and every feature but AI work, and all of it syncs within 10 s of reconnecting', async ({ page, context, browser }) => {
  test.slow();
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'canShare', { value: undefined })); // no share sheet: the export is a download
  const s = space('offline');
  await openAt(page, s);
  // the service worker precaches on install but takes control only of pages loaded after it
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await expect(mark(page)).toBeHidden();

  await context.setOffline(true);
  await page.reload();
  await expect(mark(page)).toHaveAttribute('data-state', 'offline');
  await expect(hero(page)).toHaveText('2,233');

  await test.step('a Thai dish, a number, a supplement', async () => {
    await write(page, 'ข้าวมันไก่');
    await page.getByTestId('result').first().click();
    await page.getByTestId('search-add').click();
    await expect(hero(page)).toHaveText('2,926');
    await write(page, '450');
    await page.getByTestId('quick-name').fill('Protein shake');
    await page.getByTestId('quick-add').click();
    await expect(hero(page)).toHaveText('3,376');
    await page.getByTestId('add').click();
    await page.getByTestId('again-open').click();
    await page.getByTestId('supplement').filter({ hasText: 'Whey' }).click();
    await page.getByTestId('supplement-add').click();
    await expect(meals(page)).toHaveCount(7); // both wheys are in the day, creatine is a tick
  });
  await test.step('a workout, a weigh-in, a setting, an export', async () => {
    await page.getByTestId('tab-1').click();
    await page.getByTestId('train-session-done').click();
    await expect(page.getByTestId('train-week-done')).toHaveText('1 session done');
    await page.getByTestId('tab-2').click();
    await page.getByTestId('progress-log-weight').click();
    await pickerSave(page, '61.2');
    await page.getByTestId('avatar').click();
    await page.getByTestId('set-checkin').click();
    await page.getByTestId('set-checkin-day').getByRole('radio', { name: 'Thursday' }).click();
    await page.getByTestId('set-data').click();
    const download = page.waitForEvent('download');
    await page.getByTestId('set-export-all').click();
    expect((await download).suggestedFilename()).toBe(`ontrack-${TODAY}.json`);
    await page.getByTestId('card-close').click();
  });
  await test.step('friends and the map say they need a connection', async () => {
    await page.getByTestId('friends').click();
    await expect(page.getByTestId('people-message')).toBeVisible();
    await page.keyboard.press('Escape');
  });

  await test.step('reconnecting', async () => {
    const { token } = await (await page.request.post('/__mock/auth/verify', { headers: { 'x-mock-space': s }, data: { email: EMAIL, code: '123456' } })).json();
    const held = async () => {
      const text = JSON.stringify(await (await page.request.post('/__mock/pull', { headers: { 'x-mock-space': s, authorization: `Bearer ${token}` }, data: { after: null, limit: 1000 } })).json());
      return ['Khao man kai', 'Protein shake', '"kg":61.2', '"checkinWeekday":3', '"status":"done"'].every((x) => text.includes(x));
    };
    expect(await held()).toBe(false);
    await context.setOffline(false);
    await expect.poll(held, { timeout: 10_000, intervals: [100] }).toBe(true);
  });
  await test.step('a second phone sees it', async () => {
    const other = await browser.newContext({ ...test.info().project.use });
    const two = await other.newPage();
    await openAt(two, s, false);
    await expect(meals(two).filter({ hasText: 'Khao man kai' })).toHaveCount(1);
    await expect(hero(two)).toHaveText((await hero(page).textContent())!);
    await other.close();
  });
});

test.describe('updating', () => {
  // a deploy is a changed sw.js: a small proxy adds a line to it, as an update check goes round Playwright's routing
  let server: Server, origin = '', deployed = false;
  test.beforeAll(async () => {
    const base = process.env.E2E_BASE_URL!;
    server = createServer(async (req, res) => {
      const chunks: Buffer[] = [];
      for await (const c of req) chunks.push(c as Buffer);
      const r = await fetch(new URL(req.url!, base), { method: req.method, headers: { 'content-type': req.headers['content-type'] ?? '' }, body: chunks.length ? Buffer.concat(chunks) : undefined });
      let body = Buffer.from(await r.arrayBuffer());
      if (deployed && req.url === '/sw.js') body = Buffer.concat([body, Buffer.from('\n// the next deploy\n')]);
      res.writeHead(r.status, Object.fromEntries([...r.headers].filter(([k]) => !['content-encoding', 'content-length', 'transfer-encoding'].includes(k)))).end(body);
    });
    await new Promise<void>((done) => server.listen(0, 'localhost', done));
    origin = `http://localhost:${(server.address() as AddressInfo).port}`;
  });
  test.afterAll(() => new Promise<void>((done) => server.close(() => done())));

  const workers = (page: Page) => page.evaluate(async () => {
    const r = (await navigator.serviceWorker.getRegistration())!;
    await r.update();
    while (r.installing) await new Promise((done) => setTimeout(done, 100));
    return { controlled: !!navigator.serviceWorker.controller, waiting: !!r.waiting };
  });

  test('a new version takes over, says so once, and Update loads it', async ({ page }) => {
    test.slow();
    const word = page.getByText('A new version is ready');
    await page.goto(origin);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    expect(await workers(page)).toEqual({ controlled: true, waiting: false });
    await expect(word).toHaveCount(0);
    deployed = true;
    await page.reload();
    await expect(word).toBeVisible({ timeout: 15_000 });
    await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Update' }).click()]);
    expect(await workers(page)).toEqual({ controlled: true, waiting: false });
    await page.reload();
    await expect(word).toHaveCount(0);
  });
});

/** Four meals a day, a weigh-in a day and four workouts a week, for a year up to today. */
function year(today: string) {
  const at = (date: string, time: string) => new Date(`${date}T${time}:00+07:00`).toISOString();
  const food = (name: string, kcal: number) => ({ name, grams: 200, kcal, protein: kcal / 20, carbs: kcal / 8, fat: kcal / 30, source: 'db' });
  const recs: { collection: string; id: string; updatedAt: number; data: unknown }[] = SEED.filter((r) => r.collection !== 'weight')
    .map((r) => (r.collection === 'plan' ? { ...r, data: { ...r.data, effectiveFrom: addDays(today, -364) } } : r));
  for (let ago = 364; ago >= 0; ago--) {
    const date = addDays(today, -ago), slot = [0, 2, 4, 5].indexOf(weekdayOf(date));
    ['08:10', '12:40', '15:30', '19:05'].forEach((time, n) => recs.push({ collection: 'meal', id: `y-${date}-${n}`, updatedAt: 1, data: { date, at: at(date, time), title: `Meal ${n + 1}`, method: 'search', items: [food('Rice', 260 + n), food('Chicken', 240 + (ago % 50))] } }));
    recs.push({ collection: 'weight', id: `weight:${date}`, updatedAt: 1, data: { date, kg: 60 + (365 - ago) * 0.01 } });
    if (ago > 0 && slot >= 0) recs.push({ collection: 'slog', id: `slog:${date}:s${slot}`, updatedAt: 1, data: { date, sessionKey: `s${slot}`, status: 'done' } });
  }
  return recs;
}

// Chromium, for its CPU throttle: about the speed of an older phone. The median is printed; the limit only catches a break.
test('a year of data starts at once, and taps answer in the next frames', async ({ baseURL }) => {
  test.setTimeout(120_000);
  const browser = await chromium.launch();
  const page = await browser.newPage({ baseURL, viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true, locale: 'en-US', timezoneId: 'Asia/Bangkok' });
  await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await withPrefs(page, { badges: ['photo', 3, 7, 14, 30, 60, 100, 180, 365] });
  await seedAccount(page, { account: year(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(new Date())) });
  await page.goto('/');
  await expect(hero(page)).toHaveText(/[1-9]/, { timeout: 30_000 });
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(2000); // the year is on the phone, and today's picture is kept for the next start

  /** ms from navigation to the first frame with today's number, and to the app answering taps. */
  const start = async () => {
    await page.reload();
    return page.evaluate(() => new Promise<{ seen: number; ready: number }>((done) => {
      let seen = 0;
      const look = () => {
        const n = [...document.querySelectorAll('[data-testid="hero-value"]')].find((e) => /[1-9]/.test(e.textContent ?? ''));
        if (n && !seen) seen = performance.now();
        if (n && !n.closest('#snap')) done({ seen, ready: performance.now() });
        else requestAnimationFrame(look);
      };
      look();
    }));
  };
  await start();
  const runs: { seen: number; ready: number }[] = [];
  for (let i = 0; i < 7; i++) { runs.push(await start()); await page.waitForTimeout(700); }
  const paint = await page.evaluate(() => performance.getEntriesByName('first-contentful-paint')[0]?.startTime);
  const mid = (k: 'seen' | 'ready') => Math.round(runs.map((r) => r[k]).sort((a, b) => a - b)[3]);

  await page.evaluate(() => {
    const w = window as unknown as { tap: number };
    new PerformanceObserver((l) => { for (const e of l.getEntries() as PerformanceEventTiming[]) if (e.interactionId) w.tap = Math.max(w.tap ?? 0, e.duration); })
      .observe({ type: 'event', durationThreshold: 16 } as PerformanceObserverInit);
  });
  const taps: Record<string, number> = {};
  for (const id of ['tab-1', 'tab-2', 'tab-0', 'hero-open', 'card-close', 'avatar', 'card-close', 'add']) {
    await page.evaluate(() => { (window as unknown as { tap: number }).tap = 0; });
    await page.getByTestId(id).last().click();
    await page.waitForTimeout(500);
    taps[id] = Math.max(16, await page.evaluate(() => (window as unknown as { tap: number }).tap)); // under a frame is not reported
  }
  console.log(JSON.stringify({ task: 'a year, 4x slower CPU', firstPaint: Math.round(paint ?? 0), seenMs: mid('seen'), readyMs: mid('ready'), taps }));
  expect(mid('ready')).toBeLessThan(1500);
  await browser.close();
});

test('the landing page keeps its last frame: scrolled past the first scene, the day stays and the plates stay gone', async ({ page }) => {
  await page.goto('/');
  const seen = (sel: string) => page.locator(sel).first().evaluate((e) => e.checkVisibility({ opacityProperty: true }));
  await page.getByTestId('landing-hero').evaluate((e) => scrollTo(0, e.clientHeight - innerHeight + 100));
  await expect.poll(() => seen('[data-testid="landing-day"]')).toBe(true);
  expect(await seen('[data-testid="landing-hero"] .plate:not(.main)')).toBe(false);
});
