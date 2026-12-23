<!-- Seven days, one picked, stored Monday first. -->
<script lang="ts">
  import { haptic } from '$ui/haptics';
  import * as t from '$words';

  let { value, onpick, label, testid }: { value: number; onpick: (weekday: number) => void; label: string; testid?: string } = $props();
  const SUNDAY_FIRST = [6, 0, 1, 2, 3, 4, 5];
</script>

<div class="-mx-1 grid grid-cols-7" role="radiogroup" aria-label={label} data-testid={testid}>
  {#each SUNDAY_FIRST as d (d)}
    <button type="button" role="radio" aria-checked={value === d} aria-label={t.train.weekdays[d]} class="press grid h-11 place-items-center" onclick={() => { if (value !== d) { haptic(); onpick(d); } }}>
      <span class="text-callout grid size-10 place-items-center rounded-full font-medium {value === d ? 'bg-ink text-canvas' : 'bg-surface-2'}">{t.week.letters[d]}</span>
    </button>
  {/each}
</div>
