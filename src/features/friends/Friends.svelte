<!-- Friends, one full screen place: today's table, who logged this week, the food map, and the people themselves. -->
<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { fade } from 'svelte/transition';
  import Plus from '@lucide/svelte/icons/plus';
  import X from '@lucide/svelte/icons/x';
  import Floating from '$ui/Floating.svelte';
  import Box from '$ui/Box.svelte';
  import BoxHead from '$ui/BoxHead.svelte';
  import Button from '$ui/Button.svelte';
  import Row from '$ui/Row.svelte';
  import Skeleton from '$ui/Skeleton.svelte';
  import { cards } from '$ui/cards.svelte';
  import { glide } from '$ui/glide';
  import { dur } from '$ui/haptics';
  import { acceptFriend, declineFriend, removeFriend } from '$data/actions';
  import { friends, me, refreshFriends, refreshMeals, shared, useInvite } from '$data/friends.svelte';
  import { db } from '$data/store.svelte';
  import type { Friend, SharedMeal } from '$data/backend/types';
  import { num } from '$core/format';
  import * as t from '$words';
  import AddCard from './AddCard.svelte';
  import Avatar from './Avatar.svelte';
  import FoodMap from './FoodMap.svelte';
  import FriendCard from './FriendCard.svelte';
  import Photo from './Photo.svelte';
  import PinCard from './PinCard.svelte';
  import Table from './Table.svelte';
  import Week from './Week.svelte';
  import { forgetPhotos } from './photos';
  import { act } from './say';

  let ready = $state(false); // the first opening loads this file: a beat later it grows out of the finger like any other
  onMount(() => { ready = true; });
  const open = $derived(ready && cards.friends);
  const social = $derived(db.get('social', 'social'));
  const is = (s: Friend['status']) => friends.list.filter((f) => f.status === s).sort((a, b) => a.name.localeCompare(b.name));
  const incoming = $derived(is('incoming')), accepted = $derived(is('friend')), outgoing = $derived(is('outgoing'));
  const people = $derived(accepted.map((f) => f.id));
  const pins = $derived(shared());

  let map = $state(false), add = $state(false), typed = $state('');
  let friend = $state.raw<Friend | null>(null), meals = $state.raw<SharedMeal[] | null>(null);
  const openMeals = (m: SharedMeal[]) => (meals = m);
  const addFriend = (handle = '') => { typed = handle; add = true; };

  // a request came or was answered: what stands below slides to its new place
  let box = $state<HTMLElement>();
  $effect.pre(() => { void incoming.length; untrack(() => { if (box) void glide(box, () => {}); }); });

  $effect(() => { if (open && social) untrack(() => void refreshFriends()); });
  // the app asks for the list every minute: while this is open, what they share comes with it
  $effect(() => { void friends.list; if (open) untrack(() => void refreshMeals()); });
  $effect(() => { if (open) return forgetPhotos; });
  $effect(() => { if (open && social && friends.invited) untrack(() => { const h = useInvite(); if (h && h !== social.handle) addFriend(h); }); });
  $effect(() => { if (friend && friends.status === 'ready' && !people.includes(friend.id)) friend = null; }); // removed, here or by them
</script>

{#snippet face(p: { name: string; photo?: string | null }, local?: string)}<Avatar name={p.name} path={local ? null : p.photo} {local} size="row" />{/snippet}

<Floating bind:open={() => open, (v) => (cards.friends = v)} full title={t.social.open} testid="friends-place">
  <div class="flex flex-col gap-8" bind:this={box}>
    {#if social}
      <div class="flex flex-col gap-3">
        {#each incoming as p (p.id)}
          <div in:fade={{ duration: dur('--d-move') }} data-glide={p.id}>
            <Row title={p.name} testid="request">
              {#snippet caption()}<span class="block truncate">{t.social.handle(p.handle)}</span>{t.social.wants}{/snippet}
              {#snippet leading()}{@render face(p)}{/snippet}
              {#snippet trailing()}
                <Button size="sm" variant="primary" onclick={() => act(acceptFriend(p.id), t.social.nowFriends(p.name))} data-testid="request-accept">{t.social.accept}</Button>
                <button type="button" class="press text-ink-2 active:bg-surface-2 -mx-2 grid size-11 flex-none place-items-center rounded-full" aria-label={t.social.decline(p.name)} onclick={() => act(declineFriend(p.id))} data-testid="request-decline"><X size={20} strokeWidth={2} /></button>
              {/snippet}
            </Row>
          </div>
        {/each}
        <div data-glide="table"><Table {people} onopen={openMeals} onadd={() => addFriend()} /></div>
      </div>
      {#if friends.weeks}<div data-glide="week"><Week people={[me(), ...people]} /></div>{/if}
    {:else}
      <Box data-testid="friends-setup">
        <div class="mb-5 flex gap-2" aria-hidden="true">{#each [0, 1, 2] as i (i)}<span class="border-track bg-canvas size-16 rounded-full border-[6px]"></span>{/each}</div>
        <BoxHead title={t.social.setup} line={friends.invited ? t.social.invited(friends.invited) : t.social.setupLine}>{#snippet action()}<Button variant="primary" onclick={() => { cards.profile = {}; }} data-testid="friends-setup-open">{t.social.setupAction}</Button>{/snippet}</BoxHead>
      </Box>
    {/if}

    <!-- a drawing, not a map: the map itself loads when it opens -->
    <button type="button" class="press bg-surface-2 relative h-40 w-full flex-none overflow-hidden rounded-lg text-left" onclick={() => (map = true)} data-testid="open-map" data-glide="map">
      <svg viewBox="0 0 350 160" preserveAspectRatio="xMidYMid slice" class="stroke-canvas absolute inset-0 size-full" fill="none" aria-hidden="true"><path stroke-width="11" d="M-10 108C80 92 130 132 210 102S320 44 370 58" /><path stroke-width="5" d="M70-10 98 180M180-10C176 60 216 96 206 180M292-10 262 180M-10 40C90 54 200 22 370 14M-10 156 128 112M206 104 370 150" /></svg>
      {#each pins.slice(0, 3) as m, i (m.owner + m.mealId)}<span class="border-snow absolute size-15 overflow-hidden rounded-full border-[3px] {['top-6 left-[48%]', 'top-16 left-[74%]', 'top-4 left-[16%]'][i]}"><Photo meal={m} class="size-full" /></span>{/each}
      <span class="absolute bottom-4 left-5"><span class="text-subhead block">{t.social.map}</span>{#if pins.length}<span class="text-callout text-ink-2 num block">{t.social.mapCount(num(pins.length))}</span>{/if}</span>
    </button>

    {#if social}
      <section aria-labelledby="people-title" data-testid="people" data-glide="people">
        <h3 id="people-title" class="text-subhead mb-1">{t.social.people}</h3>
        <Row title={social.name} caption={t.social.handle(social.handle)} onclick={() => { cards.profile = {}; }} chevron testid="people-me">{#snippet leading()}{@render face(social, social.photo)}{/snippet}</Row>
        {#each accepted as f (f.id)}<Row title={f.name} caption={t.social.handle(f.handle)} onclick={() => (friend = f)} chevron testid="friend">{#snippet leading()}{@render face(f)}{/snippet}</Row>{/each}
        {#each outgoing as p (p.id)}
          <Row title={p.name} caption={t.social.sent} testid="sent">
            {#snippet leading()}{@render face(p)}{/snippet}
            {#snippet trailing()}<Button variant="plain" size="sm" class="-mr-4" onclick={() => act(removeFriend(p.id))} data-testid="sent-withdraw">{t.social.withdraw}</Button>{/snippet}
          </Row>
        {/each}
        {#if friends.status === 'loading' && !friends.list.length}<div class="flex items-center gap-3 py-1.5"><Skeleton class="size-12 rounded-full" /><Skeleton class="h-5 w-32 rounded-xs" /></div>{/if}
        {#if friends.status === 'offline' || friends.status === 'auth'}<p class="text-callout text-ink-2 py-2" role="status" data-testid="people-message">{friends.status === 'offline' ? t.social.offline : t.social.signedOut}</p>
        {:else}
          {#if !['idle', 'loading', 'ready'].includes(friends.status)}<p class="text-callout text-ink-2 pt-2" role="status" data-testid="people-message">{t.social.failed} <button type="button" class="text-ink min-h-11 px-2 font-medium" onclick={() => void refreshFriends()}>{t.social.retry}</button></p>{/if}
          <Row title={t.social.addFriend} caption={friends.status === 'ready' && !friends.list.length ? t.social.noFriends : undefined} onclick={() => addFriend()} testid="add-friend">{#snippet leading()}<span class="bg-surface-2 grid size-12 place-items-center rounded-full"><Plus size={22} strokeWidth={2} aria-hidden="true" /></span>{/snippet}</Row>
        {/if}
      </section>
    {/if}
  </div>
</Floating>

<FoodMap bind:open={map} onopen={openMeals} />
<FriendCard bind:friend onopen={openMeals} />
<PinCard bind:meals />
<AddCard bind:open={add} bind:typed handle={social?.handle ?? ''} />
