<!-- Ask Ontrack: the week in a few words, then questions about your own weeks, answered from the facts the engine worked out. It never sets a target. -->
<script lang="ts">
  import { tick } from 'svelte';
  import ArrowUp from '@lucide/svelte/icons/arrow-up';
  import Floating from '$ui/Floating.svelte';
  import Skeleton from '$ui/Skeleton.svelte';
  import Button from '$ui/Button.svelte';
  import Chip from '$ui/Chip.svelte';
  import CoachCard from '$ui/CoachCard.svelte';
  import { cards } from '$ui/cards.svelte';
  import { haptic } from '$ui/haptics';
  import { askCoach, type CoachAnswer } from '$data/coach';
  import { num } from '$core/format';
  import { MAX_ANSWER, MAX_HISTORY, MAX_QUESTION, type CoachFacts, type CoachRequest } from '$core/coach-api';
  import * as t from '$words';

  let { open = $bindable(false), facts, week, localDate }: { open?: boolean; facts: CoachFacts; /** the week in a few words, first; null before there is one */ week: CoachRequest | null; localDate: string } = $props();

  let turns = $state<{ q: string; a: CoachAnswer | null }[]>([]);
  let draft = $state('');
  let list = $state<HTMLElement>();
  const busy = $derived(turns.some((x) => !x.a));
  $effect(() => { if (!open) draft = ''; });

  async function ask(q: string) {
    const question = q.trim().slice(0, MAX_QUESTION);
    if (!question || busy) return;
    haptic();
    draft = '';
    // the chat so far goes with the question, so "and tomorrow?" makes sense
    const history = turns.filter((x) => x.a).slice(-MAX_HISTORY).map((x) => ({ q: x.q, a: x.a!.text.lines.join(' ').slice(0, MAX_ANSWER) }));
    const i = turns.push({ q: question, a: null }) - 1;
    await tick();
    // the card's own list scrolls, never the page (scrollIntoView pans iOS's whole viewport)
    list?.closest('.overflow-y-auto')?.scrollTo({ top: 1e6, behavior: 'smooth' });
    turns[i].a = await askCoach({ kind: 'ask', facts, question, localDate, ...(history.length ? { history } : {}) });
  }
</script>

{#snippet footer()}
  <form class="flex items-center gap-2" onsubmit={(e) => { e.preventDefault(); void ask(draft); }}>
    <input type="text" bind:value={draft} maxlength={MAX_QUESTION} enterkeyhint="send" placeholder={t.ask.placeholder} aria-label={t.ask.placeholder} class="field flex-1" data-testid="ask-field" />
    <button type="submit" class="press bg-action text-on-action grid size-13 flex-none place-items-center rounded-full disabled:opacity-40" disabled={!draft.trim() || busy} aria-label={t.ask.send} data-testid="ask-send">
      <ArrowUp size={22} strokeWidth={2} aria-hidden="true" />
    </button>
  </form>
  <p class="text-caption text-ink-3 mt-2 text-center">{t.ask.caution}</p>
{/snippet}

<Floating bind:open title={t.ask.title} testid="ask-sheet" {footer}>
  {#if !turns.length}
    {#if week}<div data-testid="ask-recap"><CoachCard req={open ? week : null} plain testid="progress-coach" /></div>
    {:else}<p class="text-callout text-ink-2">{t.ask.lead}</p>{/if}
    <div class="mt-4 flex flex-col items-start gap-2" data-testid="ask-chips">
      {#each t.ask.chips as c (c)}<Chip onclick={() => void ask(c)} testid="ask-chip">{c}</Chip>{/each}
    </div>
  {/if}
  <div class="flex flex-col gap-5" bind:this={list} aria-live="polite">
    {#each turns as turn, i (i)}
      <div class="flex flex-col gap-2">
        <p class="bg-surface-2 text-body max-w-[85%] self-end rounded-md px-4 py-2.5" data-testid="ask-q">{turn.q}</p>
        {#if turn.a}
          <div class="rise" data-testid="ask-a">
            {#if turn.a.text.headline}<p class="text-subhead">{turn.a.text.headline}</p>{/if}
            {#each turn.a.text.lines as line, k (k)}<p class="text-body mt-1">{line}</p>{/each}
            {#if turn.a.source === 'ai'}<p class="text-caption text-ink-3 mt-2">{t.pile.written}</p>{/if}
            {#if turn.a.left !== undefined}<p class="text-caption text-ink-3 mt-1" data-testid="ask-left">{t.ask.left(num(turn.a.left))}</p>{/if}
            {#if turn.a.limited}<Button class="mt-2" onclick={() => { open = false; cards.paywall = { from: 'ask' }; }} data-testid="ask-pro">{t.ask.pro}</Button>{/if}
          </div>
        {:else}
          <div class="flex w-3/4 flex-col gap-2" aria-label={t.ask.thinking}><Skeleton class="h-4 w-full rounded-full" /><Skeleton class="h-4 w-2/3 rounded-full" /></div>
        {/if}
      </div>
    {/each}
  </div>
</Floating>
