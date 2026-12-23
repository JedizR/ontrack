<!-- Everything eaten before, once each, newest first, and the meals saved on purpose. One tap puts one on the day. -->
<script lang="ts">
  import Plus from '@lucide/svelte/icons/plus';
  import Bookmark from '@lucide/svelte/icons/bookmark';
  import Floating from '$ui/Floating.svelte';
  import Row from '$ui/Row.svelte';
  import SwipeRow from '$ui/SwipeRow.svelte';
  import Segmented from '$ui/Segmented.svelte';
  import { cards } from '$ui/cards.svelte';
  import { view } from '$ui/view.svelte';
  import { haptic } from '$ui/haptics';
  import { undoToast } from '$ui/toast.svelte';
  import { db } from '$data/store.svelte';
  import { reads } from '$data/reads.svelte';
  import { deleteMeal, deleteSaved, logAgain, logSaved } from '$data/actions';
  import { recentMeals, titleOf, totals } from '$core/day';
  import { shortDate, stampOn } from '$core/dates';
  import { num } from '$core/format';
  import * as t from '$words';
  import type { Meal } from '$core/records';
  import Thumb from './Thumb.svelte';
  import { ICON } from './icons';

  let tab = $state<'all' | 'saved'>('all');
  let find = $state('');
  let most = $state(40); // rows drawn; the rest as they are scrolled to
  $effect(() => { if (cards.again) { find = ''; tab = 'all'; most = 40; } });

  const q = $derived(find.trim().toLowerCase());
  const has = (m: { title: string; items: Meal['items'] }) => !q || [m.title, ...m.items.map((i) => i.name)].some((s) => s.toLowerCase().includes(q));
  const all = $derived(cards.again ? recentMeals(db.live('meal').filter((r) => r.data.method !== 'supplement'), Infinity).filter((r) => has(r.data)) : []);
  const saved = $derived([...db.live('saved')].sort((a, b) => b.data.uses - a.data.uses || b.data.lastUsedAt.localeCompare(a.data.lastUsedAt)));
  const kcal = (items: Meal['items']) => num(Math.round(totals(items).kcal));

  function log(name: string, undo: (() => void) | null, id?: string) {
    if (!undo) return;
    haptic();
    if (id) reads.fresh = id;
    cards.again = false;
    undoToast(t.add.logged(name), undo);
  }
  function again(m: Meal) {
    const id = logAgain(m, view.date, stampOn(view.date));
    log(titleOf(m), () => { deleteMeal(id); }, id);
  }
  const more = (el: HTMLElement) => { const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) most += 40; }); io.observe(el); return () => io.disconnect(); };
</script>

{#snippet plus(name: string, onclick: () => void)}
  <button type="button" class="press bg-surface-2 active:bg-surface-3 -mr-1 grid size-11 flex-none place-items-center rounded-full" aria-label={t.add.again(name)} {onclick} data-testid="again-add"><Plus size={20} strokeWidth={2.25} /></button>
{/snippet}

<Floating bind:open={cards.again} title={t.meals.title} testid="again-card">
  {#if saved.length}<div class="mb-3"><Segmented bind:value={tab} label={t.add.listLabel} options={[{ value: 'all', label: t.add.recent }, { value: 'saved', label: t.add.saved }]} /></div>{/if}
  <input type="search" bind:value={find} placeholder={t.meals.find} aria-label={t.meals.find} enterkeyhint="search" class="field mb-1 appearance-none" data-testid="again-find" />
  {#if tab === 'saved' && saved.length}
    {#each saved.filter((r) => has(r.data)) as { id, data: s } (id)}
      <SwipeRow ondelete={() => undoToast(t.saved.deleted(titleOf(s)), deleteSaved(id))} testid="saved-row" surface>
        <Row title={titleOf(s)} caption={t.saved.items(num(s.items.length))} value={kcal(s.items)} unit={t.after.kcal}>
          {#snippet leading()}<div class="bg-surface-2 text-ink-2 grid size-full place-items-center"><Bookmark size={22} strokeWidth={1.9} /></div>{/snippet}
          {#snippet trailing()}{@render plus(titleOf(s), () => log(titleOf(s), logSaved(id, view.date, stampOn(view.date))))}{/snippet}
        </Row>
      </SwipeRow>
    {/each}
  {:else}
    {#each all.slice(0, most) as { id, data: m } (id)}
      {@const Icon = ICON[m.method]}
      <Row title={titleOf(m)} caption={t.meals.last(shortDate(m.date))} value={kcal(m.items)} unit={t.after.kcal} testid="again-row-all">
        {#snippet leading()}{#snippet icon()}<div class="bg-surface-2 text-ink-2 grid size-full place-items-center"><Icon size={22} strokeWidth={1.9} /></div>{/snippet}{#if m.thumb}<Thumb {id} class="size-full" fallback={icon} />{:else}{@render icon()}{/if}{/snippet}
        {#snippet trailing()}{@render plus(titleOf(m), () => again(m))}{/snippet}
      </Row>
    {:else}<p class="text-callout text-ink-2 py-5" data-testid="again-empty">{q ? t.meals.none : t.add.noRecent}</p>{/each}
    {#if all.length > most}<div {@attach more} class="h-10"></div>{/if}
  {/if}
</Floating>
