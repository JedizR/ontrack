<!-- A logged meal: its photo, what is on the plate, and every way to put a number right. Closing keeps the changes, with
     Undo. Each item opens for its grams, its other guesses and its own numbers. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import X from '@lucide/svelte/icons/x';
  import Plus from '@lucide/svelte/icons/plus';
  import Bookmark from '@lucide/svelte/icons/bookmark';
  import Trash from '@lucide/svelte/icons/trash-2';
  import Floating from '$ui/Floating.svelte';
  import Button from '$ui/Button.svelte';
  import Chip from '$ui/Chip.svelte';
  import Count from '$ui/Count.svelte';
  import Facts from '$ui/Facts.svelte';
  import Skeleton from '$ui/Skeleton.svelte';
  import SourceLabel from '$ui/SourceLabel.svelte';
  import Stepper from '$ui/Stepper.svelte';
  import { cards } from '$ui/cards.svelte';
  import { dot } from '$ui/dot';
  import { collapse, haptic } from '$ui/haptics';
  import { toast, undoToast } from '$ui/toast.svelte';
  import { db } from '$data/store.svelte';
  import { reads } from '$data/reads.svelte';
  import { deleteMeal, deleteSaved, forgetFood, rememberFoods, saveAsMeal, savedFor, saveMeal, shareMeal, unshareMeal } from '$data/actions';
  import type { Position } from '$data/geo';
  import { mealSource, titleOf, totals } from '$core/day';
  import { atTime, timeOf } from '$core/dates';
  import { foodKey, itemFor, loadFoods } from '$core/tables/foods';
  import { num } from '$core/format';
  import * as t from '$words';
  import type { Meal, MealItem } from '$core/records';
  import ShareToMap from './ShareToMap.svelte';
  import Thumb from './Thumb.svelte';
  import { PORTIONS, differ, lineOf, lineWithMine, scaled, type Line } from './items';

  let id = $state<string | null>(null);
  let meal = $state<Meal | null>(null);
  let title = $state(''), time = $state('');
  let lines = $state<Line[]>([]);
  let opened = $state<number | null>(null), correcting = $state(false);
  let note = $state(''), fixing = $state(false), fixError = $state('');

  function read(open: string) {
    const m = db.get('meal', open);
    if (!m) return void (cards.meal = null);
    id = open;
    meal = $state.snapshot(m) as Meal;
    title = m.title;
    time = timeOf(m.at);
    const alts = reads.extra.get(open)?.alts ?? {};
    lines = meal.items.map((i, n) => ({ ...lineOf(i), ...(alts[n] ? { alts: alts[n] } : {}) }));
    opened = null;
    correcting = false;
    note = fixError = '';
  }
  $effect(() => { const open = cards.meal; untrack(() => { if (open && open !== id) read(open); }); });

  const items = $derived(lines.map(scaled));
  const sum = $derived(totals(items));
  const edited = $derived(meal ? { ...meal, title: title.trim(), at: /^\d\d:\d\d$/.test(time) && time !== timeOf(meal.at) ? atTime(meal.date, time) : meal.at, items } : null);
  const changed = $derived(!!edited && !!meal && items.length > 0 && JSON.stringify([edited.title, edited.at, edited.items]) !== JSON.stringify([meal.title, meal.at, meal.items]));
  const savedId = $derived(edited ? savedFor(edited) : null);
  const extra = $derived(id ? reads.extra.get(id) : undefined);

  /** Saves what was changed by hand. Answers with the way back, when there was anything. */
  function save() {
    if (!id || !meal || !edited || !changed) return;
    const key = id, was = $state.snapshot(meal) as Meal;
    saveMeal(edited, key);
    rememberFoods(lines.filter((l) => l.corrected).map(scaled));
    return () => { saveMeal(was, key); };
  }
  function close() {
    const undo = save();
    if (undo) undoToast(t.toast.changesSaved, undo);
    cards.meal = null;
    id = null;
  }
  function remove() {
    if (!id) return;
    haptic();
    const undo = deleteMeal(id);
    cards.meal = null;
    id = null;
    undoToast(t.toast.mealDeleted, undo);
  }
  function keep() {
    if (!edited || !items.length) return;
    haptic();
    if (savedId) undoToast(t.toast.mealUnsaved, deleteSaved(savedId));
    else { saveAsMeal(edited, titleOf(edited)); toast(t.toast.mealSaved); }
  }
  /** on the map or off it at once; this copy follows, so keeping the changes keeps it */
  function place(p: Position | null) {
    if (!id || !meal) return;
    if (!p) { unshareMeal(id); delete meal.share; return void toast(t.social.unshared); }
    if (!shareMeal(id, p)) return;
    meal.share = db.get('meal', id)?.share;
    toast(t.social.shared);
  }
  async function fix() {
    const said = note.trim();
    if (!id || !said || fixing) return;
    fixing = true;
    fixError = '';
    save();
    const open = id, r = await reads.fix(open, said);
    fixing = false;
    if (r) return void (fixError = r === 'offline' ? t.review.offlineText : r === 'daily_limit' ? t.review.limit('') : t.review.failedText);
    haptic();
    if (id === open) read(open);
  }

  const pick = (at: number | null) => (cards.write = { pick: (i) => { if (at === null) lines.push(lineOf(i)); else lines[at] = lineOf(i); } });
  type Nutrient = 'kcal' | 'protein' | 'carbs' | 'fat';
  const NUTRIENTS: [Nutrient, number, string, string][] = [['kcal', 10, t.after.kcal, t.quick.calories], ['protein', 0.5, t.after.g, t.quick.protein], ['carbs', 0.5, t.after.g, t.quick.carbs], ['fat', 0.5, t.after.g, t.quick.fat]];
  /** the line becomes this person's numbers at its grams now; what the table or the reader said is kept to go back to */
  function correct(i: number, key: Nutrient, v: number) {
    const l = lines[i], now = scaled(l);
    if (now[key] !== v) lines[i] = { base: { ...now, [key]: v, source: 'yours' }, factor: 1, original: l.original ?? (l.base.source === 'yours' ? undefined : l.base), corrected: true };
  }
  async function useDefault(i: number) {
    const l = lines[i], was = scaled(l);
    let def: MealItem | undefined = l.original;
    if (!def && was.foodId) {
      const food = (await loadFoods().catch(() => [])).find((f) => f.id === was.foodId);
      if (food) def = itemFor(food, was.grams ?? food.portions[0].grams);
    }
    if (!def || lines[i] !== l) return; // the table is not here, or the line moved on: nothing is forgotten
    const now = scaled(l);
    forgetFood(foodKey(now));
    lines[i] = { base: def, factor: def.grams && now.grams ? now.grams / def.grams : 1 };
    correcting = false;
  }
  /** one of the reader's other guesses, at the same grams */
  async function swap(i: number, foodId: string) {
    const f = (await loadFoods().catch(() => [])).find((x) => x.id === foodId), l = lines[i];
    if (!f || !l) return;
    haptic();
    lines[i] = lineWithMine({ ...itemFor(f, scaled(l).grams ?? 100), confidence: 'high' });
  }
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
</script>

<Floating bind:open={() => cards.meal !== null, (v) => { if (!v) close(); }} title={title.trim() || items[0]?.name || t.meal.title} bare testid="meal-card">
  {#if meal && id}
    <div class="relative">
      {#if meal.thumb}
        <div class="p-2.5 pb-0">{#key id}<Thumb {id} class="aspect-[4/3] w-full rounded-lg">{#snippet fallback()}<Skeleton class="aspect-[4/3] w-full rounded-lg" />{/snippet}</Thumb>{/key}</div>
      {/if}
      <button type="button" class="press absolute top-3 right-3 z-10 grid size-11 place-items-center rounded-full {meal.thumb ? 'bg-black/40 text-snow top-4.5 right-4.5' : 'text-ink-2'}" aria-label={t.sheet.close} onclick={close} data-testid="card-close"><X size={22} strokeWidth={2} /></button>
    </div>
    <div class="px-5 pt-4 pb-5">
      <input type="text" maxlength="120" enterkeyhint="done" aria-label={t.meal.name} bind:value={title} placeholder={items[0]?.name ?? ''} class="text-heading placeholder:text-ink h-11 w-full min-w-0 bg-transparent outline-none focus-visible:underline focus-visible:decoration-line-strong focus-visible:underline-offset-4 {meal.thumb ? '' : 'pr-12'}" data-testid="meal-title" />
      <div class="mt-1 flex items-end justify-between gap-3">
        <p class="text-display num" data-testid="meal-total"><Count value={sum.kcal} /> <span class="text-subhead text-ink-3">{t.after.kcal}</span></p>
        <label class="text-ink-2 bg-surface-2 flex h-11 items-center rounded-full px-4"><span class="sr-only">{t.meal.eatenAt}</span><input type="time" bind:value={time} class="num bg-transparent outline-none" data-testid="meal-time" /></label>
      </div>
      <p class="text-callout text-ink-2 mt-1"><Facts facts={[t.after.proteinN(num(sum.protein)), t.after.carbsN(num(sum.carbs)), t.after.fatN(num(sum.fat))]} /></p>

      <div class="mt-4" data-testid="meal-items">
        {#each lines as l, i (l)}
          {@const it = items[i]}
          {@const open = opened === i}
          <div class="transition-opacity duration-[var(--d-settle)] {open ? 'pb-4' : opened === null ? '' : 'opacity-40'}" data-testid="meal-item">
            <button type="button" class="flex min-h-13 w-full items-center gap-3 py-1.5 text-left" aria-expanded={open} onclick={() => { opened = open ? null : i; correcting = false; }}>
              <span class="min-w-0 flex-1"><span class="text-body line-clamp-2 block leading-[1.3]">{it.name}</span><span class="text-caption text-ink-3 block"><Facts facts={[it.grams ? `${num(it.grams)} ${t.after.g}` : null, t.source[mealSource([it])]]} /></span></span>
              <span class="text-body num flex-none">{num(it.kcal)}</span>
            </button>
            {#if open}
              <div in:collapse out:collapse={{ leave: true }}><div class="flex flex-col gap-3 pt-1">
                {#if l.alts?.length}
                  {@const parts = differ([l.base.name, ...l.alts.map((a) => a.name)])}
                  <div data-testid="meal-alts"><p class="text-caption text-ink-2">{t.review.couldBe(parts[0])}</p><div class="mt-1.5 flex flex-wrap gap-2">{#each l.alts as a, k (a.foodId)}<Chip onclick={() => swap(i, a.foodId)}>{cap(parts[k + 1])}</Chip>{/each}</div></div>
                {/if}
                {#if l.base.grams}
                  <div class="flex items-center justify-between"><Stepper bind:value={() => Math.round((l.base.grams ?? 0) * l.factor), (g) => (l.factor = g / l.base.grams!)} step={10} min={10} max={5000} unit={t.after.g} label={t.after.grams} testid="item-grams" /></div>
                {/if}
                <div class="-ml-3 flex flex-wrap" role="group" aria-label={t.search.portion} {@attach dot()}>{#each PORTIONS as [key, f] (key)}<Chip selected={l.factor === f} onclick={() => (l.factor = f)}>{t.meal.portions[key]}</Chip>{/each}</div>
                {#if correcting}
                  <div class="flex flex-col gap-1" data-testid="item-correct">
                    {#each NUTRIENTS as [key, step, unit, label] (key)}<div class="flex flex-wrap items-center gap-x-3"><span class="text-body">{label}</span><div class="ml-auto"><Stepper bind:value={() => it[key], (v) => correct(i, key, v)} {step} min={0} max={10000} {unit} {label} testid="correct-{key}" column /></div></div>{/each}
                    <p class="text-caption text-ink-2 mt-1">{t.meal.remembered}</p>
                  </div>
                {/if}
                <div class="flex flex-wrap items-center gap-2">
                  <Button size="sm" onclick={() => pick(i)} data-testid="item-replace">{t.meal.replace}</Button>
                  {#if it.grams && !correcting}<Button size="sm" onclick={() => (correcting = true)} data-testid="item-correct-open">{t.meal.correct}</Button>{/if}
                  <Button size="sm" variant="danger" onclick={() => { lines.splice(i, 1); opened = null; }} data-testid="item-remove">{t.meal.remove}</Button>
                  {#if it.source === 'yours' && (l.original || it.foodId)}<Button variant="plain" size="sm" onclick={() => useDefault(i)} data-testid="item-default">{t.meal.useDefault}</Button>{/if}
                </div>
              </div></div>
            {/if}
          </div>
        {:else}<p class="text-callout text-ink-2" data-testid="meal-empty">{t.meal.empty}</p>{/each}
        <button type="button" class="text-body text-ink-2 active:bg-surface-2 -mx-3 flex min-h-12 w-[calc(100%+1.5rem)] items-center gap-2.5 rounded-md px-3" disabled={lines.length >= 30} onclick={() => pick(null)} data-testid="meal-add-item"><Plus size={18} strokeWidth={2} aria-hidden="true" />{t.meal.addItem}</button>
      </div>

      {#if extra && (extra.photo || extra.text)}
        <!-- say what is wrong in a few words, and the plate is read again with them -->
        <form class="bg-surface-2 focus-within:ring-ink mt-3 flex items-center rounded-full p-1.5 pl-5 focus-within:ring-2" onsubmit={(e) => { e.preventDefault(); void fix(); }} data-testid="meal-fix">
          <input type="text" maxlength="120" enterkeyhint="send" aria-label={t.review.fix} bind:value={note} placeholder={t.review.fixHint} class="placeholder:text-ink-3 min-w-0 flex-1 bg-transparent outline-none" data-testid="meal-fix-text" />
          <Button size="sm" variant="primary" type="submit" disabled={!note.trim() || fixing} data-testid="meal-fix-send">{fixing ? t.review.fixing : t.review.fixSend}</Button>
        </form>
        <p class="text-caption text-ink-2 mt-2 empty:hidden" role="alert">{fixError}</p>
      {/if}
      {#if meal.thumb}{#key id}<ShareToMap file={extra?.original ?? null} checked={!!meal.share} title={t.social.onMap} line={t.social.loggedLine} onplace={place} testid="meal-share" />{/key}{/if}

      <div class="mt-4 flex gap-2">
        <Button class="flex-1" disabled={!items.length} onclick={keep} aria-pressed={!!savedId} data-testid="meal-keep"><Bookmark size={18} strokeWidth={2} fill={savedId ? 'currentColor' : 'none'} aria-hidden="true" />{savedId ? t.meal.saved : t.meal.saveAs}</Button>
        <Button variant="danger" class="flex-1" onclick={remove} data-testid="meal-delete"><Trash size={18} strokeWidth={2} aria-hidden="true" />{t.meal.delete}</Button>
      </div>
    </div>
  {/if}
  {#snippet footer()}{#if changed}<div class="pt-3" in:collapse><Button variant="primary" size="lg" full onclick={close} data-testid="meal-save">{t.meal.save}</Button></div>{/if}{/snippet}
</Floating>
