<!-- One thing eaten: its plate, its name, its number. While it is being read the dot runs round the plate's edge; the number
     then counts in where it stands. One that could not be read keeps its photo and offers the next step. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { fade } from 'svelte/transition';
  import Count from '$ui/Count.svelte';
  import Facts from '$ui/Facts.svelte';
  import Button from '$ui/Button.svelte';
  import { cards } from '$ui/cards.svelte';
  import { dur, ms } from '$ui/haptics';
  import { reads, type Read } from '$data/reads.svelte';
  import { undoToast } from '$ui/toast.svelte';
  import { photoOf, titleOf, totals } from '$core/day';
  import { timeOf } from '$core/dates';
  import { num } from '$core/format';
  import * as t from '$words';
  import type { Meal } from '$core/records';
  import Thumb from '$features/log/Thumb.svelte';
  import Plate from '$ui/Plate.svelte';
  import FoodMark from '$ui/FoodMark.svelte';
  import { hold } from '$ui/hold';

  let { id, meal, read, caption, onclick }: { id: string; meal?: Meal; read?: Read; /** instead of the time (a supplement's amount) */ caption?: string; onclick: () => void } = $props();

  const lift = hold(() => (cards.lift = id));
  const landed = $derived(!!meal && reads.fresh === id);
  const pic = $derived(reads.pics[id]);
  const words = $derived(read ? [read.kind === 'photo' ? t.review.looking : t.review.reading, ...t.review.steps] : []);
  let at = $state(0);
  $effect(() => {
    if (read?.state !== 'reading') return;
    at = 0;
    const timer = setInterval(() => { if (++at >= words.length - 1) clearInterval(timer); }, ms('--d-step'));
    return () => clearInterval(timer);
  });
  const problem = $derived.by(() => {
    if (!read || read.state === 'reading') return '';
    const s = read.state, photo = read.kind === 'photo';
    if (s === 'not_food') return photo ? t.review.notFood : t.review.notFoodText;
    if (s === 'daily_limit') return read.free ? t.review.limitFree(num(read.limit ?? 5)) : t.review.limit(num(read.limit ?? 0));
    if (s === 'offline') return t.review.waiting;
    return s === 'busy' ? t.review.busy : photo ? t.review.failed : t.review.failedText;
  });
  onMount(() => () => { if (reads.fresh === id && meal) reads.fresh = null; });
</script>

{#snippet picture()}
  {@const shown = meal && photoOf(id, meal)}
  <div class="relative -ml-0.5 size-13 flex-none rounded-full" data-pic={id}>
    {#if !read}<Plate>{#if meal}<FoodMark items={meal.items} title={meal.title} mark={meal.mark} size={22} />{/if}</Plate>{:else if !pic}<Plate />{/if}
    {#if pic}<img src={pic} alt="" class="absolute inset-0 size-full rounded-full object-cover" />
    {:else if shown}<Thumb id={shown} class="absolute inset-0 size-full rounded-full" />{/if}
    {#if read?.state === 'reading'}<span class="orbit absolute -inset-1" out:fade={{ duration: 200 }} data-testid="reading"><i class="bg-ink ring-canvas absolute -top-0.5 left-1/2 -ml-1.5 size-3 rounded-full ring-3"></i></span>{/if}
  </div>
{/snippet}

{#if meal}
  <button type="button" class="flex w-full items-center gap-2.5 py-2 text-left transition-[scale] duration-[var(--d-settle)] active:scale-[0.985]" {onclick} {@attach lift}>
    {@render picture()}
    <span class="min-w-0 flex-1">
      <span class="text-body line-clamp-2 block leading-[1.3] font-medium">{titleOf(meal) || t.source.manual}</span>
      <span class="text-callout text-ink-2 num block"><Facts facts={[timeOf(meal.at), caption]} /></span>
    </span>
    <span class="text-body num flex-none font-medium"><Count value={totals(meal.items).kcal} from={landed ? 0 : undefined} /><span class="text-caption text-ink-3 font-normal">{' '}{t.after.kcal}</span></span>
  </button>
{:else if read}
  <div class="flex items-center gap-2.5 py-2" aria-busy={read.state === 'reading'} data-testid="read" data-state={read.state}>
    {@render picture()}
    <div class="min-w-0 flex-1">
      {#if read.text && read.state === 'reading'}<p class="text-body truncate font-medium">{read.text}</p>{/if}
      {#if read.state === 'reading'}
        <p class="text-callout text-ink-2 grid" role="status">{#key at}<span class="[grid-area:1/1]" in:fade={{ duration: dur('--d-fade') }} out:fade={{ duration: dur('--d-fade') }}>{words[at]}</span>{/key}</p>
      {:else}
        <p class="text-callout text-ink-2" role="alert">{problem}</p>
        <div class="mt-1.5 flex flex-wrap gap-2">
          {#if read.state === 'daily_limit' && read.free}<Button size="sm" variant="primary" onclick={() => { cards.paywall = { from: 'limit' }; }} data-testid="read-pro">{t.review.getPro}</Button>
          {:else if read.state !== 'not_food'}<Button size="sm" onclick={() => reads.retry(id)} data-testid="read-retry">{t.review.retry}</Button>{/if}
          {#if read.state !== 'offline'}<Button size="sm" onclick={() => (cards.write = { over: id })} data-testid="read-type">{t.review.typeIt}</Button>{/if}
          <Button size="sm" variant="plain" onclick={() => undoToast(t.toast.mealDeleted, reads.drop(id))} data-testid="read-drop">{t.meal.remove}</Button>
        </div>
      {/if}
    </div>
  </div>
{/if}

<style>
  .orbit { animation: orbit 1500ms cubic-bezier(0.5, 0.15, 0.5, 0.85) infinite; }
  @keyframes orbit { to { rotate: 360deg; } }
</style>
