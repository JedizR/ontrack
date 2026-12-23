<!-- One field for everything that is not a photo. Words find foods as they are typed, and the whole sentence can be read
     as a meal; a number is calories; a long number is a barcode. Opened from a meal, it hands one food back. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import Floating from '$ui/Floating.svelte';
  import Button from '$ui/Button.svelte';
  import Chip from '$ui/Chip.svelte';
  import Count from '$ui/Count.svelte';
  import { dot } from '$ui/dot';
  import Facts from '$ui/Facts.svelte';
  import Row from '$ui/Row.svelte';
  import Skeleton from '$ui/Skeleton.svelte';
  import SourceLabel from '$ui/SourceLabel.svelte';
  import Stepper from '$ui/Stepper.svelte';
  import { cards } from '$ui/cards.svelte';
  import { view } from '$ui/view.svelte';
  import { haptic } from '$ui/haptics';
  import { undoToast } from '$ui/toast.svelte';
  import { parse } from '$ui/ruler';
  import { db } from '$data/store.svelte';
  import { prefs, thaiFirst } from '$data/prefs.svelte';
  import { productCode } from '$data/barcode';
  import { reads } from '$data/reads.svelte';
  import { deleteMeal, forgetFood, saveMeal } from '$data/actions';
  import { itemFor, loadFoods, searchFoods, type Food } from '$core/tables/foods';
  import { servingsNear } from '$core/products';
  import { FOOD_SOURCES } from '$core/tables/sources';
  import { recentFoods } from '$core/day';
  import { stampOn } from '$core/dates';
  import { num } from '$core/format';
  import { MAX_TEXT } from '$core/analysis';
  import * as t from '$words';
  import type { MealItem } from '$core/records';
  import Mic from './Mic.svelte';

  const MAX_KCAL = 10000, MAX_GRAMS = 5000;
  let q = $state(''), note = $state('');
  let foods = $state<Food[] | null>(null), failed = $state(false);
  let picked = $state<{ food: Food; grams: number } | null>(null);
  let name = $state('');
  let macros = $state({ protein: '', carbs: '', fat: '' });
  const KEYS = ['protein', 'carbs', 'fat'] as const;

  const load = () => { failed = false; loadFoods().then((f) => (foods = f), () => (failed = true)); };
  $effect(() => { if (cards.write) untrack(() => { q = name = note = ''; macros = { protein: '', carbs: '', fat: '' }; picked = null; if (!foods) load(); }); });

  const pick = $derived(cards.write?.pick);
  const typed = $derived(q.trim());
  const digits = $derived(/^[\d\s,.]+$/.test(typed) ? typed.replace(/[\s,.]/g, '') : '');
  const code = $derived(!pick && digits.length >= 8 ? productCode(digits) : null);
  const kcal = $derived(!pick && digits && digits.length < 8 ? Number(digits) : 0);
  const gramsOf = (k: (typeof KEYS)[number]) => (macros[k].trim() ? parse(macros[k]) : 0);
  const wrong = $derived(kcal > MAX_KCAL ? t.quick.tooMuch(num(MAX_KCAL)) : KEYS.some((k) => !(gramsOf(k) >= 0 && gramsOf(k) <= 1000)) ? t.quick.tooMuchGrams(num(1000)) : '');

  const found = $derived(foods && typed && !digits ? searchFoods(foods, typed, 8, thaiFirst()) : []);
  const recent = $derived.by(() => {
    if (!foods) return [];
    const by = new Map(foods.map((f) => [f.id, f]));
    return recentFoods(db.live('meal').map((r) => r.data)).flatMap((r) => { const food = by.get(r.foodId); return food ? [{ food, grams: r.grams ?? food.portions[0].grams }] : []; });
  });
  /** this person's own numbers for a food, when they corrected it before */
  const own = (f: Food) => db.get('food', f.id)?.per100;
  const kcalFor = (f: Food, g: number) => num(Math.round(((own(f) ?? f.per100).kcal * g) / 100));
  const item = $derived(picked ? itemFor(picked.food, picked.grams, own(picked.food)) : null);
  const cite = $derived(picked ? FOOD_SOURCES[picked.food.source.set] : null);
  const link = $derived(picked?.food.source.url ? { href: picked.food.source.url, text: t.search.page } : cite?.terms ? { href: cite.terms, text: t.search.terms } : null);

  const close = () => (cards.write = null);
  function log(title: string, method: 'search' | 'quick', items: MealItem[]) {
    haptic();
    const id = saveMeal({ date: view.date, at: stampOn(view.date), title, method, items });
    reads.fresh = id;
    if (cards.write?.over) reads.drop(cards.write.over);
    close();
    undoToast(t.add.logged(title), () => { deleteMeal(id); });
  }
  function add() {
    if (!picked || !item) return;
    if (pick) { haptic(); pick(item); return close(); }
    log(picked.food.name, 'search', [item]);
  }
  function addNumber() {
    if (!kcal || wrong) return;
    const title = name.trim() || t.quick.title, r1 = (g: number) => Math.round(g * 10) / 10;
    log(title, 'quick', [{ name: title, kcal, protein: r1(gramsOf('protein')), carbs: r1(gramsOf('carbs')), fat: r1(gramsOf('fat')), source: 'manual' }]);
  }
  function read() {
    if (!typed) return;
    haptic();
    if (prefs.tab !== 0) prefs.tab = 0;
    void reads.text(typed, view.date, stampOn(view.date), cards.write?.over);
    close();
    scrollTo({ top: 0, behavior: 'smooth' });
  }
  // the keyboard's own key does the obvious thing
  function enter(e: KeyboardEvent) {
    if (e.key !== 'Enter' || e.shiftKey) return;
    e.preventDefault();
    if (code) { cards.product = { code }; close(); } else if (kcal) addNumber(); else if (!pick) read();
  }
</script>

{#snippet footer()}
  {#if picked}<Button variant="primary" size="lg" full disabled={!item?.grams} onclick={add} data-testid="search-add">{t.search.add(num(item?.kcal ?? 0))}</Button>
  {:else if code}<Button variant="primary" size="lg" full onclick={() => { cards.product = { code: code! }; close(); }} data-testid="write-code">{t.write.code}</Button>
  {:else if kcal}<Button variant="primary" size="lg" full disabled={!!wrong} onclick={addNumber} data-testid="quick-add">{t.search.add(num(kcal))}</Button>
  {:else if !pick}<Button variant="primary" size="lg" full disabled={!typed} onclick={read} data-testid="write-read">{t.write.read}</Button>{/if}
{/snippet}

<Floating bind:open={() => cards.write !== null, (v) => { if (!v) close(); }} title={picked ? picked.food.name : pick ? t.search.title : t.add.prompt} step={picked?.food.id} testid="write-card" footer={picked || !pick ? footer : undefined} onback={picked ? () => (picked = null) : undefined} backLabel={t.search.back}>
  {#if picked && item}
    <div class="flex flex-col gap-5" data-testid="portion">
      <div>
        <p class="text-display num" aria-live="polite"><span aria-hidden="true" data-testid="portion-kcal"><Count value={item.kcal} /></span><span class="sr-only">{num(item.kcal)}</span> <span class="text-subhead text-ink-3">{t.after.kcal}</span></p>
        <p class="text-callout text-ink-2 mt-1.5"><Facts facts={[t.after.proteinN(num(item.protein, 1)), t.after.carbsN(num(item.carbs, 1)), t.after.fatN(num(item.fat, 1))]} /></p>
      </div>
      <div class="no-scrollbar -mx-5 flex overflow-x-auto px-2" role="group" {@attach dot()} aria-label={t.search.portion}>
        {#each picked.food.portions as p, i (p.label)}
          <!-- the first portion is the serving: off every chip, it follows the amount to the nearest half -->
          {@const n = i === 0 && p.label.startsWith('1 ') && !picked.food.portions.some((o) => o.grams === picked?.grams) ? servingsNear(picked.grams, p.grams) : 1}
          {@const g = n === 1 ? p.grams : Math.round(n * p.grams)}
          <Chip selected={picked.grams === g} onclick={() => { if (picked) picked.grams = g; }}>{n === 1 ? p.label : t.search.times(num(n, 1), p.label)}</Chip>
        {/each}
      </div>
      <div class="flex items-center justify-between gap-3"><span class="text-body">{t.search.grams}</span><Stepper bind:value={picked.grams} step={10} min={1} max={MAX_GRAMS} unit={t.after.g} label={t.after.grams} testid="portion-grams" /></div>
      <p class="text-caption text-ink-3" data-testid="portion-source">
        {#if item.source === 'yours'}<SourceLabel source="yours" /> <button type="button" class="text-ink-2 min-h-11 underline" onclick={() => picked && forgetFood(picked.food.id)} data-testid="portion-default">{t.meal.useDefault}</button>
        {:else if cite}{t.search.from(cite.name)} {#if link}<a href={link.href} target="_blank" rel="noopener" class="relative underline after:absolute after:-inset-x-2 after:-inset-y-4">{link.text}</a>{/if}{/if}
      </p>
    </div>
  {:else}
    <div class="bg-surface-2 focus-within:ring-ink flex items-end rounded-md p-1.5 focus-within:ring-2">
      <textarea rows="1" maxlength={MAX_TEXT} enterkeyhint={pick ? 'search' : 'go'} autocomplete="off" spellcheck="false" aria-label={pick ? t.search.field : t.add.prompt} placeholder={pick ? t.search.field : thaiFirst() ? t.describe.hintThai : t.describe.hint} bind:value={q} onkeydown={enter} {@attach (el) => { if (!cards.write?.listen) el.focus({ preventScroll: true }); }} class="placeholder:text-ink-3 field-sizing-content max-h-36 min-h-11 min-w-0 flex-1 resize-none bg-transparent px-2.5 py-2.5 outline-none" data-focus={cards.write?.listen ? undefined : ''} data-testid="write-field"></textarea>
      <Mic start={cards.write?.listen} ontext={(s) => (q = `${typed ? `${typed} ` : ''}${s}`.slice(0, MAX_TEXT))} onnote={(s) => (note = s)} />
    </div>
    <p class="text-caption text-ink-2 mt-2 empty:hidden" aria-live="polite" data-testid="write-note">{note}</p>

    {#if kcal}
      <div class="mt-4 flex flex-col gap-3" data-testid="quick">
        <input type="text" maxlength="120" enterkeyhint="done" placeholder={t.quick.nameHint} aria-label={t.quick.name} bind:value={name} class="field" data-testid="quick-name" />
        <div class="grid grid-cols-3 gap-2">
          {#each KEYS as k (k)}<input type="text" inputmode="decimal" autocomplete="off" placeholder={t.quick[k]} aria-label="{t.quick[k]}, {t.after.grams}" bind:value={macros[k]} class="field num px-3!" data-testid="quick-{k}" />{/each}
        </div>
        <p class="text-callout text-alert empty:hidden" role="alert" data-testid="quick-error">{wrong}</p>
      </div>
    {:else if code}
      <p class="text-callout text-ink-2 mt-3">{t.write.codeLine}</p>
    {:else if failed}
      <p class="text-callout text-ink-2 mt-4" role="alert">{t.search.failed}</p><Button class="mt-2" onclick={load}>{t.search.retry}</Button>
    {:else if !foods}
      <div class="mt-4 flex flex-col gap-3" aria-busy="true" aria-label={t.loading}>{#each [0, 1, 2] as i (i)}<Skeleton class="h-11 rounded-md" />{/each}</div>
    {:else if typed}
      <div class="mt-2" data-testid="results">
        {#each found as f (f.id)}<Row title={f.name} caption={f.portions[0].label} value={kcalFor(f, f.portions[0].grams)} unit={t.after.kcal} onclick={() => (picked = { food: f, grams: f.portions[0].grams })} testid="result" />
        {:else}<p class="text-callout text-ink-2 mt-3" data-testid="no-results">{pick ? t.search.none : t.write.none}</p>{/each}
      </div>
    {:else if recent.length}
      <div class="mt-2" data-testid="recent-foods">
        {#each recent as r (r.food.id)}<Row title={r.food.name} caption="{num(r.grams)} {t.after.g}" value={kcalFor(r.food, r.grams)} unit={t.after.kcal} onclick={() => (picked = { ...r })} testid="result" />{/each}
      </div>
    {:else if !pick}<p class="text-callout text-ink-2 mt-3">{t.write.hint}</p>{/if}
  {/if}
</Floating>
