<!-- SCREENS.md section 6: tapping the hero opens how the day's target was calculated, the same breakdown as Your plan,
     for the day on screen (training, rest or skipped, or every day in even mode). -->
<script lang="ts">
  import Floating from '$ui/Floating.svelte';
  import { cards } from '$ui/cards.svelte';
  import { view } from '$ui/view.svelte';
  import { db } from '$data/store.svelte';
  import { V } from '$core/engine';
  import { dayView, planFor, targetParts } from '$core/day';
  import * as t from '$words';
  import Breakdown from '$features/progress/Breakdown.svelte';

  const profile = $derived(db.get('profile', 'profile'));
  const plan = $derived(planFor(db.live('plan'), view.date));
  const day = $derived(
    plan && profile
      ? dayView({ plan, sex: profile.sex, mode: profile.calorieMode, date: view.date, sessions: db.get('program', 'program')?.sessions ?? [], logs: db.live('slog').map((r) => r.data), meals: [] })
      : null,
  );
  const bodyFat = $derived(profile?.bodyFatPct != null && profile.bodyFatPct >= V.bodyFatRange.min && profile.bodyFatPct <= V.bodyFatRange.max);
</script>

<Floating bind:open={cards.how} title={t.plan.how} layer="base" testid="how-sheet">
  {#if plan && profile && day}
    <p class="text-callout text-ink-2">{profile.calorieMode === 'even' ? t.plan.howEven : day.training ? t.plan.howTraining : t.plan.howRest}</p>
    <div class="mt-2"><Breakdown parts={targetParts(plan, profile.sex, day.eee)} goal={plan.goal} rate={plan.ratePctPerWeek} {bodyFat} /></div>
  {/if}
</Floating>
