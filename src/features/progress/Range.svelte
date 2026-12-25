<!-- How far back a chart looks. Only the lengths that would change it are offered; with one there is nothing to pick. -->
<script lang="ts">
  import { dot } from '$ui/dot';
  import { haptic } from '$ui/haptics';
  import * as t from '$words';

  let { value = $bindable(), options }: { value: number; options: number[] } = $props();
</script>

{#if options.length > 1}
  <div class="flex justify-center" role="radiogroup" aria-label={t.progress.range} {@attach dot()} data-testid="range">
    {#each options as d (d)}
      <button type="button" role="radio" aria-checked={value === d} aria-label={t.progress.rangeName[d]} class="relative grid min-h-11 min-w-14 place-items-center pb-2 active:opacity-60" onclick={() => { if (value !== d) { haptic(); value = d; } }} data-testid="range-{d}">
        <span class="text-callout font-medium transition-colors duration-[var(--d-settle)] {value === d ? '' : 'text-ink-3'}">{t.progress.rangeShort[d]}</span><i class="absolute bottom-1 left-1/2 -ml-[3px] size-1.5" data-dot aria-hidden="true"></i>
      </button>
    {/each}
  </div>
{/if}
