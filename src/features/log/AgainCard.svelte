<!-- What this person eats: supplements, what they have around this time, what they kept, and everything before. The plus puts
     one on the day as it was; the row opens it first, to have half of it or to change it. -->
<script lang="ts">
  import Floating from '$ui/Floating.svelte';
  import SwipeRow from '$ui/SwipeRow.svelte';
  import { cards } from '$ui/cards.svelte';
  import { view } from '$ui/view.svelte';
  import { haptic } from '$ui/haptics';
  import { toss } from '$ui/toss';
  import { undoToast } from '$ui/toast.svelte';
  import { db } from '$data/store.svelte';
  import { prefs } from '$data/prefs.svelte';
  import { reads } from '$data/reads.svelte';
  import { deleteMeal, deleteSaved, logAgain, logSaved, logSupplement } from '$data/actions';
  import { photoOf, recentMeals, titleOf, totals, usualMeals } from '$core/day';
  import { stampOn } from '$core/dates';
  import { noCalories, supplementItems } from '$core/supplements';
  import { loadFoods, type Food } from '$core/tables/foods';
  import { num } from '$core/format';
  import * as t from '$words';
  import type { Meal, Supplement } from '$core/records';
  import AddRow, { plateOf } from './AddRow.svelte';

  type Dish = Pick<Meal, 'title' | 'items'>;
  let find = $state('');
  let most = $state(30); // rows drawn; the rest as they are scrolled to
  let foods = $state.raw<Food[]>([]); // a supplement's milk
  $effect(() => { if (cards.again) { find = ''; most = 30; if (db.live('supplement').some((s) => s.data.lastMix)) void loadFoods().then((f) => (foods = f), () => undefined); } });

  const q = $derived(find.trim().toLowerCase());
  const has = (m: Dish) => !q || [m.title, ...m.items.map((i) => i.name)].some((s) => s.toLowerCase().includes(q));
  const same = (m: Dish) => `${m.title}|${Math.round(totals(m.items).kcal)}`;
  const eaten = $derived(cards.again ? db.live('meal').filter((r) => r.data.method !== 'supplement' && r.data.items.length) : []);
  const tubs = $derived(cards.again && !q ? [...db.live('supplement')].sort((a, b) => b.updatedAt - a.updatedAt) : []);
  const kept = $derived([...db.live('saved')].filter((r) => has(r.data)).sort((a, b) => b.data.uses - a.data.uses || b.data.lastUsedAt.localeCompare(a.data.lastUsedAt)));
  const mine = $derived(new Set(kept.map((r) => same(r.data))));
  const now = $derived(q ? [] : usualMeals(eaten, view.time, true).filter((r) => !mine.has(same(r.data))).slice(0, 4));
  const shown = $derived(new Set([...mine, ...now.map((r) => same(r.data))]));
  const earlier = $derived(recentMeals(eaten, Infinity).filter((r) => has(r.data) && !shown.has(same(r.data))));

  /** on the day: its plate flies there from the row that was tapped */
  function log(e: Event, name: string, made: { id: string; undo: () => void } | null) {
    if (!made) return;
    haptic();
    if (prefs.tab !== 0) prefs.tab = 0;
    reads.fresh = made.id;
    void toss(plateOf(e), () => document.querySelector(`[data-pic="${made.id}"]`));
    cards.again = false;
    undoToast(name, made.undo);
  }
  function again(e: Event, id: string, m: Meal) {
    const now = logAgain(id, m, view.date, stampOn(view.date));
    log(e, t.add.logged(titleOf(m)), { id: now, undo: () => { deleteMeal(now); } });
  }
  const milkOf = (s: Supplement) => { const food = s.lastMix && foods.find((f) => f.id === s.lastMix!.foodId); return food ? { food, grams: s.lastMix!.grams, mine: db.get('food', food.id)?.per100 } : undefined; };
  /** as it was taken last time; its card instead when the milk it goes with is not here */
  function scoop(e: Event, id: string, s: Supplement) {
    const milk = milkOf(s);
    if (s.lastMix && !milk) return void (cards.supplement = { id });
    log(e, noCalories(s) ? t.supplement.tookToast(s.name) : t.add.logged(s.name), logSupplement(id, s.lastScoops, milk ?? null, view.date, stampOn(view.date)));
  }
  const kcal = (items: Meal['items']) => `${num(Math.round(totals(items).kcal))} ${t.after.kcal}`;
  const more = (el: HTMLElement) => { const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) most += 40; }); io.observe(el); return () => io.disconnect(); };
</script>

{#snippet head(words: string)}<h3 class="text-callout text-ink-2 mt-4 mb-1 font-medium">{words}</h3>{/snippet}
{#snippet meals(list: typeof eaten)}
  {#each list as { id, data: m } (id)}
    <AddRow title={titleOf(m)} items={m.items} pic={photoOf(id, m)} mark={m.mark} facts={[kcal(m.items)]} onopen={() => (cards.plate = { title: m.title, items: m.items, pic: photoOf(id, m), part: m.part, mark: m.mark })} onadd={(e) => again(e, id, m)} testid="again" />
  {/each}
{/snippet}

<Floating bind:open={cards.again} title={t.meals.title} testid="again-card">
  {#if q || eaten.length + kept.length > 6}<input type="search" bind:value={find} placeholder={t.meals.find} aria-label={t.meals.find} enterkeyhint="search" class="field mb-1 appearance-none" data-testid="again-find" />{/if}
  {#each tubs as { id, data: s } (id)}
    {@const items = supplementItems(id, s, s.lastScoops, milkOf(s))}
    <AddRow title={s.name} {items} facts={[t.supplement.amount(num(s.lastScoops, 1), !!s.lastMix), !noCalories(s) && kcal(items)]} onopen={() => (cards.supplement = { id })} onadd={(e) => scoop(e, id, s)} testid="again-supplement" />
  {/each}
  {#if now.length}{@render head(t.meals.now)}{@render meals(now)}{/if}
  {#if kept.length}
    {@render head(t.meals.kept)}
    {#each kept as { id, data: s } (id)}
      <SwipeRow ondelete={() => undoToast(t.saved.deleted(titleOf(s)), deleteSaved(id))} testid="saved-row" surface>
        <AddRow title={titleOf(s)} items={s.items} pic={s.pic} mark={s.mark} facts={[kcal(s.items), s.items.length > 1 && t.saved.items(num(s.items.length))]} onopen={() => (cards.plate = { title: s.title, items: s.items, pic: s.pic, mark: s.mark, saved: id })} onadd={(e) => log(e, t.add.logged(titleOf(s)), logSaved(id, view.date, stampOn(view.date)))} testid="saved" />
      </SwipeRow>
    {/each}
  {/if}
  {#if earlier.length}
    {#if now.length || kept.length}{@render head(t.meals.earlier)}{/if}
    {@render meals(earlier.slice(0, most))}
    {#if earlier.length > most}<div {@attach more} class="h-10"></div>{/if}
  {:else if !now.length && !kept.length && !tubs.length}<p class="text-callout text-ink-2 py-3" data-testid="again-empty">{q ? t.meals.none : t.add.noRecent}</p>{/if}
</Floating>
