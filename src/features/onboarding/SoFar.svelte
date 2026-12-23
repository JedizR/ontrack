<!-- The plan so far: every answer drops onto this card, and the day's number grows on it. When the plan is
     built the card lifts into the ring. -->
<script lang="ts">
  import { cubicOut } from 'svelte/easing';
  import { fade } from 'svelte/transition';
  import { flip } from 'svelte/animate';
  import Count from '$ui/Count.svelte';
  import { dur } from '$ui/haptics';
  import { tap } from '$ui/stage.svelte';
  import { num } from '$core/format';
  import * as t from '$words';

  let { said, kcal, lift }: { said: string[]; kcal?: number; lift: boolean } = $props();

  // from the side of the finger: down from a tile, up from Continue. No tap yet is a draft opened again
  function drop(node: HTMLElement) {
    const y = tap.y && Math.sign(tap.y - node.getBoundingClientRect().top) * 64;
    return { duration: dur('--d-move'), easing: cubicOut, css: (k: number, u: number) => `transform: translateY(${y * u}px) scale(${1 + u * 0.3}); opacity: ${Math.min(1, k * 2)}` };
  }
  function leave(node: HTMLElement) {
    const y = lift ? innerHeight * 0.14 + 146 - node.getBoundingClientRect().top : 0;
    return { duration: dur(lift ? '--d-move' : '--d-fade'), easing: cubicOut, css: (k: number, u: number) => `transform: translateY(${y * u}px) scale(${1 - u * 0.5}); opacity: ${k}` };
  }
</script>

<div class="bg-surface shadow-float pointer-events-none absolute inset-x-5 bottom-full flex h-12 items-center rounded-full pr-5" in:fade|global={{ duration: dur('--d-fade') }} out:leave|global aria-label={t.onboarding.soFar} role="group" data-testid="so-far">
  <!-- the newest stays in view: older ones slide out on the left. Tall, so a word on its way down is not cut -->
  <div class="-my-20 flex min-w-0 flex-1 justify-end py-20 [mask-image:linear-gradient(90deg,transparent_10px,black_30px)]">
    <div class="text-callout flex w-max min-w-full flex-none pr-3 pl-6">
      {#each said as s (s)}<span class="before:bg-line-strong relative flex-none pr-2.5 whitespace-nowrap not-first:pl-2.5 not-first:before:absolute not-first:before:top-1/2 not-first:before:left-0 not-first:before:h-[0.9em] not-first:before:w-px not-first:before:-translate-y-1/2" in:drop|global animate:flip={{ duration: dur('--d-settle') }}>{s}</span>{/each}
    </div>
  </div>
  {#if kcal}
    <p class="num flex-none font-medium" in:fade={{ duration: dur('--d-settle') }}><span aria-hidden="true"><span data-testid="so-far-value"><Count value={kcal} /></span><span class="text-caption text-ink-3 font-normal">{' '}{t.after.kcal}</span></span><span class="sr-only" aria-live="polite">{t.onboarding.soFarLabel(num(kcal))}</span></p>
  {/if}
</div>
