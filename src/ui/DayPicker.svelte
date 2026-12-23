<!-- Seven days, one picked, stored Monday first: letters, with the dot behind the picked one. -->
<script lang="ts">
  import { dot } from '$ui/dot';
  import { haptic } from '$ui/haptics';
  import * as t from '$words';

  let { value, onpick, label, testid }: { value: number; onpick: (weekday: number) => void; label: string; testid?: string } = $props();
  const SUNDAY_FIRST = [6, 0, 1, 2, 3, 4, 5];
</script>

<div class="-mx-2 grid grid-cols-7" role="radiogroup" aria-label={label} data-testid={testid} {@attach dot('behind')}>
  {#each SUNDAY_FIRST as d (d)}
    <button type="button" role="radio" aria-checked={value === d} aria-label={t.train.weekdays[d]} class="relative grid h-12 place-items-center font-medium transition-colors duration-[var(--d-settle)] {value === d ? 'text-canvas' : 'text-ink-2'}" onclick={() => { if (value !== d) { haptic(); onpick(d); } }}>
      <span class="grid size-11 place-items-center" data-dot>{t.week.letters[d]}</span>
    </button>
  {/each}
</div>
