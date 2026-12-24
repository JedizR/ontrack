// Every screen and card at the edges: a small and a large phone, the largest text, both themes. What it looks for: nothing
// wider than the screen, no cut or spilled words, 44 px targets, every control named and with a pressed state, and the
// card's main action on screen.
//   pnpm exec playwright test --project=layout
import { expect, test, type Page } from '@playwright/test';
import { MEALS, SUPPLEMENTS, openFresh, openSeeded, seedAccount, startPlan, withPrefs, TODAY } from './helpers';

/** Nothing finite has moved, or waited to be drawn first, for 12 frames, however long this computer takes over one. */
const settled = (page: Page) => page.evaluate(async () => {
  for (let still = 0; still < 12; still++) {
    await new Promise(requestAnimationFrame);
    if (document.getAnimations().some((a) => (a.pending || a.playState === 'running') && a.effect?.getComputedTiming().endTime !== Infinity)) still = 0;
  }
});

const faults = (page: Page) => page.evaluate(() => {
  const bad: string[] = [];
  const vw = document.documentElement.clientWidth, cards = document.querySelectorAll('[role="dialog"][aria-modal="true"]'), top = cards[cards.length - 1];
  const say = (what: string, el: Element, more = '') => bad.push(`${what}: ${(el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 30)} ${more}`.trim());
  const scrolls = (el: Element | null): boolean => !!el && (/(auto|scroll|hidden|clip)/.test(getComputedStyle(el).overflowX) || scrolls(el.parentElement));
  const shown = (el: HTMLElement) => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.opacity !== '0' && !el.closest('.sr-only, .maplibregl-map, [aria-hidden="true"], #snap') && (!top || top.contains(el)); };
  if (document.documentElement.scrollWidth > vw + 1) bad.push(`the page is ${document.documentElement.scrollWidth} wide in ${vw}`);

  // a control is pressed when a rule with :active styles it or something in it
  const active: string[] = [];
  const walk = (rules: CSSRuleList) => { for (const r of rules) { if (r instanceof CSSStyleRule && r.selectorText.includes(':active')) active.push(r.selectorText.replaceAll(':active', '')); if ('cssRules' in r) walk((r as CSSGroupingRule).cssRules); } };
  for (const sheet of document.styleSheets) { try { walk(sheet.cssRules); } catch { /* another origin's */ } }
  const pressed = active.filter((s) => { try { document.body.matches(s); return true; } catch { return false; } }).join(', ');

  for (const el of (top ?? document.body).querySelectorAll<HTMLElement>('*')) {
    if (!shown(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.right > vw + 1 && !scrolls(el.parentElement)) say('past the edge', el, `${Math.round(r.right)}`);
    const words = el.childElementCount === 0 && !!el.textContent?.trim();
    if (words && el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow !== 'visible' && !el.closest('.truncate, .line-clamp-2, [data-ellipsis]')) say('cut words', el);
    if (el.matches('button') && el.scrollWidth > el.clientWidth + 1) say('spills', el);
    if (!el.matches('button, a[href], input, textarea, [role="radio"], [role="switch"], [role="tab"]')) continue;
    // a link in a sentence is as tall as its line; a field inside a label is reached through the whole label
    if ((r.width < 43.5 || r.height < 43.5) && !el.matches('a, p button, input[type="range"]') && !el.closest('label')) say('small', el, `${Math.round(r.width)}x${Math.round(r.height)}`);
    if (el.matches('input, textarea') && parseFloat(getComputedStyle(el).fontSize) < 16) say('zooms', el);
    const current = el.matches('[aria-pressed="true"], [aria-checked="true"], [aria-selected="true"], [aria-current]');
    if (el.matches('button, a[href], [role="radio"], [role="switch"], [role="tab"]') && !current && !(el as HTMLButtonElement).disabled && !el.matches(pressed) && !el.querySelector(pressed)) say('no pressed state', el);
  }
  return [...new Set(bad)];
});

/** Read from the accessibility tree, as VoiceOver gets it. */
const unnamed = async (page: Page) => (await page.locator('body').ariaSnapshot())
  .split('\n').map((l) => l.trim()).filter((l) => /^- (button|link|textbox|slider|switch|radio|checkbox|combobox|spinbutton|tab|searchbox)( \[[^\]]*\])*(:.*)?$/.test(l));

type Go = (page: Page) => Promise<unknown>;
const tap = (...ids: string[]): Go => async (page) => { for (const id of ids) { await page.getByTestId(id).first().click(); await page.waitForTimeout(350); } };

/** What is opened from each place, and how. Each is closed again before the next. */
const CARDS: Record<string, Record<string, Go>> = {
  'tab-0': {
    add: tap('add'), write: tap('add', 'add-write'), again: tap('add', 'again-open', 'again-all'), meal: tap('meal'), how: tap('hero-open'),
    me: tap('avatar'), 'me profile': tap('avatar', 'set-profile'), 'me goal': tap('avatar', 'set-goal-open'), 'me food': tap('avatar', 'set-food'), 'me reminders': tap('avatar', 'set-reminders'), 'me look': tap('avatar', 'set-look'), 'me photos': tap('avatar', 'set-photos'), 'me data': tap('avatar', 'set-data'), 'me delete': tap('avatar', 'set-data', 'account-delete'), 'me about': tap('avatar', 'set-about'), paywall: tap('avatar', 'set-plan'),
  },
  'tab-1': { week: tap('train-edit'), templates: tap('train-edit', 'train-change'), program: tap('train-edit', 'train-change', 'template-full-body-cardio-3'), days: tap('train-edit', 'train-days'), 'by AI': tap('train-edit', 'program-ai-open'), session: tap('train-session') },
  'tab-2': { badges: tap('days-kept'), 'check-in': tap('checkin-ready', 'checkin-skip'), 'check-in, the end': tap('checkin-ready', 'checkin-skip', 'checkin-end'), food: tap('progress-food'), training: tap('progress-training'), goal: tap('progress-goal-row'), history: tap('progress-history'), ask: tap('ask-open') },
};

async function closeAll(page: Page) {
  const card = page.locator('[role="dialog"][aria-modal="true"]');
  for (let i = 0; i < 4 && await card.count(); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(350); }
  await expect(card).toHaveCount(0);
}

const SIZES = [
  { name: 'SE', width: 375, height: 548 },
  { name: 'small Android', width: 360, height: 640 },
  { name: 'Pro Max', width: 430, height: 739 },
  { name: 'SE, largest text, dark', width: 375, height: 548, fontSize: 'xl', theme: 'dark' },
];

for (const { name, width, height, ...prefs } of SIZES) {
  test.describe(name, () => {
    test.use({ viewport: { width, height } });
    const found: string[] = [];
    const check = async (page: Page, where: string) => {
      await settled(page);
      found.push(...[...await faults(page), ...(await unnamed(page)).map((l) => `no name: ${l}`)].map((f) => `${where}: ${f}`));
    };

    for (const [tab, cards] of Object.entries(CARDS)) {
      test(`${tab} and its cards`, async ({ page }) => {
        test.setTimeout(90_000);
        found.length = 0;
        await withPrefs(page, { badges: ['photo', 3, 7, 14, 30], ...prefs });
        if (tab === 'tab-2') await openSeeded(page, 'need_data');
        else {
          await page.clock.setFixedTime(new Date(`${TODAY}T10:00:00+07:00`));
          await seedAccount(page, { records: [...MEALS, ...SUPPLEMENTS] });
          await page.goto('/');
        }
        await page.getByTestId(tab).click();
        await page.waitForTimeout(600);
        await check(page, tab);
        for (const [card, go] of Object.entries(cards)) {
          await go(page);
          await expect(page.locator('[role="dialog"][aria-modal="true"]').last()).toBeVisible();
          await check(page, card);
          await closeAll(page);
        }
        expect(found).toEqual([]);
      });
    }

    test('landing, sign in and the first questions', async ({ page }) => {
      found.length = 0;
      await withPrefs(page, prefs);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await openFresh(page);
      await check(page, 'landing');
      await page.getByTestId('landing-signin').click();
      await expect(page.getByTestId('signin-email')).toBeVisible();
      await check(page, 'sign in');
      await closeAll(page);
      await startPlan(page);
      await check(page, 'goal');
      expect(found).toEqual([]);
    });
  });
}
