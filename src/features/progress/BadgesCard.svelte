<!-- Every badge, as things to pick up: one tapped turns over, and its back says the day it was earned or what is left. -->
<script lang="ts">
  import Floating from '$ui/Floating.svelte';
  import Medal from '$ui/Medal.svelte';
  import { haptic } from '$ui/haptics';
  import { shortDate, yearOf } from '$core/dates';
  import { num } from '$core/format';
  import type { badges } from '$core/badges';
  import * as t from '$words';

  let { open = $bindable(false), kept }: { open?: boolean; kept: ReturnType<typeof badges> } = $props();
  type Badge = (typeof kept.all)[number];

  let turned = $state<Badge['id'] | null>(null);
  $effect(() => { if (open) turned = null; });
  const backOf = (b: Badge) => (b.on && b.earned ? [shortDate(b.on), String(yearOf(b.on))] : [b.id === 'photo' ? t.progress.photoBadge : t.progress.toBadge(num(b.need - kept.days))]);
</script>

<Floating bind:open title={t.progress.kept(kept.days)} testid="badges-sheet">
  <p class="text-callout text-ink-2">{t.progress.keptLine}</p>
  <ul class="mt-5 grid grid-cols-3 gap-x-2 gap-y-4">
    {#each kept.all as b, i (b.id)}
      {@const part = b.id === kept.next ? kept.days / b.need : 0}
      <li class="rise" style="--i: {i}" data-testid="badge" data-earned={b.earned || undefined}>
        <button type="button" class="press grid w-full justify-items-center gap-2 pb-1" aria-pressed={turned === b.id} aria-label="{t.progress.badge(b.id)}, {b.earned ? t.progress.earned : t.progress.notYet}, {backOf(b).join(' ')}" onclick={() => { haptic('soft'); turned = turned === b.id ? null : b.id; }}>
          <span class="coin" class:turned={turned === b.id}>
            <span class="side"><Medal id={b.id} earned={b.earned} {part} size={76} /></span>
            <span class="side other"><Medal id={b.id} earned={b.earned} {part} size={76}>{#snippet back()}{#each backOf(b) as line (line)}<span class="block">{line}</span>{/each}{/snippet}</Medal></span>
          </span>
          <span class="text-caption {b.earned ? '' : 'text-ink-3'}" aria-hidden="true">{t.progress.badge(b.id)}</span>
        </button>
      </li>
    {/each}
  </ul>
</Floating>

<style>
  .coin { display: grid; perspective: 420px; }
  /* the sides change places while the coin stands on its edge, 13% in on this curve: Safari shows a hidden back face through */
  .side { grid-area: 1 / 1; transition: transform 620ms cubic-bezier(0.3, 1.35, 0.5, 1), opacity 0s 80ms; }
  .other, .turned .side { opacity: 0; }
  .other { transform: rotateY(180deg); }
  .turned .side { transform: rotateY(-180deg); }
  .turned .other { transform: rotateY(0deg); opacity: 1; }
</style>
