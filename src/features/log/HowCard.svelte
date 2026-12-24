<!-- How the target of the day on screen is worked out, each line with its source. -->
<script lang="ts">
  import Floating from '$ui/Floating.svelte';
  import { cards } from '$ui/cards.svelte';
  import { view } from '$ui/view.svelte';
  import { dayOn } from '$data/day';
  import { db } from '$data/store.svelte';
  import { V } from '$core/engine';
  import { targetParts } from '$core/day';
  import * as t from '$words';
  import Breakdown from '$features/progress/Breakdown.svelte';

  const profile = $derived(db.get('profile', 'profile'));
  const day = $derived(dayOn(view.date));
  const bodyFat = $derived(profile?.bodyFatPct != null && profile.bodyFatPct >= V.bodyFatRange.min && profile.bodyFatPct <= V.bodyFatRange.max);
</script>

<Floating bind:open={cards.how} title={t.plan.how} testid="how-card">
  {#if profile && day}
    <p class="text-callout text-ink-2">{profile.calorieMode === 'even' ? t.plan.howEven : day.training ? t.plan.howTraining : t.plan.howRest}</p>
    <div class="mt-2"><Breakdown parts={targetParts(day.plan, profile.sex, day.eee, profile.neat)} goal={day.plan.goal} rate={day.plan.ratePctPerWeek} {bodyFat} /></div>
  {/if}
</Floating>
