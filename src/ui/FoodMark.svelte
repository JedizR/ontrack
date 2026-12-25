<!-- What a meal without a photo is, as a drawing: a bowl of noodles, a coffee, an egg. Stands on a Plate. `mark` is the one a
     person picked instead. The drawings load beside the page, once. -->
<script lang="ts" module>
  let marks = $state.raw<typeof import('./food-marks') | null>(null);
  void import('./food-marks').then((m) => (marks = m), () => undefined);
</script>
<script lang="ts">
  import type { MealItem } from '$core/records';

  let { items, title = '', mark, size = 22 }: { items: MealItem[]; title?: string; mark?: string; size?: number } = $props();
  const d = $derived(marks && ((mark && marks.MARKS[mark as keyof typeof marks.MARKS]) || marks.MARKS[marks.kindOf(items, title)]));
</script>

{#if d}<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width={size > 40 ? 1.5 : 1.9} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path {d} /></svg>{/if}
