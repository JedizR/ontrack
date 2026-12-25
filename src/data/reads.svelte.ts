// A plate being read. It is on Today the moment the shutter goes; the numbers land when they land. The photo waits on
// this phone until then, so a lost connection or a closed tab costs nothing: it is read the next time there is one.
import { db } from './store.svelte';
import { analyzeMeal, logReviewed, saveMeal, type Analyzed } from './actions';
import { base64, preparePhoto } from './photo';
import { foodKey, itemFor, loadFoods, withMine } from '$core/tables/foods';
import { MAX_TEXT, type AnalysisItem, type AnalyzeRequest } from '$core/analysis';
import { today } from '$core/dates';
import { times } from '$core/day';
import type { Meal, MealItem } from '$core/records';

export type ReadError = Exclude<Analyzed, { ok: true }>['error'];
export type Read = { id: string; date: string; at: string; kind: 'photo' | 'text'; text?: string; state: 'reading' | ReadError; free?: boolean; limit?: number };
type Kept = Omit<Read, 'state'> & { photo?: ArrayBuffer; thumb?: ArrayBuffer; state?: ReadError };
/** nothing was read and nothing was counted: it goes again by itself. Any other answer waits for a tap, since each try counts */
const waits = (s?: Read['state']) => !s || s === 'reading' || s === 'offline' || s === 'unauthorized';
/** what the reader also said, kept while the app is open: other guesses for each item, what to read again with a note, and
 *  the last such note, so the next one adds to it */
export type Extra = { alts: Record<number, { foodId: string; name: string; kcal: number }[]>; text?: string; photo?: Blob; original?: Blob; note?: string };

const OIL = 'oil-vegetable';
const RAW_MAX = 8000; // the reader's reply is kept with the meal for evaluation, unless it is oddly large
const jpeg = (b?: ArrayBuffer) => (b ? new Blob([b], { type: 'image/jpeg' }) : undefined);

class Reads {
  list = $state<Read[]>([]);
  /** the picture on a row before it is a meal */
  pics = $state<Record<string, string>>({});
  /** the meal whose numbers just landed: its row counts them in */
  fresh = $state<string | null>(null);
  /** free readings left today, once the server has said; null on Pro or before */
  left = $state<number | null>(null);
  extra = new Map<string, Extra>();
  #kept = new Map<string, Kept>();
  #busy = new Set<Kept>();
  #hooked = false;

  /** A photo just taken. Answers with its id as soon as it is safe on this phone. */
  async photo(file: Blob, date: string, at: string, id: string = crypto.randomUUID()) {
    this.pics[id] = URL.createObjectURL(file);
    this.list.unshift({ id, date, at, kind: 'photo', state: 'reading' });
    const p = await preparePhoto(file).catch(() => null);
    if (!this.list.some((r) => r.id === id)) return; // taken off the day already
    if (!p) return void this.#set(id, { state: 'bad_request' });
    const k: Kept = { id, date, at, kind: 'photo', photo: await p.photo.arrayBuffer(), thumb: await p.thumb.arrayBuffer() };
    this.extra.set(id, { alts: {}, photo: p.photo, original: file });
    await this.#start(k);
  }
  /** A meal in words; over a photo that could not be read, the photo stays with it. */
  async text(text: string, date: string, at: string, over?: string) {
    const was = over ? this.#kept.get(over) : undefined;
    const k: Kept = { ...(was ?? { id: crypto.randomUUID(), date, at }), kind: 'text', text };
    delete k.state;
    if (was) this.#set(k.id, { kind: 'text', text, state: 'reading' });
    else this.list.unshift({ id: k.id, date, at, kind: 'text', text, state: 'reading' });
    this.extra.set(k.id, { alts: {}, text });
    await this.#start(k);
  }
  retry(id: string) { const k = this.#kept.get(id); if (k) void this.#read(k); }
  /** Off the day. Answers with the way back; a plate still being read lands when it lands. */
  drop(id: string) {
    const k = this.#kept.get(id), was = this.list.find((r) => r.id === id);
    if (this.pics[id]) URL.revokeObjectURL(this.pics[id]);
    delete this.pics[id];
    this.#kept.delete(id);
    this.list = this.list.filter((r) => r.id !== id);
    void db.unkeep(id).catch(() => undefined);
    return Object.assign(() => {
      if (!k || !was || this.#kept.has(id)) return;
      this.#kept.set(id, k);
      this.#show(k, was.state);
      void db.keep(id, k).catch(() => undefined);
      if (waits(k.state) && !this.#busy.has(k)) void this.#read(k);
    }, { of: 'meal' });
  }
  /** plates with no numbers yet, which signing out would lose */
  get waiting() { return this.list.filter((r) => waits(r.state)).length; }
  /** Another account's day: these plates are not on it. */
  clear() {
    for (const url of Object.values(this.pics)) URL.revokeObjectURL(url);
    this.pics = {};
    this.list = [];
    this.#kept.clear();
    this.extra.clear();
    this.fresh = this.left = null;
  }
  /** What was waiting when the app last closed, read now; what could not be read says so again. */
  async resume() {
    for (const k of await db.kept<Kept>().catch(() => [])) {
      if (!k?.id || this.#kept.has(k.id)) continue;
      this.#kept.set(k.id, k);
      this.extra.set(k.id, { alts: {}, text: k.text, photo: jpeg(k.photo) });
      this.#show(k, k.state ?? 'reading');
      if (waits(k.state)) void this.#read(k);
    }
    if (this.#hooked) return;
    this.#hooked = true;
    addEventListener('online', () => { for (const r of this.list) if (r.state === 'offline') this.retry(r.id); });
  }
  /** "It was brown rice": a logged meal read again with the note, from its photo or its words while the app has them, else
   *  from what its foods say now. Its items are replaced in place, at as much of the plate as was eaten. */
  async fix(id: string, note: string): Promise<ReadError | null> {
    const was = db.get('meal', id);
    if (!was) return 'bad_request';
    const x: Extra = this.extra.get(id) ?? { alts: {} };
    x.note = note;
    this.extra.set(id, x);
    const text = x.text ?? was.items.map((i) => `${i.name}${i.grams ? ` ${Math.round(i.grams / (was.part ?? 1))} g` : ''}`).join(', ');
    const r = await analyzeMeal(x.photo ? { kind: 'photo', image: await base64(x.photo), hint: note.slice(0, 300), localDate: today(), locale: 'en' } : { kind: 'text', text: `${text.slice(0, MAX_TEXT - note.length - 14)}. Correction: ${note}`, localDate: today(), locale: 'en' });
    if (!r.ok) return r.error;
    const { items, alts, ai } = await this.#mealOf(r);
    const m = db.get('meal', id); // as it is now: its title or time may have changed, or it may be gone
    if (!m) return null;
    x.alts = alts;
    saveMeal({ ...m, title: r.analysis.title, items: items.map((i) => times(i, m.part ?? 1)), ai }, id);
    return null;
  }

  #show(k: Kept, state: Read['state']) {
    const pic = jpeg(k.thumb);
    if (pic) this.pics[k.id] = URL.createObjectURL(pic);
    this.list.unshift({ id: k.id, date: k.date, at: k.at, kind: k.kind, text: k.text, limit: k.limit, free: k.free, state });
  }
  #set(id: string, p: Partial<Read>) { const r = this.list.find((x) => x.id === id); if (r) Object.assign(r, p); }
  async #start(k: Kept) {
    this.#kept.set(k.id, k);
    await db.keep(k.id, k).catch(() => undefined); // a phone with no room still reads it now
    void this.#read(k);
  }
  async #read(k: Kept) {
    this.#set(k.id, { state: 'reading' });
    const photo = k.kind === 'photo' ? jpeg(k.photo) : undefined;
    const req: Extract<AnalyzeRequest, { kind: 'photo' | 'text' }> = photo ? { kind: 'photo', image: await base64(photo), localDate: today(), locale: 'en' } : { kind: 'text', text: (k.text ?? '').slice(0, MAX_TEXT), localDate: today(), locale: 'en' };
    this.#busy.add(k);
    const r = await analyzeMeal(req);
    this.#busy.delete(k);
    if (this.#kept.get(k.id) !== k) return; // taken off the day while it was read
    if (!r.ok) {
      const u = 'usage' in r ? r.usage : undefined;
      if (u?.plan === 'free') this.left = 0;
      const said = { state: r.error, limit: u?.limit, free: u?.plan === 'free' };
      if (!waits(r.error)) void db.keep(k.id, Object.assign(k, said)).catch(() => undefined);
      return this.#set(k.id, said);
    }
    if (r.usage) this.left = r.usage.plan === 'free' ? Math.max(0, r.usage.limit - r.usage.usedToday) : null;
    const { items, alts, ai } = await this.#mealOf(r);
    const x = this.extra.get(k.id);
    if (x) x.alts = alts;
    const meal: Meal = { date: k.date, at: k.at, title: r.analysis.title, method: k.kind, items, ...(ai ? { ai } : {}) };
    // the row turns into the meal in place: same id, so nothing jumps
    const ok = await logReviewed(meal, jpeg(k.thumb) ?? null, undefined, k.id).then(() => true, () => false);
    if (!ok) return this.#set(k.id, { state: 'provider_error' });
    this.fresh = k.id;
    this.drop(k.id);
  }
  /** What the reader named and weighed, as a meal: the user's own numbers for a food win, and food that hides oil brings a teaspoon of it. */
  async #mealOf(r: Extract<Analyzed, { ok: true }>) {
    const { analysis: a } = r;
    const alts: Extra['alts'] = {};
    const items = a.items.map((i, n) => { if (i.alternatives?.length) alts[n] = i.alternatives; return mine(toItem(i)); });
    if (a.items.some((i) => i.hiddenFat) && items.length < 30 && !items.some((i) => i.foodId === OIL)) {
      const oil = (await loadFoods().catch(() => [])).find((f) => f.id === OIL);
      const tsp = oil?.portions.find((p) => p.label === '1 tsp');
      if (oil && tsp) items.push(itemFor(oil, tsp.grams));
    }
    return { items, alts, ai: JSON.stringify(a.raw).length > RAW_MAX ? { model: a.model } : { model: a.model, raw: a.raw } };
  }
}
const toItem = (i: AnalysisItem): MealItem => ({ name: i.name, grams: i.grams, kcal: i.kcal, protein: i.protein, carbs: i.carbs, fat: i.fat, source: i.source, confidence: i.confidence, ...(i.foodId ? { foodId: i.foodId } : {}) });
/** An item with the numbers this person corrected for its food before, when there are any. */
export const mine = (i: MealItem) => { const m = i.grams ? db.get('food', foodKey(i)) : undefined; return m ? withMine(i, m.per100) : i; };

export const reads = new Reads();
