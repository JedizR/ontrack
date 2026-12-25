<!-- What a day's plate says, in three small ones: the same drawing as the days it explains. -->
<script lang="ts">
  import type { DayStats } from '$core/progress';
  import * as t from '$words';
  import DayPlate from './DayPlate.svelte';

  const plate = (share: number, onTrack: boolean) => ({ items: 1, intake: share * 1000, target: 1000, onTrack }) as DayStats;
  const all = [[plate(1, true), t.progress.plates.reached], [plate(0.25, false), t.progress.plates.part], [plate(1.4, true), t.progress.plates.over]] as const;
</script>

<ul class="text-caption text-ink-2 mt-3 flex flex-wrap gap-x-4 gap-y-1" data-testid="plate-key">{#each all as [day, text] (text)}<li class="flex items-center gap-1.5"><span class="w-5"><DayPlate {day} /></span>{text}</li>{/each}</ul>
