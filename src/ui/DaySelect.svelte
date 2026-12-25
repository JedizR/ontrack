<!-- The phone's own wheel of days, two weeks back, lying unseen on whatever shows the day (a grey pill, a round button). -->
<script lang="ts">
  import { addDays, dayTitle } from '$core/dates';
  import { dayName } from './day-name';
  import { haptic } from './haptics';
  import { view } from './view.svelte';
  import * as t from '$words';

  let { value, onpick, testid }: { value: string; onpick: (date: string) => void; testid?: string } = $props();
  // and the day it is on, when that is older
  const days = $derived([...new Set([...Array.from({ length: 15 }, (_, i) => addDays(view.today, -i)), value])]);
</script>

<select class="absolute inset-0 size-full cursor-pointer opacity-0" aria-label={t.meal.day} {value} onchange={(e) => { haptic('tick'); onpick(e.currentTarget.value); }} data-testid={testid}>
  {#each days as d (d)}<option value={d}>{d >= addDays(view.today, -1) ? dayName(d, view.today) : dayTitle(d)}</option>{/each}
</select>
