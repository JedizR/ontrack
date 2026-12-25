// A plate being read: what goes again by itself, what waits for a tap (each try counts against the day), and whose it is.
import 'fake-indexeddb/auto';
import { beforeAll, beforeEach, expect, test, vi } from 'vitest';
import type { Meal } from '$core/records';

const answer = vi.fn();
vi.mock('$data/actions', async (actual) => ({ ...(await actual<typeof import('$data/actions')>()), analyzeMeal: answer }));
vi.stubGlobal('addEventListener', () => undefined);
const { db } = await import('$data/store.svelte');
const { reads } = await import('$data/reads.svelte');
const { deleteMeal, saveMeal } = await import('$data/actions');

const DAY = '2026-11-12', AT = '2026-11-12T12:00:00+07:00';
const rice = (kcal: number) => ({ ok: true, analysis: { title: 'Rice', items: [{ name: 'Rice', grams: 100, kcal, protein: 3, carbs: 28, fat: 0, source: 'estimate', confidence: 'high' }], model: 'm', raw: {} } });
const meals = () => db.live('meal').map((r) => r.data as Meal);
/** the app closes and opens again */
const reopen = async () => { reads.clear(); await reads.resume(); };

beforeAll(() => db.open('reads-test'));
beforeEach(async () => { for (const r of [...reads.list]) reads.drop(r.id); reads.clear(); answer.mockReset(); for (const k of await db.kept<{ id: string }>()) await db.unkeep(k.id); });

test('a plate read while offline goes again at the next start, and becomes the meal', async () => {
  answer.mockResolvedValueOnce({ ok: false, error: 'offline' });
  await reads.text('rice', DAY, AT);
  await vi.waitFor(() => expect(reads.list[0].state).toBe('offline'));
  expect(reads.waiting).toBe(1);
  answer.mockResolvedValueOnce(rice(130));
  await reopen();
  await vi.waitFor(() => expect(meals().at(-1)?.items[0].kcal).toBe(130));
  await vi.waitFor(() => expect(reads.list).toEqual([]));
});

test('one the reader answered about waits for a tap: opening the app never spends a reading', async () => {
  answer.mockResolvedValue({ ok: false, error: 'not_food' });
  await reads.text('a cat', DAY, AT);
  await vi.waitFor(() => expect(reads.list[0].state).toBe('not_food'));
  await reopen();
  expect(reads.list.map((r) => r.state)).toEqual(['not_food']);
  expect(answer).toHaveBeenCalledTimes(1);
  expect(reads.waiting).toBe(0);
});

test('an answer that comes after the plate was taken off, or the account changed, logs nothing', async () => {
  const before = meals().length;
  for (const away of [() => reads.drop(reads.list[0].id), () => reads.clear()]) {
    let land = (_: unknown) => {};
    answer.mockReturnValueOnce(new Promise((r) => (land = r)));
    await reads.text('rice', DAY, AT);
    await vi.waitFor(() => expect(answer).toHaveBeenCalled());
    away();
    land(rice(1));
    await new Promise((r) => setTimeout(r, 20));
  }
  expect(meals()).toHaveLength(before);
});

test('a correction lands on the meal as it is now, and never brings back a deleted one', async () => {
  const id = saveMeal({ date: DAY, at: AT, title: 'Rice', method: 'text', items: [] as never[] } as unknown as Meal);
  reads.extra.set(id, { alts: {}, text: 'rice' });
  answer.mockImplementationOnce(async () => { saveMeal({ ...db.get('meal', id)!, at: '2026-11-12T13:00:00+07:00' }, id); return rice(200); });
  expect(await reads.fix(id, 'more')).toBeNull();
  expect(db.get('meal', id)).toMatchObject({ at: '2026-11-12T13:00:00+07:00', items: [{ kcal: 200 }] });
  answer.mockImplementationOnce(async () => { deleteMeal(id); return rice(300); });
  await reads.fix(id, 'less');
  expect(db.get('meal', id)).toBeUndefined();
});

test('any meal can be read again, at as much of the plate as was eaten, and what was typed stays', async () => {
  const id = saveMeal({ date: DAY, at: AT, title: 'Rice', method: 'photo', part: 0.5, items: [{ name: 'White rice', grams: 80, kcal: 100, protein: 2, carbs: 22, fat: 0, source: 'db' }] } as Meal);
  answer.mockClear();
  answer.mockResolvedValueOnce(rice(300));
  expect(await reads.fix(id, 'It was brown rice')).toBeNull();
  // the app was closed since: its foods, at the whole plate, say what it was
  expect((answer.mock.calls[0] as unknown as [{ kind: string; text: string }])[0]).toMatchObject({ kind: 'text', text: 'White rice 160 g. Correction: It was brown rice' });
  expect(db.get('meal', id)).toMatchObject({ part: 0.5, items: [{ kcal: 150 }] });
  expect(reads.extra.get(id)?.note).toBe('It was brown rice');
});

test('taken off by a stray swipe, a plate comes back with Undo: the one still being read lands once, a failed one still says so', async () => {
  let land = (_: unknown) => {};
  answer.mockReturnValueOnce(new Promise((r) => (land = r)));
  await reads.text('rice', DAY, AT);
  await vi.waitFor(() => expect(answer).toHaveBeenCalled());
  const before = meals().length;
  reads.drop(reads.list[0].id)();
  land(rice(140));
  await vi.waitFor(() => expect(meals()).toHaveLength(before + 1));
  await vi.waitFor(() => expect(reads.list).toEqual([]));
  expect(answer).toHaveBeenCalledTimes(1);

  answer.mockResolvedValueOnce({ ok: false, error: 'timeout' });
  await reads.text('rice', DAY, AT);
  await vi.waitFor(() => expect(reads.list[0].state).toBe('timeout'));
  reads.drop(reads.list[0].id)();
  await db.settled();
  await reopen();
  expect(reads.list.map((r) => r.state)).toEqual(['timeout']);
  expect(answer).toHaveBeenCalledTimes(2);
});
