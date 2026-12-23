<!-- One thing eaten: its photo, its name, its number. While a plate is being read the row says so; the number then counts
     in where it stands. A plate that could not be read keeps its photo and offers the next step. -->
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
  import { titleOf, totals } from '$core/day';
  import { timeOf } from '$core/dates';
  import { num } from '$core/format';
  import * as t from '$words';
  import type { Meal } from '$core/records';
  import Thumb from '$features/log/Thumb.svelte';
  import { ICON } from '$features/log/icons';

  let { id, meal, read, caption, onclick }: { id: string; meal?: Meal; read?: Read; /** instead of the time (a supplement's amount) */ caption?: string; onclick: () => void } = $props();

  const Icon = $derived(ICON[meal?.method ?? read?.kind ?? 'text']);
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
  <div class="bg-surface-2 text-ink-2 relative grid size-15 flex-none place-items-center overflow-hidden rounded-sm" data-pic={id}>
    <Icon size={22} strokeWidth={1.8} />
    {#if pic}<img src={pic} alt="" class="absolute inset-0 size-full object-cover" />
    {:else if meal?.thumb}<Thumb {id} class="absolute inset-0 size-full" />{/if}
    {#if read?.state === 'reading'}<span class="absolute inset-0 grid place-items-center bg-black/25" out:fade={{ duration: 200 }} data-testid="reading"><i class="border-snow size-6 animate-spin rounded-full border-[2.5px] border-r-transparent"></i></span>{/if}
  </div>
{/snippet}

{#if meal}
  <button type="button" class="active:bg-surface-2 -mx-2.5 flex w-[calc(100%+1.25rem)] items-center gap-3.5 rounded-md px-2.5 py-1.5 text-left transition-colors duration-[var(--d-press)]" {onclick}>
    {@render picture()}
    <span class="min-w-0 flex-1">
      <span class="text-body line-clamp-2 block leading-[1.3] font-medium">{titleOf(meal) || t.source.manual}</span>
      <span class="text-callout text-ink-2 num block"><Facts facts={[timeOf(meal.at), caption]} /></span>
    </span>
    <span class="text-body num flex-none font-medium"><Count value={totals(meal.items).kcal} from={landed ? 0 : undefined} /><span class="text-caption text-ink-3 font-normal">{' '}{t.after.kcal}</span></span>
  </button>
{:else if read}
  <div class="flex items-center gap-3.5 py-1.5" aria-busy={read.state === 'reading'} data-testid="read" data-state={read.state}>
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
