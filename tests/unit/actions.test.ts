// Actions validate before they write, stamp through the store, and hand back an undo for deletes.
import 'fake-indexeddb/auto';
import { beforeAll, expect, test, vi } from 'vitest';
import { db } from '$data/store.svelte';
import { addPhoto, changeProgram, clearSessionLog, deleteMeal, deleteSaved, findPeople, logReviewed, findProduct, forgetFood, listFriends, logAgain, logMeal, logProduct, logSaved, logSupplement, logWeight, programFrom, rememberFoods, removeSupplement, saveMeal, savePlan, saveProduct, saveProfile, saveProgram, saveAsMeal, saveSaved, saveSocial, saveSupplement, shareMeal, shareProduct, unshareMeal } from '$data/actions';
import { session } from '$data/session.svelte';
import { createMockServer, MOCK_CODE } from '../../dev/mock-backend';
import { createMockBackend } from '$data/backend/mock';
import { BackendError } from '$data/backend';
import type { Backend } from '$data/backend/types';
import { readFileSync } from 'node:fs';
import { foodKey, withMine, type Food } from '$core/tables/foods';
import foods from '$core/tables/foods.json';
import { KINDS, MILKS, PRESET_FOOD, perScoopOf, scoopOf, supplementItems } from '$core/supplements';
import { dayView, mealSource, planFor } from '$core/day';
import type { MealItem, Plan, Product, Session, Supplement } from '$core/records';
import { logSession, setGoalWeight } from '$data/actions';
import { ids } from '$core/records';
import { boardDays, trainWeeks } from '$core/workout';

beforeAll(() => db.open('actions-test'));
// a profile photo is redrawn on a canvas, which node has not: stand in with a marked JPEG, and refuse an empty file
vi.mock('$data/photo', async (actual) => ({
  ...(await actual<typeof import('$data/photo')>()),
  preparePhoto: async (b: Blob) => (b.size ? { photo: b, thumb: new Blob([new Uint8Array([255, 216, 255, 1])], { type: 'image/jpeg' }) } : Promise.reject(new Error('not an image'))),
  avatarPhoto: async (b: Blob) => (b.size ? new Blob([new Uint8Array([255, 216, 255, 0])], { type: 'image/jpeg' }) : Promise.reject(new Error('not an image'))),
}));

test('a write that fails its schema never reaches the store', () => {
  expect(() => logWeight('11/12/2026', 80)).toThrow();
  expect(() => logWeight('2026-11-12', 4000)).toThrow();
  expect(db.pending).toBe(0);
  logWeight('2026-11-12', 80.2);
  expect(db.get('weight', 'weight:2026-11-12')).toEqual({ date: '2026-11-12', kg: 80.2 });
  expect(db.pending).toBe(1);
});

test('a delete is a tombstone with an undo that brings the record back, newer', () => {
  const id = saveMeal({ date: '2026-11-12', at: '2026-11-12T12:00:00+07:00', title: 'Rice', method: 'quick', items: [{ name: 'Rice', kcal: 200, protein: 4, carbs: 44, fat: 0.4, source: 'manual' }] });
  const before = db.data.meal[id].updatedAt;
  const undo = deleteMeal(id);
  expect(db.get('meal', id)).toBeUndefined();
  expect(db.data.meal[id].deleted).toBe(true);
  undo();
  expect(db.get('meal', id)?.title).toBe('Rice');
  expect(db.data.meal[id].updatedAt).toBeGreaterThan(before);
});

test('a meal logs again with a fresh day and time; a saved meal counts a use, and its undo takes both back', () => {
  const items = [{ name: 'Oats', grams: 80, kcal: 303, protein: 10.5, carbs: 54, fat: 5.5, source: 'db' as const }];
  const again = logAgain('photographed', { date: '2026-11-10', at: '2026-11-10T01:00:00.000Z', title: 'Oats', method: 'photo', items, thumb: true }, '2026-11-12', '2026-11-12T02:00:00.000Z');
  // it shows the photo of the first one, and one made from it leads to that same photo
  expect(db.get('meal', again)).toEqual({ date: '2026-11-12', at: '2026-11-12T02:00:00.000Z', title: 'Oats', method: 'saved', items, pic: 'photographed' });
  expect(db.get('meal', logAgain(again, db.get('meal', again)!, '2026-11-13', '2026-11-13T02:00:00.000Z'))?.pic).toBe('photographed');

  const sid = saveSaved({ title: 'Breakfast', items, uses: 2, lastUsedAt: '2026-11-01T01:00:00.000Z' });
  const { id: made, undo } = logSaved(sid, '2026-11-12', '2026-11-12T03:00:00.000Z')!;
  const meal = db.data.meal[made];
  expect(meal.data.method).toBe('saved');
  expect(db.get('saved', sid)?.uses).toBe(3);
  undo();
  expect(db.get('meal', meal.id)).toBeUndefined();
  expect(db.get('saved', sid)).toEqual({ title: 'Breakfast', items, uses: 2, lastUsedAt: '2026-11-01T01:00:00.000Z' });
});

test('a photo stays for as long as something shows it: the meal it was taken for can go first', async () => {
  const items = [{ name: 'Toast', kcal: 160, protein: 5, carbs: 30, fat: 2, source: 'db' as const }];
  const first = saveMeal({ date: '2026-11-10', at: '2026-11-10T01:00:00.000Z', title: 'Toast', method: 'quick', items });
  expect(await addPhoto(first, new Blob([]))).toBe(false);
  expect(db.get('meal', first)?.thumb).toBeUndefined();
  expect(await addPhoto(first, new Blob(['x']))).toBe(true);
  expect(db.get('meal', first)?.thumb).toBe(true);
  const copy = logAgain(first, db.get('meal', first)!, '2026-11-12', '2026-11-12T01:00:00.000Z');
  const kept = saveAsMeal(db.get('meal', copy)!, 'Toast', first);
  // each one that goes asks for the photo to go; a sync round lets it, once nothing shows it
  deleteMeal(first);
  expect(db.thumbUsed(first), 'two still show it').toBe(true);
  deleteMeal(copy);
  expect(db.thumbUsed(first), 'the kept one still shows it').toBe(true);
  deleteSaved(kept);
  expect(db.thumbUsed(first)).toBe(false);
  expect(db.dropQueue().map((d) => d.id)).toContain(first);
});

test('a drawing picked for a name is worn by the next meal of that name, not by one already logged', () => {
  const meal = (at: string, mark?: string) => ({ date: at.slice(0, 10), at, title: 'Mum\'s special', method: 'quick' as const, items: [], ...(mark ? { mark } : {}) });
  const old = saveMeal(meal('2026-11-08T05:00:00.000Z'));
  saveMeal(meal('2026-11-09T05:00:00.000Z', 'soup'));
  expect(db.get('meal', saveMeal(meal('2026-11-10T05:00:00.000Z')))?.mark).toBe('soup');
  saveMeal({ ...db.get('meal', old)!, title: 'Mum\'s special' }, old);
  expect(db.get('meal', old)?.mark).toBeUndefined();
  const { id, undo } = logMeal(meal('2026-11-11T05:00:00.000Z', 'wok'));
  expect(db.get('meal', id)?.mark).toBe('wok');
  undo();
  expect(db.get('meal', id)).toBeUndefined();
});

test('a program change starts a plan today (R2: the target moves at once); the days before keep theirs, and undo takes it back', () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 11, 10)); // Wednesday 11 November, local
  const sessions: Session[] = [0, 2, 4, 5].map((weekday, i) => ({ key: `s${i}`, weekday, name: 'Strength', type: 'strength', minutes: 60, intensity: 'moderate' }));
  const plan: Plan = { effectiveFrom: '2026-11-01', goal: 'gain', ratePctPerWeek: 0.5, weightKg: 60, bmr: 1573.75, baseline: 1888.5, eeeByWeekday: [240, 0, 240, 0, 240, 240, 0], delta: 330, proteinG: 108, fatG: 66, flags: [], tdeeSource: 'formula', engineVersion: 1, source: 'onboarding' };
  saveProfile({ sex: 'male', birthYear: 2001, heightCm: 175, neat: 'seated', experience: 'beginner', units: 'metric', calorieMode: 'matched', checkinWeekday: 2, screening: { pregnant: false, medical: false, eatingDisorder: false, at: '' }, onboardedAt: '' });
  saveProgram({ name: '', sessions });
  savePlan(plan);
  const view = (date: string) => dayView({ plan: planFor(db.live('plan'), date)!, sex: 'male', mode: 'matched', date, sessions: db.get('program', 'program')!.sessions, logs: [], meals: [] });
  const before = ['2026-11-09', '2026-11-10', '2026-11-11'].map(view);

  // strength moves from Monday to Tuesday, from today
  const undo = changeProgram({ name: 'Mine', sessions: sessions.map((s) => (s.weekday === 0 ? { ...s, weekday: 1 } : s)) });
  expect(['2026-11-09', '2026-11-10'].map(view)).toEqual(before.slice(0, 2));
  expect(view('2026-11-11').target).toBe(before[2].target); // Wednesday trains in both, so today's target holds
  const next = planFor(db.live('plan'), '2026-11-11')!;
  expect(next).toMatchObject({ effectiveFrom: '2026-11-11', source: 'edit', eeeByWeekday: [0, 240, 240, 0, 240, 240, 0] });
  expect(planFor(db.live('plan'), '2026-11-10')?.source).toBe('onboarding'); // yesterday keeps its plan
  expect(view('2026-11-16').training).toBe(false); // the next Monday rests
  expect(view('2026-11-17').target).toBe(before[0].target); // and Tuesday trains

  undo();
  expect(db.get('program', 'program')).toEqual({ name: '', sessions });
  expect(planFor(db.live('plan'), '2026-11-12')?.source).toBe('onboarding');
  vi.useRealTimers();
});

test('a day with a session of its plan done keeps that plan when the program changes: the change starts tomorrow, and undo restores everything', () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 25, 10)); // a Wednesday
  const date = '2026-11-25', strength: Session = { key: 'wed', weekday: 2, name: 'Lower A', type: 'strength', minutes: 60, intensity: 'moderate' };
  const run: Session = { key: 'run', weekday: 2, name: 'Run', type: 'cardio', minutes: 60, intensity: 'hard' };
  for (const r of db.live('plan')) db.remove('plan', r.id);
  saveProgram({ name: 'Mine', sessions: [] });
  savePlan({ effectiveFrom: '2026-11-18', goal: 'gain', ratePctPerWeek: 0.5, weightKg: 60, bmr: 1573.75, baseline: 1888.5, eeeByWeekday: [0, 0, 0, 0, 0, 0, 0], delta: 330, proteinG: 108, fatG: 66, flags: [], tdeeSource: 'formula', engineVersion: 1, source: 'onboarding' });
  changeProgram({ name: 'Mine', sessions: [strength] });
  const day = (d: string) => dayView({ plan: planFor(db.live('plan'), d)!, sex: 'male', mode: 'matched', date: d, sessions: db.get('program', 'program')!.sessions, logs: db.live('slog').map((r) => r.data), meals: [] });
  const board = () => {
    const input = { plans: db.live('plan'), sessions: db.get('program', 'program')!.sessions, logs: db.live('slog').map((r) => r.data), today: date };
    return boardDays(trainWeeks(input, 1)[0], input.sessions, '2026-11-18').find((r) => r.date === date)!;
  };
  const all = () => JSON.stringify([db.get('program', 'program'), db.live('plan').map((r) => r.data), db.live('slog').map((r) => r.data)]);
  expect(programFrom()).toBe(date);
  logSession({ date, sessionKey: 'wed', status: 'done' });
  expect(programFrom()).toBe('2026-11-26');
  const target = day(date).target, before = all();

  // another program, with a session of its own on this weekday: it neither joins today nor moves today's target
  const undo = changeProgram({ name: 'Other', sessions: [run, { ...run, key: 'thu', weekday: 3 }] });
  expect(planFor(db.live('plan'), date)?.sessions?.map((s) => s.key)).toEqual(['wed']);
  expect(day(date)).toMatchObject({ target, sessions: [{ session: { name: 'Lower A' }, status: 'done' }] });
  expect(board()).toMatchObject({ items: [{ session: { key: 'wed' }, status: 'done' }], own: [{ key: 'run' }], later: true });
  expect(planFor(db.live('plan'), '2026-11-26')).toMatchObject({ effectiveFrom: '2026-11-26', source: 'edit' });
  expect(day('2026-11-26').target).toBeGreaterThan(target);
  expect(day('2026-12-02').sessions.map((s) => s.session.key)).toEqual(['run']);

  // a second change the same day replaces the first from tomorrow; both undone, all is as it was
  const again = changeProgram({ name: 'None', sessions: [] });
  expect(day(date).target).toBe(target);
  expect(day('2026-11-26').training).toBe(false);
  again();
  expect(day('2026-11-26').sessions.map((s) => s.session.key)).toEqual(['thu']);
  undo();
  expect(all()).toBe(before);
  expect(board()).toMatchObject({ items: [{ session: { key: 'wed' }, status: 'done' }], later: false });
  clearSessionLog(date, 'wed');
  vi.useRealTimers();
});

test('remembered nutrition: per 100 g under the table id or the normalised name, never a value no food has', () => {
  const padThai: MealItem = { name: 'Pad thai with shrimp', grams: 350, kcal: 600, protein: 24, carbs: 52.7, fat: 23.9, source: 'yours', foodId: 'pad-thai-shrimp' };
  const soup: MealItem = { name: 'Khao Soi, with chicken!', grams: 400, kcal: 600, protein: 30, carbs: 50, fat: 30, source: 'yours' };
  const typo: MealItem = { name: 'Butter', grams: 10, kcal: 1000, protein: 0, carbs: 0, fat: 10, source: 'yours', foodId: 'butter' };
  const lard: MealItem = { name: 'Lard', grams: 4.3, kcal: 39, protein: 0, carbs: 0, fat: 4.3, source: 'yours', foodId: 'lard' };
  const noGrams: MealItem = { name: 'Snack', kcal: 200, protein: 1, carbs: 30, fat: 8, source: 'yours' };
  rememberFoods([padThai, soup, typo, noGrams, lard]);
  expect(foodKey(soup)).toBe('name:khao soi with chicken');
  expect(foodKey({ name: '叉烧饭' })).toBe('name:叉烧饭');
  expect(db.get('food', 'pad-thai-shrimp')).toEqual({ name: 'Pad thai with shrimp', per100: { kcal: 171.43, protein: 6.86, carbs: 15.06, fat: 6.83 } });
  expect(withMine({ ...padThai, kcal: 1 }, db.get('food', 'pad-thai-shrimp')!.per100)).toMatchObject({ kcal: 600, protein: 24, carbs: 52.7, fat: 23.9 });
  expect(db.get('food', 'name:khao soi with chicken')?.per100.kcal).toBe(150);
  expect(db.get('food', 'butter')).toBeUndefined();
  expect(db.get('food', 'lard')?.per100.kcal).toBe(906.98); // a teaspoon of lard, past the 900 of pure fat
  expect(db.live('food')).toHaveLength(3);
  // applied at another weight, and back to the same numbers at the same weight
  const again = withMine({ ...padThai, kcal: 515, source: 'db' }, db.get('food', 'pad-thai-shrimp')!.per100);
  expect(again).toMatchObject({ kcal: 600, source: 'yours' });
  expect(withMine({ ...padThai, grams: 175 }, db.get('food', 'pad-thai-shrimp')!.per100).kcal).toBe(300);
  const undo = forgetFood('pad-thai-shrimp');
  expect(db.get('food', 'pad-thai-shrimp')).toBeUndefined();
  undo();
  expect(db.get('food', 'pad-thai-shrimp')).toBeDefined();
  // a meal's label: any estimate first, then Yours
  expect(mealSource([padThai, { ...padThai, source: 'db' }])).toBe('yours');
  expect(mealSource([padThai, { ...padThai, source: 'estimate' }])).toBe('estimate');
});

test('supplements: presets from the food table where USDA has them, the rest from the label', () => {
  const table = new Map((foods as Food[]).map((f) => [f.id, f]));
  const whey = table.get(PRESET_FOOD.whey!)!;
  const plant = table.get(PRESET_FOOD.plant!)!;
  expect([whey.source, plant.source]).toEqual([{ set: 'usda-sr-legacy', id: '173180' }, { set: 'usda-sr-legacy', id: '173181' }]);
  expect([scoopOf(whey), scoopOf(plant), scoopOf(undefined)]).toEqual([30, 45, 0]);
  expect(perScoopOf(whey, 30)).toEqual({ kcal: 106, protein: 23.4, carbs: 1.9, fat: 0.5 });
  expect(perScoopOf(undefined, 5)).toEqual({ kcal: 0, protein: 0, carbs: 0, fat: 0 });
  expect(KINDS.filter((k) => !PRESET_FOOD[k])).toEqual(['casein', 'gainer', 'creatine', 'other']);
  for (const m of MILKS) expect(table.get(m)?.tags).toContain('drink');
});

test('supplements: two scoops with milk become the day\'s items; the last amount and mix are kept, and undo puts them back', () => {
  const milk = (foods as Food[]).find((f) => f.id === 'milk-whole')!;
  const whey: Supplement = { name: 'Whey', kind: 'whey', scoopG: 32, perScoop: { kcal: 120, protein: 24, carbs: 3, fat: 1.5 }, lastScoops: 1 };
  expect(supplementItems('w', whey, 1.5, { food: milk, grams: 250 })).toEqual([
    { name: 'Whey', grams: 48, kcal: 180, protein: 36, carbs: 4.5, fat: 2.3, source: 'yours', supplementId: 'w', scoops: 1.5 },
    { name: 'Whole milk', grams: 250, kcal: 153, protein: 7.9, carbs: 12, fat: 8.1, source: 'db', foodId: 'milk-whole' },
  ]);
  // a scoop of unknown weight has no grams
  expect(supplementItems('c', { ...whey, scoopG: 0 }, 1)[0]).not.toHaveProperty('grams');

  const id = saveSupplement(whey);
  const { undo } = logSupplement(id, 2, { food: milk, grams: 300 }, '2026-11-12', '2026-11-12T00:30:00.000Z')!;
  const entry = db.live('meal').find((r) => r.data.method === 'supplement')!;
  expect(entry.data).toMatchObject({ date: '2026-11-12', title: 'Whey', items: [{ kcal: 240, protein: 48, scoops: 2, supplementId: id }, { foodId: 'milk-whole', grams: 300, kcal: 183 }] });
  expect(db.get('supplement', id)).toMatchObject({ lastScoops: 2, lastMix: { foodId: 'milk-whole', grams: 300 } });

  // corrected later: moved to the day and time given, water now, from the current label; the next start stays the
  // last logged
  saveSupplement({ ...db.get('supplement', id)!, perScoop: { ...whey.perScoop, kcal: 130 } }, id);
  const { undo: back } = logSupplement(id, 1, null, '2026-11-11', '2026-11-11T01:15:00.000Z', entry.id)!;
  expect(db.get('meal', entry.id)).toMatchObject({ date: '2026-11-11', at: '2026-11-11T01:15:00.000Z', items: [{ kcal: 130, scoops: 1 }] });
  expect(db.get('meal', entry.id)!.items).toHaveLength(1);
  expect(db.get('supplement', id)).toMatchObject({ lastScoops: 2, lastMix: { foodId: 'milk-whole', grams: 300 } });
  back();
  expect(db.get('meal', entry.id)).toMatchObject({ date: '2026-11-12' });
  expect(db.get('meal', entry.id)!.items).toHaveLength(2);
  saveSupplement({ ...db.get('supplement', id)!, perScoop: whey.perScoop }, id);

  undo();
  expect(db.get('meal', entry.id)).toBeUndefined();
  expect(db.get('supplement', id)).toEqual(whey);
  // removing it keeps what was logged; its undo brings it back
  const restore = removeSupplement(id);
  expect(db.get('supplement', id)).toBeUndefined();
  restore();
  expect(db.get('supplement', id)?.name).toBe('Whey');
  expect(logSupplement('gone', 1, null, '2026-11-12', '2026-11-12T00:30:00.000Z')).toBeNull();
  expect(() => saveSupplement({ ...whey, lastScoops: 0 })).toThrow();
});

test('products: the saved one first, then Open Food Facts; logging keeps it with the amount, and undo puts it back', async () => {
  const off = readFileSync('tests/fixtures/off/8850987101021.json', 'utf8');
  const fetch = vi.fn(async (url: string) => (url.includes('8850987101021') ? new Response(off) : url.includes('8851234567898') ? new Response(readFileSync('tests/fixtures/off/8851234567898.json', 'utf8')) : url.includes('0000000000000') ? new Response('', { status: 503 }) : new Response('{"status":0}', { status: 404 })));
  vi.stubGlobal('fetch', fetch);
  vi.stubGlobal('navigator', { onLine: true });
  try {
    const found = await findProduct('8850987101021');
    expect(found).toMatchObject({ kind: 'found', product: { source: 'off', servingG: 55, unit: 'g', serving: '55 g' } });
    expect(fetch.mock.calls[0][0]).toContain('/api/v2/product/8850987101021?fields=');
    expect(await findProduct('8850999220017')).toEqual({ kind: 'missing', code: '8850999220017' });
    expect(await findProduct('8851234567898')).toEqual({ kind: 'empty', code: '8851234567898', name: 'Green tea, honey lemon' });
    expect((await findProduct('0000000000000')).kind).toBe('failed');
    if (found.kind !== 'found') return;

    const { undo } = logProduct('8850987101021', found.product, 110, '2026-11-12', '2026-11-12T12:00:00+07:00');
    expect(db.get('product', '8850987101021')).toMatchObject({ lastG: 110, source: 'off' });
    const meal = db.live('meal').find((r) => r.data.method === 'barcode')!;
    expect(meal.data.items).toEqual([{ name: found.product.name, grams: 110, kcal: 520, protein: 10, carbs: 68, fat: 22, source: 'off', barcode: '8850987101021' }]);
    // the next scan finds it on the device, without asking Open Food Facts
    fetch.mockClear();
    expect(await findProduct('8850987101021')).toMatchObject({ kind: 'found', product: { lastG: 110 } });
    expect(fetch).not.toHaveBeenCalled();
    undo();
    expect(db.get('meal', meal.id)).toBeUndefined();
    expect(db.get('product', '8850987101021')?.lastG).toBe(110); // kept: it was not saved before, so nothing to put back

    // corrected in a meal, the product itself becomes the user's numbers
    rememberFoods([{ ...meal.data.items[0], kcal: 500 }]);
    expect(db.get('product', '8850987101021')).toMatchObject({ source: 'yours', per100: { kcal: 454.55 } });
    expect(db.get('food', foodKey(meal.data.items[0]))).toBeUndefined();
    // Use default values (F15, M9a) asks Open Food Facts past the user's product
    expect(await findProduct('8850987101021', true)).toMatchObject({ kind: 'found', product: { source: 'off', per100: { kcal: 472.73 } } });
  } finally {
    vi.unstubAllGlobals();
  }
});

test('products: a label confirmed is kept under its barcode and found offline', async () => {
  const p: Product = { name: 'Rice crackers', source: 'label', unit: 'g', per100: { kcal: 480, protein: 8, carbs: 72, fat: 18 }, servingG: 25, packG: 50 };
  saveProduct(p, '8850999220017');
  vi.stubGlobal('navigator', { onLine: false });
  try {
    expect(await findProduct('8850999220017')).toEqual({ kind: 'found', code: '8850999220017', product: p });
    expect(await findProduct('8851717040016')).toEqual({ kind: 'offline', code: '8851717040016' });
  } finally {
    vi.unstubAllGlobals();
  }
});

test('products (F22): a label added for everyone is found where Open Food Facts has nothing, after the user\'s own; it never replaces Open Food Facts; a bad row or an error is ignored', async () => {
  const server = createMockServer();
  const phone = async (email: string) => {
    const b = createMockBackend({ base: 'http://mock', fetch: (u, i) => server(new Request(u, i)), space: 'actions-barcodes' });
    await b.auth.sendEmailCode(email);
    await b.auth.verifyEmailCode(email, MOCK_CODE);
    return b;
  };
  const off = readFileSync('tests/fixtures/off/8850987101021.json', 'utf8');
  vi.stubGlobal('fetch', vi.fn(async (url: string) => (url.includes('8850000000031') ? new Response(off) : new Response('{"status":0}', { status: 404 }))));
  vi.stubGlobal('navigator', { onLine: true });
  const code = '8850000000017';
  const known = '8850000000031'; // Open Food Facts has it, and someone adds a label over it
  const crackers: Product = { name: 'Rice crackers', brand: 'Kobe', source: 'yours', unit: 'g', per100: { kcal: 480, protein: 8, carbs: 72, fat: 18 }, servingG: 25, lastG: 50 };
  try {
    session.backend = await phone('a@example.com');
    expect(await findProduct(code)).toEqual({ kind: 'missing', code });
    shareProduct(code, crackers);
    shareProduct(known, { ...crackers, name: 'Better crackers' });

    // another user finds it, as a label and without the first user's amount (review, 27 Nov: never over Open Food Facts)
    const b = await phone('b@example.com');
    session.backend = b;
    const { lastG: _, ...shared } = crackers;
    await vi.waitFor(async () => expect(await findProduct(code)).toEqual({ kind: 'found', code, product: { ...shared, source: 'label' } }));
    expect(await findProduct(known)).toMatchObject({ kind: 'found', product: { source: 'off' } });
    expect(await findProduct(known, true)).toMatchObject({ kind: 'found', product: { source: 'off' } });
    // the first label stays
    expect(await b.products.add(code, { ...crackers, name: 'Second' })).toBe(false);
    expect(await findProduct(code)).toMatchObject({ product: { name: 'Rice crackers' } });
    // the user's own product comes first
    saveProduct({ ...crackers, name: 'Mine' }, code);
    expect(await findProduct(code)).toMatchObject({ product: { name: 'Mine', source: 'yours' } });

    // a row that is not a product, a failing lookup and no backend at all: on to Open Food Facts, never a throw
    const other = '8850000000024';
    session.backend = { products: { get: async () => ({ name: '', per100: 5 }) } } as unknown as Backend;
    expect(await findProduct(other)).toEqual({ kind: 'missing', code: other });
    session.backend = { products: { get: async () => { throw new BackendError('server'); } } } as unknown as Backend;
    expect(await findProduct(other)).toEqual({ kind: 'missing', code: other });
    session.backend = null;
    expect(await findProduct(other)).toEqual({ kind: 'missing', code: other });
  } finally {
    vi.unstubAllGlobals();
    session.backend = null;
  }
});

test('social (S1): the profile saves through the store with its handle checked online; a meal shares rounded and unshares', async () => {
  const server = createMockServer();
  const backend = async (email: string) => {
    const b = createMockBackend({ base: 'http://mock', fetch: (u, i) => server(new Request(u, i)), space: 'actions-social' });
    await b.auth.sendEmailCode(email);
    await b.auth.verifyEmailCode(email, MOCK_CODE);
    return b;
  };
  const other = await backend('other@example.com');
  await other.push([{ collection: 'social', id: 'social', updatedAt: 1, data: { handle: 'taken_one', name: 'Other' } }]);
  session.backend = await backend('me@example.com');
  vi.stubGlobal('navigator', { onLine: true });
  try {
    expect(await saveSocial({ handle: ' @Taken_One', name: 'Me', showProgram: false })).toBe('taken');
    expect(db.get('social', 'social')).toBeUndefined();
    await expect(saveSocial({ handle: 'no spaces', name: 'Me', showProgram: false })).rejects.toThrow();
    const photo = new Blob([new Uint8Array([255, 216, 255])], { type: 'image/jpeg' });
    expect(await saveSocial({ handle: '@Nan_Eats', name: ' Nan ', showProgram: true }, photo)).toBe('ok');
    const mine = db.get('social', 'social')!;
    expect(mine).toEqual({ handle: 'nan_eats', name: 'Nan', showProgram: true, photo: expect.stringMatching(/^avatar-[0-9a-f-]{36}$/) });
    // redrawn, not the file as picked, and queued to upload with the thumbnails
    expect([...new Uint8Array(await (await db.thumb(mine.photo!))!.arrayBuffer())]).toEqual([255, 216, 255, 0]);
    expect(await saveSocial({ handle: 'nan_eats', name: 'Nan', showProgram: true }, new Blob([]))).toBe('bad_request');
    expect(db.get('social', 'social')?.photo).toBe(mine.photo);
    expect(await findPeople('  ')).toEqual({ ok: true, value: [] });
    expect(await findPeople('@TAKEN')).toMatchObject({ ok: true, value: [{ handle: 'taken_one', name: 'Other', photo: null }] });

    // offline: the name, the photo and the switch save; a new handle and anything about friends cannot
    vi.stubGlobal('navigator', { onLine: false });
    expect(await saveSocial({ handle: 'nan_eats', name: 'Nan T', showProgram: false })).toBe('ok');
    expect(db.get('social', 'social')).toEqual({ handle: 'nan_eats', name: 'Nan T', photo: mine.photo });
    expect(await saveSocial({ handle: 'nan_t', name: 'Nan T', showProgram: false }, null)).toBe('offline');
    expect(await saveSocial({ handle: 'nan_eats', name: 'Nan T', showProgram: false }, null)).toBe('ok');
    expect(db.get('social', 'social')).toEqual({ handle: 'nan_eats', name: 'Nan T' });
    expect(db.dropQueue().map((d) => d.id)).toContain(mine.photo); // the removed picture leaves storage
    expect(await listFriends()).toEqual({ ok: false, error: 'offline' });
  } finally {
    vi.unstubAllGlobals();
    session.backend = null;
  }
  expect(await listFriends()).toEqual({ ok: false, error: 'auth' });

  const meal = { date: '2026-11-12', at: '2026-11-12T05:30:00.000Z', title: 'Khao man kai', method: 'photo' as const, items: [{ name: 'Khao man kai', grams: 350, kcal: 596, protein: 25.3, carbs: 70.2, fat: 23.1, source: 'db' as const }] };
  const id = saveMeal({ ...meal, thumb: true });
  expect(shareMeal(id, { lat: 13.76508, lng: 100.53853 })).toBe(true);
  expect(db.get('meal', id)?.share).toEqual({ lat: 13.765, lng: 100.539 });
  unshareMeal(id);
  expect(db.get('meal', id)).toEqual({ ...meal, thumb: true });
  expect(shareMeal(saveMeal(meal), { lat: 13.76508, lng: 100.53853 })).toBe(false); // no photo, nothing to pin
  // straight from the review sheet, with its photo
  await logReviewed(meal, new Blob([new Uint8Array([255, 216, 255])], { type: 'image/jpeg' }), { lat: -12.04663, lng: -77.02843 });
  expect(db.live('meal').find((r) => r.data.share?.lat === -12.047)?.data).toEqual({ ...meal, thumb: true, share: { lat: -12.047, lng: -77.028 } });
  await logReviewed({ ...meal, title: 'Described' }, null, { lat: 1, lng: 1 });
  expect(db.live('meal').find((r) => r.data.title === 'Described')?.data.share).toBeUndefined();
});

test('a deleted meal\'s thumbnail leaves the phone and storage once Undo has had its time; an undone delete keeps it', async () => {
  const server = createMockServer();
  const b = createMockBackend({ base: 'http://mock', fetch: (u, i) => server(new Request(u, i)), space: 'actions-drop' });
  await b.auth.sendEmailCode('drop@example.com');
  await b.auth.verifyEmailCode('drop@example.com', MOCK_CODE);
  const { Sync } = await import('$data/sync.svelte');
  const engine = new Sync(db);
  vi.stubGlobal('navigator', { onLine: true });
  const jpeg = new Blob([new Uint8Array([255, 216, 255, 9])], { type: 'image/jpeg' });
  const meal = (title: string) => saveMeal({ date: '2026-11-12', at: '2026-11-12T05:30:00.000Z', title, method: 'photo', thumb: true, items: [{ name: title, kcal: 300, protein: 10, carbs: 40, fat: 10, source: 'estimate' }] });
  try {
    engine.start(b);
    const gone = meal('Gone');
    const kept = meal('Kept');
    await db.saveThumb(gone, jpeg);
    await db.saveThumb(kept, jpeg);
    await engine.run();
    expect(await b.getThumb(gone)).not.toBeNull();
    deleteMeal(gone);
    deleteMeal(kept)();
    await engine.run();
    expect(await b.getThumb(gone)).not.toBeNull(); // Undo could still bring it back
    vi.setSystemTime(Date.now() + 301_000);
    await engine.run();
    expect(await b.getThumb(gone)).toBeNull();
    expect(await db.thumb(gone)).toBeUndefined();
    expect(await b.getThumb(kept)).not.toBeNull();
    expect(await db.thumb(kept)).toBeDefined();
    expect(db.dropQueue()).toEqual([]);
  } finally {
    engine.stop();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

test('a plain Done keeps the sets logged that day, and Skipped clears them', () => {
  const workout = { startedAt: '2026-11-11T08:00:00.000Z', seconds: 1800, lifts: [{ exerciseId: 'squat', sets: [{ kg: 100, reps: 5 }] }] };
  const day = { date: '2026-11-11', sessionKey: 'keep-sets' };
  const id = ids.slog(day.date, day.sessionKey);
  logSession({ ...day, status: 'done', workout });
  logSession({ ...day, status: 'done' });
  expect(db.get('slog', id)?.workout).toEqual(workout);
  logSession({ ...day, status: 'skipped' });
  expect(db.get('slog', id)?.workout).toBeUndefined();
});

test('an activity marked done again stays the activity it was', () => {
  const day = { date: '2026-11-11', sessionKey: 'xwalk' }, extra: Session = { key: 'xwalk', weekday: 2, name: 'Walk', type: 'walk', minutes: 30, intensity: 'light' };
  logSession({ ...day, status: 'done', extra });
  logSession({ ...day, status: 'done' });
  expect(db.get('slog', ids.slog(day.date, day.sessionKey))?.extra).toEqual(extra);
  clearSessionLog(day.date, day.sessionKey)();
  expect(db.get('slog', ids.slog(day.date, day.sessionKey))?.extra).toEqual(extra);
  clearSessionLog(day.date, day.sessionKey);
});

test('a goal weight is kept through a plan that waits for tomorrow, and stays off a plan with another goal', () => {
  const today = planFor(db.live('plan'), '2026-12-01')!, made = [savePlan({ ...today, goal: 'gain', effectiveFrom: '2026-12-01' })];
  made.push(savePlan({ ...today, goal: 'gain', effectiveFrom: '2026-12-02', source: 'checkin' }));
  const at = (d: string) => planFor(db.live('plan'), d)?.goalWeightKg;
  setGoalWeight('2026-12-02', 70);
  expect([at('2026-12-01'), at('2026-12-02')]).toEqual([70, 70]);
  setGoalWeight('2026-12-02', null);
  expect([at('2026-12-01'), at('2026-12-02')]).toEqual([undefined, undefined]);
  made.push(savePlan({ ...today, goal: 'lose', effectiveFrom: '2026-12-03' }));
  setGoalWeight('2026-12-03', 55);
  expect([at('2026-12-02'), at('2026-12-03')]).toEqual([undefined, 55]);
  made.forEach((id) => db.remove('plan', id));
});

test("a program change also reaches a plan already waiting for a later day, keeping that plan's own numbers", () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 17, 10)); // Tuesday 17 November, local
  const sessions: Session[] = [0, 2, 4].map((weekday, i) => ({ key: `w${i}`, weekday, name: 'Strength', type: 'strength', minutes: 60, intensity: 'moderate' }));
  saveProgram({ name: '', sessions });
  const base = planFor(db.live('plan'), '2026-11-17')!;
  // a check-in accepted today waits for tomorrow, with its own baseline
  savePlan({ ...base, effectiveFrom: '2026-11-18', baseline: base.baseline + 100, source: 'checkin', sessions: sessions.map(({ exercises: _, ...s }) => s) });
  const undo = changeProgram({ name: 'Mine', sessions: [...sessions, { key: 'w3', weekday: 5, name: 'Strength', type: 'strength', minutes: 60, intensity: 'moderate' }] });
  const todayPlan = planFor(db.live('plan'), '2026-11-17')!;
  const tomorrow = planFor(db.live('plan'), '2026-11-18')!;
  expect(todayPlan).toMatchObject({ effectiveFrom: '2026-11-17', source: 'edit' });
  expect(todayPlan.eeeByWeekday[5]).toBeGreaterThan(0); // Saturday trains from today
  expect(tomorrow).toMatchObject({ effectiveFrom: '2026-11-18', source: 'edit', baseline: base.baseline + 100 }); // the check-in's numbers kept
  expect(tomorrow.eeeByWeekday[5]).toBeGreaterThan(0); // and the new program with them
  undo();
  expect(planFor(db.live('plan'), '2026-11-18')?.source).toBe('checkin');
  vi.useRealTimers();
});
