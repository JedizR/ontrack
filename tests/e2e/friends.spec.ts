// Friends on the mock backend: two people on two phones in one space, the first visit, the board and the map.
import { expect, test, type Browser, type Page } from '@playwright/test';
import { EMAIL, open, seedAccount, space, TODAY, withPrefs } from './helpers';
import { befriend, flush, openFriends, openMap, person, quietTiles, shareAt, showDays } from './social';

const BANGKOK = { latitude: 13.74662, longitude: 100.53932 };
const PROGRAM = { collection: 'program', id: 'program', updatedAt: 2, data: { name: 'Upper lower', sessions: [{ key: 'u1', weekday: 0, name: 'Upper A', type: 'strength', minutes: 60, intensity: 'moderate' }] } };
const NAN = { collection: 'social', id: 'social', updatedAt: 1, data: { handle: 'nan_eats', name: 'Nan' } };
const lunch = { collection: 'meal', id: 'n1', updatedAt: 1, data: { date: TODAY, at: `${TODAY}T01:10:00.000Z`, title: 'Pad kra pao', method: 'photo', thumb: true, items: [{ name: 'Pad kra pao', grams: 350, kcal: 752, protein: 32, carbs: 70, fat: 18, source: 'db' }] } };

/** Someone else's phone in the same space, signed in, on Today. */
async function phone(browser: Browser, s: string, email: string, options = {}) {
  const page = await (await browser.newContext({ ...test.info().project.use, ...options })).newPage();
  await quietTiles(page);
  await withPrefs(page, { badges: ['photo', 7], locationOk: true });
  await page.clock.setFixedTime(new Date(`${TODAY}T10:00:00+07:00`));
  await seedAccount(page, { space: s, email, onboarded: false });
  await page.goto('/');
  await expect(page.getByTestId('dock')).toBeVisible({ timeout: 15_000 });
  return page;
}
const toast = (page: Page, text: string) => expect(page.getByTestId('toast').filter({ hasText: text })).toBeVisible();
const close = (page: Page, card: string) => page.getByTestId(`${card}-host`).getByTestId('card-close').click();
/** the tab comes back: the app asks for news */
const wake = (page: Page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

test('two friends: ask, accept, fill the table, look, stop sharing, remove', { tag: '@smoke' }, async ({ browser }) => {
  test.slow();
  const s = space('friends');
  const setup = await browser.newPage();
  const n = await person(setup, s, EMAIL, NAN.data, [lunch]);
  await setup.request.put('/__mock/thumb/n1', { headers: n.headers, data: Buffer.from('/9j/', 'base64') });
  const r = await person(setup, s, 'rin@example.com', { handle: 'rin', name: 'Rin', showProgram: true }, [PROGRAM]);
  await shareAt(setup, r, { id: 'r1', title: 'Khao man kai', kcal: 596, lat: 13.744, lng: 100.53, time: '08:40' });
  const nan = await phone(browser, s, EMAIL, { geolocation: BANGKOK, permissions: ['geolocation'] });
  const rin = await phone(browser, s, 'rin@example.com');

  await openFriends(nan);
  await expect(nan.getByTestId('table-count')).toHaveText('Add a friend to fill a place');
  await nan.getByTestId('seat-add').click();
  await nan.getByTestId('friend-search').fill('@Ri');
  await nan.getByTestId('person').getByTestId('person-add').click();
  await toast(nan, 'Request sent to Rin');
  await expect(nan.getByTestId('person')).toContainText('Requested');
  await close(nan, 'add-friend-card');
  await expect(nan.getByTestId('sent')).toContainText('Rin');

  // the request reaches Rin's open app as a dot
  await wake(rin);
  await expect(rin.getByTestId('friends-badge')).toBeVisible();
  await openFriends(rin);
  await expect(rin.getByTestId('request')).toContainText(/@nan_eats\s*Wants to be friends/);
  await rin.getByTestId('request-accept').click();
  await toast(rin, 'You and Nan are friends');
  await expect(rin.getByTestId('request')).toHaveCount(0);
  await expect(rin.getByRole('img', { name: 'Nan, nothing shared yet today' })).toBeVisible();

  // Nan's own plate is one switch away from the table, and fills it
  await wake(nan);
  await expect(nan.getByTestId('table-count')).toContainText('1 of 2');
  await nan.getByRole('button', { name: 'Share Pad kra pao with friends' }).click();
  await nan.getByTestId('table-share-switch').click();
  await toast(nan, 'Shared with friends');
  await expect(nan.getByTestId('table-count')).toHaveText('Full table');
  await flush(nan);

  await wake(rin);
  await expect(rin.getByTestId('table-count')).toHaveText('Full table');
  await rin.getByRole('button', { name: 'Nan, Pad kra pao' }).click();
  const pin = rin.getByTestId('pin-card');
  await expect(pin.getByTestId('pin-who')).toContainText(/Nan\s*Today, 08:10/);
  await expect(pin.getByTestId('pin-nutrition')).toContainText('752 kcal');
  await expect(pin.getByTestId('pin-unshare')).toHaveCount(0);
  await close(rin, 'pin-card');

  // Rin's page, for Nan: the program Rin shows, and nothing about weight
  await nan.getByTestId('friend').click();
  const card = nan.getByTestId('friend-card');
  await expect(card.getByTestId('friend-session')).toContainText(/Monday\s*Upper A\W+Strength\W+60 min/);
  await expect(card.getByTestId('friend-photos').getByRole('button')).toHaveCount(1);
  await expect(card).not.toContainText('kg');
  await close(nan, 'friend-card');

  // off the table again, with Undo
  await nan.getByRole('button', { name: 'You, Pad kra pao' }).click();
  await nan.getByTestId('pin-unshare').click();
  await toast(nan, 'No longer shared');
  await expect(nan.getByTestId('table-count')).toContainText('1 of 2');
  await nan.getByTestId('toast-action').click();
  await expect(nan.getByTestId('table-count')).toHaveText('Full table');

  await rin.getByTestId('friend').click();
  await rin.getByTestId('friend-remove').click();
  await rin.getByTestId('friend-remove-confirm').click();
  await toast(rin, 'Nan removed');
  await expect(rin.getByTestId('friend-card')).toHaveCount(0);
  await expect(rin.getByTestId('friend')).toHaveCount(0);
  await wake(nan);
  await expect(nan.getByTestId('friend')).toHaveCount(0);
});

test("the first visit, from a friend's link: a name and a username, then the friend is there to add", async ({ page }) => {
  const s = await open(page);
  await person(page, s!, 'rin@example.com', { handle: 'rin', name: 'Rin' });
  await page.goto('/?friend=rin');
  await expect(page).toHaveURL('/');
  // the link opens the place by itself
  await expect(page.getByTestId('friends-setup')).toContainText('then add @rin', { timeout: 15_000 });
  await page.getByTestId('friends-setup-open').click();

  const note = page.getByTestId('profile-note'), handle = page.getByTestId('profile-handle');
  await expect(page.getByTestId('profile-program')).toHaveAttribute('aria-checked', 'false');
  await expect(page.getByTestId('profile-save')).toBeDisabled();
  await page.getByTestId('profile-name').fill('Nan');
  await handle.fill('Rin');
  await expect(note).toHaveText('That username is taken. Try another.');
  await handle.fill('nan eats');
  await expect(note).toHaveText('Use letters, numbers and underscores only.');
  await handle.fill('@Nan_Eats');
  await expect(note).toHaveText('Available');
  await page.getByTestId('profile-photo-input').setInputFiles('tests/fixtures/meal.jpg');
  await expect(page.getByTestId('profile-preview')).toBeVisible();
  await page.getByTestId('profile-save').click();

  await expect(page.getByTestId('friend-search')).toHaveValue('rin');
  await page.getByTestId('person-add').click();
  await toast(page, 'Request sent to Rin');
  await close(page, 'add-friend-card');
  await expect(page.getByTestId('people-me')).toContainText('@nan_eats');
  await expect(page.getByTestId('friends-badge')).toHaveCount(0);
  // an empty place of your own opens the camera
  await page.getByRole('button', { name: 'Take a photo of your meal for the table' }).click();
  await expect(page.getByTestId('add-card')).toBeVisible();
});

test('the board: off until you turn it on, dates only, and it follows your days', async ({ page }) => {
  const s = await open(page, '/', [NAN]);
  const nan = await person(page, s!, EMAIL, null), rin = await person(page, s!, 'rin@example.com', { handle: 'rin', name: 'Rin' });
  await befriend(page, nan, rin);
  await showDays(page, rin, ['2026-11-07', '2026-11-08', '2026-11-10']); // the 7th is last week's
  const seen = async () => ((await (await page.request.post('/__mock/social/weeks', { headers: rin.headers, data: {} })).json()) as { weeks: Record<string, string[]> }).weeks[nan.userId];
  await openFriends(page);
  await expect(page.getByTestId('show-days')).toHaveAttribute('aria-checked', 'false');
  await expect(page.getByTestId('board-row')).toHaveCount(0);
  expect(await seen()).toBeUndefined();

  await page.getByTestId('show-days').click();
  await expect(page.getByTestId('board-row')).toHaveCount(2);
  await expect(page.getByRole('listitem', { name: 'Rin, 2 days logged' })).toBeVisible();
  await expect.poll(seen).toEqual([]);

  // the first meal of a day adds it, the last one gone takes it away
  const app = (f: string) => page.evaluate(`(() => { const { actions } = window.ontrack; ${f} })()`);
  const meal = (id: string, date: string) => `actions.saveMeal({ date: '${date}', at: '${date}T03:00:00.000Z', title: 'Rice', method: 'quick', items: [{ name: 'Rice', kcal: 200, protein: 4, carbs: 45, fat: 0, source: 'manual' }] }, '${id}');`;
  await app(meal('a', TODAY) + meal('b', TODAY) + meal('c', '2026-11-09') + meal('d', '2026-11-01'));
  await expect.poll(seen).toEqual(['2026-11-09', TODAY]);
  await expect(page.getByRole('listitem', { name: 'You, 2 days logged' })).toBeVisible();
  await app("actions.deleteMeal('a'); actions.deleteMeal('c');");
  await expect.poll(seen).toEqual([TODAY]);

  await page.getByTestId('show-days').click();
  await expect(page.getByTestId('board-row')).toHaveCount(0);
  await expect.poll(seen).toBeUndefined();

  // a database without the table: no board, and the rest as it was
  await page.route('**/__mock/social/weeks', (r) => r.fulfill({ json: { ok: true, weeks: null } }));
  await page.reload();
  await openFriends(page);
  await expect(page.getByTestId('friend')).toContainText('Rin');
  await expect(page.getByTestId('board')).toHaveCount(0);
});

test('the map: pins group and page; no photo, no place, no connection and no WebGL each say so', async ({ page, browser }) => {
  test.slow(); // four phones, one after another
  await quietTiles(page);
  const s = await open(page, '/', [NAN]);
  const nan = await person(page, s!, EMAIL, null), rin = await person(page, s!, 'rin@example.com', { handle: 'rin', name: 'Rin' });
  await befriend(page, nan, rin);
  await openMap(page);
  await expect(page.getByTestId('map-message')).toContainText('Meals you and your friends share show here.');
  await shareAt(page, rin, { id: 'r1', title: 'Khao man kai', kcal: 596, lat: 13.744, lng: 100.53, time: '12:40' });
  await shareAt(page, rin, { id: 'r2', title: 'Som tam', kcal: 180, lat: 13.744, lng: 100.53, time: '18:10', date: '2026-11-10' });
  await shareAt(page, rin, { id: 'r3', title: 'Pad see ew', kcal: 680, lat: 13.744, lng: 100.531, time: '08:00', date: '2026-11-02', photo: false });
  await page.getByTestId('map-fit').click();
  await expect(page.getByTestId('pin')).toHaveAttribute('aria-label', 'Rin, Khao man kai, and 2 more');
  await expect(page.locator('.maplibregl-ctrl-attrib')).toContainText('OpenStreetMap');
  await page.getByTestId('pin').click();
  const pin = page.getByTestId('pin-card');
  await expect(pin.getByTestId('pin-page')).toHaveText('1 of 3');
  await pin.getByTestId('pin-next').click();
  await expect(pin.getByTestId('pin-who')).toContainText('Yesterday, 18:10');
  await pin.getByTestId('pin-next').click();
  await expect(pin.getByTestId('pin-who')).toContainText('Nov 2, 08:00');
  await expect(pin.getByTestId('shared-photo-coming')).toHaveText('The photo is on its way');
  await page.keyboard.press('Escape');

  // one sentence before the phone is asked where it is; a refusal says how to allow it
  await page.getByTestId('map-locate').click();
  await expect(page.getByTestId('map-message')).toContainText('It is not sent or kept.');
  await page.getByRole('button', { name: 'Not now' }).click();
  await expect(page.getByTestId('map-message')).toHaveCount(0);
  await page.getByTestId('map-locate').click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByTestId('map-message')).toContainText('Location is off for Ontrack.');

  await page.getByTestId('food-map-host').getByTestId('card-close').click();
  await expect(page.getByTestId('food-map')).toHaveCount(0);
  await page.context().setOffline(true);
  await page.getByTestId('open-map').click();
  await expect(page.getByTestId('map-message')).toHaveText('The map needs a connection.');
  await page.context().setOffline(false);
  await expect(page.getByTestId('pin')).toBeVisible({ timeout: 15_000 }); // back on its own

  const np = await phone(browser, s!, EMAIL);
  await np.evaluate(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await openMap(np);
  await expect(np.getByTestId('map-message')).toHaveText('This browser cannot draw the map.');
});
