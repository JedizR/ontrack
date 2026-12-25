<!-- The wait for a check-in, as the line it is: from the last one to the next, a mark a day, the dot where today is. -->
<script lang="ts">
  import { daysBetween } from '$core/dates';

  let { from, today, next }: { from: string; today: string; next: string } = $props();
  const n = $derived(Math.max(1, daysBetween(from, next)));
  const at = $derived(today === next ? n : Math.min(n, daysBetween(from, today)));
</script>

<!-- the dot is half its width in from either end -->
<span class="relative mx-1.5 my-3 block h-3" aria-hidden="true" data-testid="wait-line">
  <span class="bg-track absolute inset-x-0 top-[5px] h-0.5 rounded-full"></span>
  <span class="bg-ink go absolute inset-x-0 top-[5px] h-0.5 origin-left rounded-full" style:scale="{at / n} 1"></span>
  {#each { length: n + 1 } as _, i (i)}<i class="absolute top-1 -ml-0.5 size-1 rounded-full {i <= at ? 'bg-ink' : 'bg-line-strong'}" style:left="{(i / n) * 100}%"></i>{/each}
  <i class="border-ink bg-canvas absolute top-0 right-0 -mr-1.5 size-3 rounded-full border-2"></i>
  <span class="travel absolute inset-x-0 top-0" style:translate="{(at / n) * 100}% 0"><i class="bg-ink absolute top-0 left-0 -ml-1.5 size-3 rounded-full"></i></span>
</span>

<style>
  .go { animation: go var(--d-count) var(--ease-out) backwards; }
  .travel { animation: travel var(--d-count) var(--ease-out) backwards; }
  @keyframes go { from { scale: 0 1; } }
  @keyframes travel { from { translate: 0 0; } }
</style>
