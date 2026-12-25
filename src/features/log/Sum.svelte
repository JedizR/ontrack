<!-- What it comes to, at the top of a card that adds something: the calories, counting as the amount changes, the macros under
     them, and what it is on its plate. The plate is what flies to the day. -->
<script lang="ts">
  import Count from '$ui/Count.svelte';
  import Facts from '$ui/Facts.svelte';
  import FoodMark from '$ui/FoodMark.svelte';
  import Plate from '$ui/Plate.svelte';
  import { num } from '$core/format';
  import type { Totals } from '$core/day';
  import * as t from '$words';
  import type { MealItem } from '$core/records';

  let { sum, items = [], mark, over, testid, plate = $bindable() }: { sum: Totals; items?: MealItem[]; mark?: string; /** a line above the number */ over?: string; testid: string; plate?: HTMLElement } = $props();
</script>

<div>
  <div class="flex items-center gap-3">
    <div class="min-w-0 flex-1">
      {#if over}<p class="text-callout text-ink-2" data-testid="{testid}-over">{over}</p>{/if}
      <p class="text-display num" aria-live="polite"><span aria-hidden="true" data-testid="{testid}-kcal"><Count value={sum.kcal} /></span><span class="sr-only">{num(Math.round(sum.kcal))}</span> <span class="text-subhead text-ink-3 font-normal">{t.after.kcal}</span></p>
    </div>
    <div class="size-16 flex-none rounded-full" bind:this={plate}><Plate><FoodMark {items} {mark} size={28} /></Plate></div>
  </div>
  <p class="text-callout text-ink-2 mt-1" data-testid="{testid}-macros"><Facts facts={[t.after.proteinN(num(sum.protein, 0)), t.after.carbsN(num(sum.carbs, 0)), t.after.fatN(num(sum.fat, 0))]} /></p>
</div>
