<!-- A meal: its photo, how much of it was eaten, and what was on the plate. One opened from the day keeps what was changed when
     it closes, with Undo; one opened from the meals eaten before (`cards.plate`) goes on the day with its button. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import Bookmark from '@lucide/svelte/icons/bookmark';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import ImagePlus from '@lucide/svelte/icons/image-plus';
  import MapPin from '@lucide/svelte/icons/map-pin';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Plus from '@lucide/svelte/icons/plus';
  import Trash from '@lucide/svelte/icons/trash-2';
  import Act from '$ui/Act.svelte';
  import Floating from '$ui/Floating.svelte';
  import FoodMark from '$ui/FoodMark.svelte';
  import Button from '$ui/Button.svelte';
  import Count from '$ui/Count.svelte';
  import Facts from '$ui/Facts.svelte';
  import Plate from '$ui/Plate.svelte';
  import Segmented from '$ui/Segmented.svelte';
  import Skeleton from '$ui/Skeleton.svelte';
  import SwipeRow from '$ui/SwipeRow.svelte';
  import { cards } from '$ui/cards.svelte';
  import { dayName } from '$ui/day-name';
  import { dot } from '$ui/dot';
  import { collapse, haptic } from '$ui/haptics';
  import { toss } from '$ui/toss';
  import { dismiss, toast, undoToast } from '$ui/toast.svelte';
  import { view } from '$ui/view.svelte';
  import { db } from '$data/store.svelte';
  import { prefs } from '$data/prefs.svelte';
  import { reads } from '$data/reads.svelte';
  import { addPhoto, deleteMeal, deleteSaved, logMeal, rememberFoods, saveAsMeal, savedFor, saveMeal, saveSaved, shareMeal, unshareMeal } from '$data/actions';
  import type { Position } from '$data/geo';
  import { photoOf, titleOf, totals } from '$core/day';
  import { kindOf } from '$core/food-kind';
  import { atTime, stampOn, timeOf } from '$core/dates';
  import { num } from '$core/format';
  import * as t from '$words';
  import type { Meal, MealItem } from '$core/records';
  import FoodStep from './FoodStep.svelte';
  import Mic from './Mic.svelte';
  import ShareToMap from './ShareToMap.svelte';
  import Thumb from './Thumb.svelte';
  import When from './When.svelte';
  import { PARTS, lineOf, partOf, scaled, type Line } from './items';

  let id = $state<string | null>(null);          // on the day already; none for a plate not logged yet
  let meal = $state.raw<Meal | null>(null);      // as it was when the card opened
  let from: { pic?: string; saved?: string } = {};
  let title = $state(''), date = $state(''), time = $state(''), mark = $state<string>();
  let part = $state<string>('all');              // how much of it was eaten
  let lines = $state<Line[]>([]);
  let said = ''; // the last offer to bring a food back
  let step = $state<'meal' | 'food' | 'wrong' | 'map' | 'mark'>('meal'), opened = $state(0);
  let note = $state(''), heard = $state(''), fixing = $state(false), problem = $state('');
  let lost = $state(false);                      // it had a photo, and there is none anywhere
  let before = $state(0);                        // the number when the plate was last looked at: it counts on from there

  const PART = Object.fromEntries(PARTS) as Record<string, number>;
  function show(m: Meal) {
    meal = m;
    ({ title, mark } = { mark: undefined, ...m });
    date = m.date;
    time = timeOf(m.at);
    part = 'all';
    const alts = (id && reads.extra.get(id)?.alts) || {};
    lines = m.items.map((i, n) => ({ ...lineOf(i), ...(alts[n] ? { alts: alts[n] } : {}) }));
    note = (id && reads.extra.get(id)?.note) || '';
    before = Math.round(totals(m.items).kcal);
    step = 'meal';
    problem = heard = '';
  }
  function open(key: string) {
    const m = db.get('meal', key);
    if (!m) return void (cards.meal = null);
    id = key;
    from = {};
    lost = false;
    show($state.snapshot(m) as Meal);
  }
  $effect(() => { const key = cards.meal; untrack(() => { if (key && key !== id) open(key); else if (!key && id && !cards.plate) close(); }); });   // put away from outside, it keeps what was changed too
  $effect(() => {
    const p = cards.plate;
    untrack(() => {
      if (!p) return;
      const { pic, saved, part, title, items } = $state.snapshot(p) as NonNullable<typeof cards.plate>;
      id = null;
      from = { pic, saved };
      lost = false;
      show({ date: view.date, at: stampOn(view.date), title, items, method: 'saved', ...(pic ? { pic } : {}), ...(part ? { part } : {}), ...(p.mark ? { mark: p.mark } : {}) });
    });
  });

  const whole = $derived(PART[part]);
  const items = $derived(lines.map((l) => scaled(l, whole)));
  const sum = $derived(totals(items)), kcal = $derived(Math.round(sum.kcal));
  /** a food without how sure the reader was: once a person changed the foods, its word on them no longer counts */
  const bare = ({ confidence: _c, ...i }: MealItem): MealItem => i;
  const touched = $derived(!!meal && JSON.stringify(lines.map((l) => bare(scaled(l)))) !== JSON.stringify(meal.items.map(bare)));
  const edited = $derived.by((): Meal | null => {
    if (!meal) return null;
    const { mark: _m, ...m } = meal, moved = date !== meal.date || time !== timeOf(meal.at);
    return { ...m, title: title.trim(), date, at: moved ? atTime(date, time) : meal.at, items: touched ? items.map(bare) : items, ...partOf(meal, whole), ...(mark ? { mark } : {}) };
  });
  const told = (m: Meal) => JSON.stringify([m.title, m.at, m.date, m.part ?? 1, m.mark, m.items]);
  const changed = $derived(!!edited && !!meal && items.length > 0 && told(edited) !== told(meal));
  const name = $derived(title.trim() || items[0]?.name || t.meal.title);
  const pic = $derived(!meal || lost ? undefined : id ? photoOf(id, meal) : meal.pic);
  const own = $derived(!!meal?.thumb && !lost);
  const drawn = $derived(kindOf(items, title));  // the drawing its words give it
  const kept = $derived(edited && items.length ? savedFor(edited) : null);
  const unsure = $derived(items.filter((i) => i.confidence === 'low').length);
  const sure = $derived(unsure ? t.meal.sure.low(num(unsure)) : items.some((i) => i.confidence === 'medium') ? t.meal.sure.medium : t.meal.sure.high);

  /** Keeps what was changed by hand. Answers with the way back, when there was anything. */
  function save() {
    if (!id || !meal || !edited || !changed) return;
    const key = id, was = meal;
    saveMeal(edited, key);
    rememberFoods(lines.filter((l) => l.corrected).map((l) => scaled(l, whole)));
    return () => { saveMeal(was, key); };
  }
  function close() {
    const undo = save();
    if (undo) undoToast(date !== meal!.date ? t.meal.movedTo(dayName(date)) : t.toast.changesSaved, undo);
    else dismiss(said); // nothing left to bring a food back to
    cards.meal = cards.plate = id = null;
  }
  let plate = $state<HTMLElement>(), field = $state<HTMLTextAreaElement>();
  function log() {
    if (!edited || !items.length) return;
    if (prefs.tab !== 0) prefs.tab = 0;
    const { id: now, undo } = logMeal(edited, from.saved);
    rememberFoods(lines.filter((l) => l.corrected).map((l) => scaled(l, whole)));
    reads.fresh = now;
    void toss(plate, () => document.querySelector(`[data-pic="${now}"]`));
    cards.plate = null;
    cards.again = false;
    undoToast(date !== view.date ? t.meal.movedTo(dayName(date)) : t.add.logged(titleOf(edited)), undo);
  }
  function remove() {
    if (!id) return;
    haptic('firm');
    const undo = deleteMeal(id);
    cards.meal = id = null;
    undoToast(t.toast.mealDeleted, undo);
  }
  function keep() {
    if (!edited || !items.length) return;
    haptic();
    if (kept) return void undoToast(t.toast.mealUnsaved, deleteSaved(kept));
    const over = from.saved, was = over && ($state.snapshot(db.get('saved', over)) as Parameters<typeof saveSaved>[0] | undefined);
    const now = saveAsMeal(edited, titleOf(edited), pic, over);
    undoToast(over ? t.meal.keepChanged : t.toast.mealSaved, was ? () => { saveSaved(was, over); } : () => { deleteSaved(now); });
  }
  async function photo(e: Event & { currentTarget: HTMLInputElement }) {
    const file = e.currentTarget.files?.[0], key = id;
    e.currentTarget.value = '';
    if (!file || !key) return;
    if (!(await addPhoto(key, file))) return void toast(t.meal.photoFailed);
    haptic('done');
    if (key === id && meal) { meal = { ...meal, thumb: true }; lost = false; }
  }
  /** on the map or off it at once; this copy follows, so keeping the changes keeps it */
  function place(p: Position | null) {
    if (!id || !meal) return;
    if (!p) { unshareMeal(id); const { share: _s, ...rest } = meal; meal = rest; return void toast(t.social.unshared); }
    if (!shareMeal(id, p)) return;
    meal = { ...meal, share: db.get('meal', id)?.share };
    toast(t.social.shared);
  }
  async function fix() {
    const said = note.trim();
    if (!id || !said || fixing) return;
    fixing = true;
    problem = '';
    const key = id, was = meal!, count = kcal;
    save();
    const r = await reads.fix(key, said);
    fixing = false;
    if (r) return void (problem = r === 'offline' ? t.review.offlineText : r === 'daily_limit' ? t.review.fixLimit : t.review.failedText);
    haptic('done');
    undoToast(t.review.fixed, () => { saveMeal(was, key); if (id === key) open(key); });
    if (id !== key) return;
    open(key);
    before = count;
  }

  const go = (to: typeof step) => { before = kcal; step = to; };
  function food(at: number) { haptic('tick'); opened = at; go('food'); }
  function checked() { const l = lines[opened]; if (l?.base.confidence === 'low') l.base = { ...l.base, confidence: 'high' }; go('meal'); }
  function drop(at: number) {
    const list = lines, [l] = list.splice(at, 1);
    if (step === 'food') go('meal');
    said = undoToast(t.meal.removed(l.base.name), Object.assign(() => { if (lines === list) list.splice(at, 0, l); }, { of: 'food' })); // each opening has a list of its own
  }
  /** another food, at the amount of the one it stands in for */
  const pick = (at: number | null) => (cards.write = { grams: at === null ? undefined : items[at]?.grams, pick: (i) => { const l = { ...lineOf(i), factor: 1 / whole }; if (at === null) lines.push(l); else { lines[at] = l; go('meal'); } } });

  const HEAD = $derived({ meal: name, food: items[opened]?.name ?? name, wrong: t.meal.wrong, map: t.social.onMap, mark: t.meal.mark });
</script>

{#snippet footer()}
  {#if step === 'food'}<Button variant="primary" size="lg" full onclick={checked} data-testid="item-done">{t.meal.done}</Button>
  {:else if step === 'wrong'}<Button variant="primary" size="lg" full type="submit" form="meal-fix" disabled={!note.trim() || fixing} data-testid="meal-fix-send"><span class={fixing ? 'animate-breathe' : ''}>{fixing ? t.review.fixing : t.review.fixSend}</span></Button>
  {:else if step !== 'meal'}<Button variant="primary" size="lg" full onclick={() => go('meal')} data-testid="step-done">{t.meal.done}</Button>
  {:else if !id}<Button variant="primary" size="lg" full disabled={!items.length} onclick={log} data-testid="plate-add">{t.search.add(num(kcal))}</Button>
  {:else}<Button variant="primary" size="lg" full disabled={!items.length} onclick={() => { if (changed) haptic('done'); close(); }} data-testid="meal-save">{t.meal.done}</Button>{/if}
{/snippet}

<Floating
  bind:open={() => cards.meal !== null || cards.plate !== null, (v) => { if (!v) close(); }} title={HEAD[step]} bare={step === 'meal'} testid="meal-card" {footer} {step}
  onback={step === 'meal' ? undefined : () => go('meal')} backLabel={t.scan.back}
>
  {#if !meal}<!-- nothing to show -->
  {:else if step === 'food' && lines[opened]}
    <FoodStep bind:line={lines[opened]} {whole} onreplace={() => pick(opened)} onremove={() => drop(opened)} />
  {:else if step === 'wrong'}
    <form id="meal-fix" onsubmit={(e) => { e.preventDefault(); void fix(); }} data-testid="meal-fix">
      <p class="text-callout text-ink-2">{t.review.fixLine}</p>
      <div class="bg-surface-2 focus-within:ring-ink mt-4 flex items-end rounded-md p-1.5 focus-within:ring-2">
        <textarea rows="3" maxlength="300" enterkeyhint="send" aria-label={t.review.fix} bind:value={note} placeholder={t.review.fixHint} class="placeholder:text-ink-3 min-w-0 flex-1 resize-none bg-transparent px-3 py-2 outline-none" data-testid="meal-fix-text" onkeydown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void fix(); } }} {@attach (el) => el.focus({ preventScroll: true })}></textarea>
        <Mic ontext={(s) => (note = `${note.trim()} ${s}`.trim().slice(0, 300))} onnote={(s) => (heard = s)} />
      </div>
      <p class="text-callout text-ink-2 mt-2 empty:hidden" aria-live="polite">{heard}</p>
      <p class="text-callout text-alert mt-2 empty:hidden" role="alert">{problem}</p>
    </form>
  {:else if step === 'map' && id}
    <ShareToMap file={reads.extra.get(id)?.original ?? null} checked={!!meal.share} title={t.social.onMap} line={t.social.loggedLine} onplace={place} testid="meal-share" />
  {:else if step === 'mark'}
    <p class="text-callout text-ink-2">{t.meal.markLine}</p>
    <div class="-mx-1.5 mt-3 grid grid-cols-6 gap-y-1" role="group" aria-label={t.meal.mark} {@attach dot('behind')}>
      {#each Object.entries(t.meal.marks) as [k, word] (k)}
        {@const on = (mark ?? drawn) === k}
        <button type="button" class="press relative mx-auto grid size-12 place-items-center rounded-full transition-colors duration-[var(--d-settle)] {on ? 'text-canvas' : 'text-ink'}" aria-label={word} aria-pressed={on} onclick={() => { haptic(); mark = k === drawn ? undefined : k; }} data-testid="mark-{k}"><FoodMark items={[]} mark={k} size={26} /></button>
      {/each}
    </div>
  {:else}
    {#if pic}
      <div class="p-2 pb-0">{#key pic}<div bind:this={plate}><Thumb id={pic} class="short:h-28 h-[26svh] w-full rounded-[calc(var(--r-xl)-8px)]" onmiss={() => (lost = true)}>{#snippet fallback()}<Skeleton class="short:h-28 h-[26svh] w-full rounded-[calc(var(--r-xl)-8px)]" />{/snippet}</Thumb></div>{/key}</div>
    {/if}
    <div class="px-6 pb-5 {pic ? 'pt-4' : 'pt-6'}">
      <div class="flex items-start gap-3">
        <div class="min-w-0 flex-1">
          <!-- the name is as tall as its words: the field lies on them -->
          <div class="has-[textarea:focus]:bg-surface-2 has-[textarea:focus]:ring-ink relative -mx-2.5 -my-2.5 rounded-md has-[textarea:focus]:ring-2">
            <span class="text-heading invisible block py-2.5 pr-9 pl-2.5 break-words whitespace-pre-wrap" aria-hidden="true">{title || items[0]?.name || ' '}</span>
            <textarea rows="1" maxlength="120" enterkeyhint="done" aria-label={t.meal.name} placeholder={items[0]?.name ?? ''} class="peer text-heading placeholder:text-ink absolute inset-0 size-full resize-none overflow-hidden bg-transparent py-2.5 pr-9 pl-2.5 break-words outline-none" bind:this={field} value={title}
              oninput={(e) => (title = e.currentTarget.value.replace(/\n/g, ' '))} onkeydown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }} data-testid="meal-title"></textarea>
            <!-- a tap in the name puts the caret there; the pencil takes the whole name, to write another over it -->
            <button type="button" class="text-ink-3 absolute top-0.5 right-0 grid size-11 place-items-center transition-opacity duration-[var(--d-fade)] peer-focus:pointer-events-none peer-focus:opacity-0" aria-label={t.meal.rename} onclick={() => { field?.focus(); field?.select(); }} data-testid="meal-rename"><Pencil size={16} strokeWidth={2} /></button>
          </div>
          <p class="text-display num mt-1.5" data-testid="meal-total"><Count value={kcal} from={before} /> <span class="text-subhead text-ink-3 font-normal">{t.after.kcal}</span></p>
        </div>
        {#if !pic}<button type="button" class="press size-16 flex-none rounded-full" aria-label={t.meal.mark} onclick={() => go('mark')} bind:this={plate} data-testid="meal-mark"><Plate><FoodMark {items} {title} {mark} size={28} /></Plate></button>{/if}
      </div>
      <p class="text-callout text-ink-2 mt-1"><Facts facts={[t.after.proteinN(num(sum.protein, 0)), t.after.carbsN(num(sum.carbs, 0)), t.after.fatN(num(sum.fat, 0))]} /></p>
      {#if meal.ai && !touched && meal.items.some((i) => i.confidence)}<p class="text-callout text-ink-2 mt-2" data-testid="meal-read">{meal.thumb ? t.meal.read.photo : t.meal.read.text} {sure}</p>{/if}

      <div class="-mx-2 mt-2"><Segmented bind:value={part} label={t.meal.howMuch} options={PARTS.map(([value]) => ({ value: value as string, label: t.meal.parts[value] }))} /></div>

      <div class="mt-1" data-testid="meal-items">
        {#each lines as l, i (l)}
          {@const it = items[i]}
          <SwipeRow ondelete={() => drop(i)} surface>
            <button type="button" class="group flex min-h-15 w-full items-center gap-3 py-2 text-left" onclick={() => food(i)} data-testid="meal-item">
              <span class="min-w-0 flex-1">
                <span class="text-body line-clamp-2 block leading-[1.3] font-medium">{it.name}</span>
                {#if it.grams}<span class="text-callout text-ink-2 num block"><Count value={it.kcal} /> {t.after.kcal}{#if it.confidence === 'low'}<span class="text-ink-3">{' '}{t.meal.guess.toLowerCase()}</span>{/if}</span>{/if}
              </span>
              <span class="bg-surface-2 group-active:bg-surface-3 text-callout num flex min-h-9 flex-none items-center gap-1 rounded-full pr-2 pl-3.5 font-medium" data-testid="item-amount"><span><Count value={it.grams ?? it.kcal} /> <span class="text-ink-3 font-normal">{it.grams ? t.after.g : t.after.kcal}</span></span><ChevronRight class="text-ink-3" size={16} strokeWidth={2} aria-hidden="true" /></span>
            </button>
          </SwipeRow>
        {:else}<p class="text-callout text-ink-2 py-3" data-testid="meal-empty">{t.meal.empty}</p>{/each}
      </div>
      <div class="mt-2 flex flex-wrap gap-2">
        <Button size="sm" disabled={lines.length >= 30} onclick={() => pick(null)} data-testid="meal-add-item"><Plus size={16} strokeWidth={2.25} aria-hidden="true" />{t.meal.addItem}</Button>
        {#if id && (meal.method === 'photo' || meal.method === 'text')}<Button size="sm" onclick={() => go('wrong')} data-testid="meal-wrong">{t.meal.wrong}</Button>{/if}
      </div>

      {#if id}<div class="border-line mt-4 border-t pt-2"><When bind:date bind:time testid="meal" /></div>{/if}
      <div class="mt-4 grid {id ? 'grid-cols-3' : 'grid-cols-1'}">
        <Act label={kept ? t.meal.kept : t.meal.keep} long={t.meal.keepLong} pressed={!!kept} disabled={!items.length} onclick={keep} testid="meal-keep"><Bookmark size={21} strokeWidth={2} fill={kept ? 'currentColor' : 'none'} /></Act>
        {#if id}
          {#if own}<Act label={meal.share ? t.meal.onMap : t.meal.map} long={t.social.onMap} onclick={() => go('map')} testid="meal-map"><MapPin size={21} strokeWidth={2} fill={meal.share ? 'currentColor' : 'none'} /></Act>
          {:else}<Act label={t.meal.photo}>{#snippet over()}<input type="file" accept="image/*" class="absolute inset-0 opacity-0" aria-label={t.meal.photoLong} onchange={photo} data-testid="meal-photo" />{/snippet}<ImagePlus size={21} strokeWidth={2} /></Act>{/if}
          <Act label={t.meal.delete} long={t.meal.deleteLong} danger onclick={remove} testid="meal-delete"><Trash size={21} strokeWidth={2} /></Act>
        {/if}
      </div>
    </div>
  {/if}
</Floating>
