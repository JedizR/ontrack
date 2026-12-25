<!-- How long, in one tap: the usual lengths, and the one it already has. -->
<script lang="ts">
  import { num } from '$core/format';
  import { dot } from './dot';
  import { haptic } from './haptics';

  let { value, label, unit, onpick, testid }: { value: number; label: string; unit: string; onpick: (minutes: number) => void; testid?: string } = $props();
  const all = $derived([...new Set([15, 30, 45, 60, 90, value])].sort((a, b) => a - b));
</script>

<div class="flex items-center gap-1" data-testid={testid}>
  <div class="-ml-2 grid flex-1 auto-cols-fr grid-flow-col" role="radiogroup" aria-label={label} {@attach dot('behind')}>
    {#each all as m (m)}
      <button type="button" role="radio" aria-checked={value === m} class="text-body num relative grid h-12 min-w-0 place-items-center font-medium transition-colors duration-[var(--d-settle)] {value === m ? 'text-canvas' : 'text-ink-2'}" onclick={() => { if (value !== m) { haptic(); onpick(m); } }}><span class="grid size-11 place-items-center" data-dot>{num(m)}</span></button>
    {/each}
  </div>
  <span class="text-callout text-ink-3" aria-hidden="true">{unit}</span>
</div>
