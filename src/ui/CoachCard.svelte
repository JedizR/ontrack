<!-- The coach's words about numbers the engine already worked out: a headline and two or three lines. Written by AI is
     said under it. While it loads, the lines' shapes hold its place. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import Skeleton from './Skeleton.svelte';
  import { askCoach, type CoachAnswer } from '$data/coach';
  import * as t from '$words';
  import type { CoachRequest } from '$core/coach-api';

  let { req, eyebrow, testid, plain = false, action }: { /** null: not enough to say yet */ req: CoachRequest | null; eyebrow?: string; testid?: string; /** no box of its own */ plain?: boolean; action?: Snippet } = $props();

  let answer = $state<CoachAnswer | null>(null);
  let asked = '';
  $effect(() => {
    const key = req ? JSON.stringify(req) : '';
    if (key === asked) return;
    asked = key;
    answer = null;
    if (req) void askCoach(req).then((a) => { if (asked === key) answer = a; });
  });
</script>

{#if req}
  <section class={plain ? '' : 'bg-surface-2 rounded-lg p-5'} aria-busy={!answer} data-testid={testid}>
    {#if eyebrow}<p class="text-callout text-ink-2 mb-1">{eyebrow}</p>{/if}
    {#if answer}
      <div class="rise">
        {#if answer.text.headline}<h3 class="text-subhead text-balance" data-testid="coach-headline">{answer.text.headline}</h3>{/if}
        {#if answer.text.lines.length}<ul class="text-callout text-ink-2 mt-2 flex flex-col gap-1.5" data-testid="coach-lines">{#each answer.text.lines as line, i (i)}<li>{line}</li>{/each}</ul>{/if}
        {#if answer.source === 'ai'}<p class="text-caption text-ink-3 mt-3" data-testid="coach-ai">{t.coach.written}</p>{/if}
      </div>
    {:else}
      <div class="flex flex-col gap-2 [&>*]:bg-surface-3"><Skeleton class="h-5 w-2/3 rounded-xs" /><Skeleton class="h-4 w-full rounded-xs" /><Skeleton class="h-4 w-5/6 rounded-xs" /></div>
    {/if}
    {@render action?.()}
  </section>
{/if}
