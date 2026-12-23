<!-- Today's table: a plate for everyone who shared a meal today, yours nearest you. Who has not is an empty place, nothing
     more. When every place has a plate the table is full, and says so once. -->
<script lang="ts" module>
  let partied = ''; // the day the full table was celebrated
</script>
<script lang="ts">
  import Camera from '@lucide/svelte/icons/camera';
  import Plus from '@lucide/svelte/icons/plus';
  import Box from '$ui/Box.svelte';
  import Burst from '$ui/Burst.svelte';
  import Floating from '$ui/Floating.svelte';
  import { cards } from '$ui/cards.svelte';
  import { flip } from 'svelte/animate';
  import { dur, pop } from '$ui/haptics';
  import { spring } from '$ui/stage.svelte';
  import { toast } from '$ui/toast.svelte';
  import { view } from '$ui/view.svelte';
  import { shareMeal } from '$data/actions';
  import { db } from '$data/store.svelte';
  import { reads } from '$data/reads.svelte';
  import { friends, me, shared, whoOf } from '$data/friends.svelte';
  import type { SharedMeal } from '$data/backend/types';
  import type { Position } from '$data/geo';
  import { titleOf } from '$core/day';
  import { table } from '$core/friends';
  import { num } from '$core/format';
  import * as t from '$words';
  import ShareToMap from '$features/log/ShareToMap.svelte';
  import Thumb from '$features/log/Thumb.svelte';
  import Photo from './Photo.svelte';

  let { people, onopen, onadd }: { /** accepted friends' ids */ people: string[]; onopen: (meals: SharedMeal[]) => void; onadd: () => void } = $props();

  const SEATS = 12; // shortcut: this many places, the ones with a plate first; scroll the table once groups are bigger
  const all = $derived(table(whoOf(me()), people.map(whoOf), shared(), view.today));
  const alone = $derived(friends.status === 'ready' && !people.length);
  const seats = $derived(all.slice(0, SEATS));
  const places = $derived(seats.length + (alone ? 1 : 0));
  const size = $derived(places < 4 ? 88 : places < 5 ? 80 : places < 9 ? 62 : 46);
  const on = $derived(all.filter((s) => s.meals.length).length);
  const full = $derived(all.length > 1 && on === all.length);
  // your own photo that is not on the table yet: being read, or logged and not shared
  const reading = $derived(reads.list.find((r) => r.date === view.today && r.kind === 'photo' && r.state === 'reading'));
  const unshared = $derived(db.live('meal').filter((r) => r.data.date === view.today && r.data.thumb && !r.data.share).sort((a, b) => b.data.at.localeCompare(a.data.at))[0]);

  let sharing = $state<string | null>(null);
  function share(p: Position | null) {
    if (!p || !sharing || !shareMeal(sharing, p)) return;
    sharing = null;
    toast(t.social.shared);
  }

  let party = $state(false);
  $effect(() => { if (full && partied !== view.today) { partied = view.today; party = true; } });

  // the places on the round, yours at the bottom, the others clockwise from you; 26 is room for the name under a plate
  const r = $derived(`(50cqw - ${size / 2 + 26}px)`);
  const at = (i: number) => {
    const a = Math.PI * (0.5 + (2 * i) / places);
    return `width: ${size}px; height: ${size}px; translate: calc(-50% + ${Math.cos(a).toFixed(4)} * ${r}) calc(-50% + ${Math.sin(a).toFixed(4)} * ${r})`;
  };
  // an odd number leaves the top of the table bare: the round sits that much higher
  const up = $derived(places % 2 ? (1 - Math.cos(Math.PI / places)) / 2 : 0);
  const PLACE = 'absolute top-1/2 left-1/2 transition-[translate] duration-[var(--d-move)] ease-[var(--spring)]';
  const PLATE = 'bg-track block size-full rounded-full p-1.5'; // the rim round the food
  const EMPTY = 'grid size-full place-items-center rounded-full border-[1.5px]';
</script>

{#snippet tag(words: string, act = false)}
  <span class="text-caption absolute top-full left-1/2 -translate-x-1/2 rounded-full font-medium {act ? 'bg-action text-on-action mt-0.5 px-2 whitespace-nowrap' : 'mt-1 max-w-[calc(100%+24px)] truncate'}">{words}</span>
{/snippet}

<Box class="p-2.5!" aria-label={t.social.table} data-testid="table">
  <div class="bg-canvas @container relative mx-auto aspect-square w-full max-w-90 rounded-full">
    <div class="absolute inset-0" style="translate: 0 calc(-8px - {up.toFixed(4)} * {r})">
      {#each seats as s, i (s.id)}
        <div class={PLACE} style={at(i)} animate:flip={{ duration: dur('--d-move'), easing: spring }} data-testid={i ? 'seat' : 'seat-me'} data-on={!!s.meals.length}>
          {#if s.meals.length}
            <button type="button" class="press {PLATE}" aria-label={t.social.seatFull(s.name, s.meals[0].title)} onclick={() => onopen(s.meals)}><Photo meal={s.meals[0]} class="size-full rounded-full" />{@render tag(s.name)}</button>
          {:else if i}
            <span class="{EMPTY} border-line-strong text-heading text-ink-3" role="img" aria-label={t.social.seatEmpty(s.name)}>{s.name.trim().charAt(0).toUpperCase()}</span>
          {:else if reading}
            <span class={PLATE} data-pic={reading.id}><img src={reads.pics[reading.id]} alt="" class="animate-breathe size-full rounded-full object-cover" />{@render tag(t.social.reading)}</span>
          {:else if unshared}
            <button type="button" class="press {PLATE}" data-pic={unshared.id} aria-label={t.social.seatShare(titleOf(unshared.data))} onclick={() => (sharing = unshared.id)}><Thumb id={unshared.id} class="size-full rounded-full opacity-50" />{@render tag(t.social.shareYours, true)}</button>
          {:else}
            <button type="button" class="press active:bg-surface-2 {EMPTY} border-edge" aria-label={t.social.seatAdd} onclick={() => { view.date = view.today; cards.add = true; }}><Camera size={size / 3.4} strokeWidth={1.75} aria-hidden="true" />{@render tag(t.social.addYours)}</button>
          {/if}
        </div>
      {/each}
      {#if alone}<div class={PLACE} style={at(1)}><button type="button" class="press active:bg-surface-2 {EMPTY} border-edge border-dashed" aria-label={t.social.addFriend} onclick={onadd} data-testid="seat-add"><Plus size={26} strokeWidth={1.75} aria-hidden="true" /></button></div>{/if}

      <div class="pointer-events-none absolute inset-0 grid place-content-center justify-items-center text-center" role="status" data-testid="table-count">
        {#if full}
          <span class="bg-done relative mb-2 size-5 rounded-full" in:pop>{#if party}<Burst />{/if}</span>
          <p class="text-subhead">{t.social.tableFull}</p>
        {:else if alone}<p class="text-callout text-ink-2 max-w-32 text-balance">{t.social.tableAlone}</p>
        {:else if !people.length}<p class="text-callout text-ink-2 max-w-32">{friends.status === 'offline' ? t.social.tableOffline : ''}</p>
        {:else if on}
          <p class="text-heading num">{t.social.tableAt(num(on), num(all.length))}</p>
          <p class="text-caption text-ink-2">{t.social.tableLine}</p>
        {:else}<p class="text-callout text-ink-2 max-w-24">{t.social.table}</p>{/if}
      </div>
    </div>
  </div>
</Box>

<!-- one meal, one switch: the same one its own card has -->
<Floating bind:open={() => !!sharing, (v) => { if (!v) sharing = null; }} title={t.social.shareYours} testid="share-card">
  {#if sharing}
    <Thumb id={sharing} class="aspect-[4/3] w-full rounded-lg" />
    <ShareToMap file={reads.extra.get(sharing)?.original} title={t.social.onMap} line={t.social.loggedLine} onplace={share} testid="table-share" />
  {/if}
</Floating>
