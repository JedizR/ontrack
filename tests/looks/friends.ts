import type { Look } from '../../scripts/look.ts';
import { readFileSync } from 'node:fs';
import { open, TODAY, withPrefs } from '../e2e/helpers.ts';
import { befriend, flush, openFriends, person, quietTiles, scene, shareAt } from '../e2e/social.ts';

/** The friends place with friends in it, its map, its cards. LOOK_NEW=1: the first visit and an empty table. LOOK_TABLE=<friends>: a table about to be full. LOOK_XL=1: the largest text. */
const look: Look = async ({ page, shot }) => {
  const wait = (ms = 900) => page.waitForTimeout(ms), close = async () => { await page.getByTestId('card-close').last().click(); await wait(600); };
  await withPrefs(page, { badges: ['photo', 7] });
  if (process.env.LOOK_XL) await withPrefs(page, { fontSize: 'xl' });
  if (process.env.LOOK_NEW) {
    await open(page);
    await openFriends(page);
    await wait(1500);
    await shot('first visit');
    await page.getByTestId('friends-setup-open').click();
    await wait();
    await shot('profile');
    await page.getByTestId('profile-name').fill('Nan');
    await page.getByTestId('profile-handle').fill('nan_eats');
    await wait();
    await page.getByTestId('profile-save').click();
    await wait(1500);
    await shot('alone');
    await page.getByTestId('seat-add').click();
    await wait();
    await shot('add');
    return;
  }
  if (process.env.LOOK_TABLE) {
    // your meal is logged and not shared; sharing it fills the last place
    const at = `${TODAY}T07:50:00+07:00`, meal = (updatedAt: number, share?: object) => ({ collection: 'meal', id: 'n1', updatedAt, data: { date: TODAY, at: new Date(at).toISOString(), title: 'Oats and banana', method: 'photo', thumb: true, ...share, items: [{ name: 'Oats', grams: 80, kcal: 303, protein: 10, carbs: 54, fat: 5, source: 'db' }] } });
    await quietTiles(page);
    const s = (await open(page, '/', [{ collection: 'social', id: 'social', updatedAt: 1, data: { handle: 'nan_eats', name: 'Nan' } }, meal(1)]))!;
    const nan = await person(page, s, 'me@example.com', null);
    await page.request.put('/__mock/thumb/n1', { headers: nan.headers, data: readFileSync('tests/fixtures/krapao.jpg') });
    const names = ['Rin', 'Kai', 'Mai', 'Ploy', 'Tee', 'Boss', 'Fah', 'Gun'].slice(0, Number(process.env.LOOK_TABLE));
    for (const [i, name] of names.entries()) {
      const who = await person(page, s, `${name}@example.com`, { handle: name.toLowerCase().padEnd(3, 'x'), name });
      await befriend(page, nan, who);
      await shareAt(page, who, { id: `f${i}`, title: 'Som tam', kcal: 300, lat: 13.7, lng: 100.5, time: `0${i}:10`, hue: 40 * i });
    }
    await openFriends(page);
    await wait(2000);
    await shot('share yours');
    await page.getByTestId('seat-me').locator('button').click();
    await wait(1000);
    await shot('share');
    await page.getByTestId('table-share-switch').click();
    await wait();
    await shot('where');
    await close();
    await page.request.post('/__mock/push', { headers: nan.headers, data: { records: [meal(Date.now() + 1e9, { share: { lat: 13.7, lng: 100.5 } })] } });
    await flush(page);
    await wait(250);
    await shot('full, at once');
    await wait(1200);
    await shot('full');
    return;
  }
  await scene(page);
  await openFriends(page);
  await wait(1500);
  await shot('friends');
  await page.getByTestId('show-days').click();
  await wait();
  await page.getByTestId('board').scrollIntoViewIfNeeded();
  await shot('week');
  await page.getByTestId('add-friend').scrollIntoViewIfNeeded();
  await wait(300);
  await shot('people');
  await page.getByTestId('friend').last().click();
  await wait();
  await shot('friend');
  await page.getByTestId('friend-remove').click();
  await wait();
  await shot('remove');
  await close();
  await close();
  await page.getByTestId('open-map').click();
  await wait(3500);
  await shot('map');
  await page.getByTestId('pin').last().click();
  await wait();
  await shot('pin');
  await close();
  await page.getByTestId('map-locate').click();
  await wait();
  await shot('locate');
  await page.getByTestId('card-close').last().click();
  await wait(600);
  await page.getByTestId('add-friend').click();
  await page.getByTestId('friend-search').fill('ka');
  await wait();
  await shot('search');
};
export default look;
