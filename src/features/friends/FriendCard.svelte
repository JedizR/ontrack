<!-- A friend: the meals they shared and, while they show it, their program. Removing asks first: only their yes undoes it. -->
<script lang="ts">
  import Floating from '$ui/Floating.svelte';
  import Button from '$ui/Button.svelte';
  import Facts from '$ui/Facts.svelte';
  import Row from '$ui/Row.svelte';
  import Skeleton from '$ui/Skeleton.svelte';
  import { friendProgram, removeFriend } from '$data/actions';
  import { shared } from '$data/friends.svelte';
  import type { Friend, SharedMeal } from '$data/backend/types';
  import { shortDate, localDayOf } from '$core/dates';
  import { num } from '$core/format';
  import * as t from '$words';
  import Avatar from './Avatar.svelte';
  import Photo from './Photo.svelte';
  import { act } from './say';

  let { friend = $bindable(), onopen }: { friend: Friend | null; onopen: (meals: SharedMeal[]) => void } = $props();

  let removing = $state(false);
  let tries = $state(0);
  const program = $derived((void tries, friend && friendProgram(friend.id)));
  $effect(() => { if (friend) removing = false; });
  const meals = $derived(friend ? shared().filter((m) => m.owner === friend!.id) : []);
</script>

<Floating bind:open={() => !!friend, (v) => { if (!v) friend = null; }} full title={friend?.name ?? ''} testid="friend-card">
  {#if friend}
    <div class="flex flex-col gap-8">
      <Row title={t.social.handle(friend.handle)} caption={t.social.mapCount(num(meals.length))}>{#snippet leading()}<Avatar name={friend!.name} path={friend!.photo} size="row" />{/snippet}</Row>
      <section>
        <h3 class="text-subhead">{t.social.photos}</h3>
        <div class="mt-3 grid grid-cols-3 gap-2" data-testid="friend-photos">
          {#each meals as m (m.mealId)}<button type="button" class="press" aria-label="{m.title || t.social.sharedMeal}, {shortDate(localDayOf(m.takenAt))}" onclick={() => onopen([m])}><Photo meal={m} class="aspect-square w-full rounded-md" /></button>
          {:else}<p class="text-callout text-ink-2 col-span-3">{t.social.noPhotos}</p>{/each}
        </div>
      </section>
      <section data-testid="friend-program">
        <h3 class="text-subhead">{t.social.program}</h3>
        {#await program}<Skeleton class="mt-3 h-5 w-28 rounded-xs" /><Skeleton class="mt-2 h-4 w-44 rounded-xs" />
        {:then r}
          {#if r?.ok && r.value}
            {#if r.value.name}<p class="text-callout text-ink-2 mt-0.5">{r.value.name}</p>{/if}
            {#each [...r.value.sessions].sort((a, b) => a.weekday - b.weekday) as s (s.key)}
              <Row title={t.train.weekdays[s.weekday]} testid="friend-session">{#snippet caption()}<Facts facts={[s.name !== t.train.types[s.type] && s.name, t.train.types[s.type], t.after.minN(num(s.minutes))]} />{/snippet}</Row>
            {:else}<p class="text-callout text-ink-2 mt-1">{t.social.programEmpty}</p>{/each}
          {:else}
            <p class="text-callout text-ink-2 mt-1">{r?.ok ? t.social.programHidden(friend.name) : r?.error === 'offline' ? t.social.programOffline : t.social.programFailed}</p>
            {#if r && !r.ok && r.error !== 'offline'}<Button size="sm" class="mt-2" onclick={() => tries++}>{t.social.retry}</Button>{/if}
          {/if}
        {/await}
      </section>
      <Button variant="danger" class="-ml-5 self-start" onclick={() => (removing = true)} data-testid="friend-remove">{t.social.remove}</Button>
    </div>
  {/if}
</Floating>
<Floating bind:open={() => !!friend && removing, (v) => (removing = v)} title={t.social.removeTitle(friend?.name ?? '')} testid="friend-remove-card">
  <p class="text-body text-ink-2">{t.social.removeLine}</p>
  {#snippet footer()}<Button variant="danger" size="lg" full onclick={() => { if (friend) void act(removeFriend(friend.id), t.social.removed(friend.name)); }} data-testid="friend-remove-confirm">{t.social.remove}</Button>{/snippet}
</Floating>
