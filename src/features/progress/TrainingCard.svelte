<!-- Training, looked back on: the weeks as they went, then the two things a week is measured by. -->
<script lang="ts">
  import Bar from '$ui/Bar.svelte';
  import Button from '$ui/Button.svelte';
  import Floating from '$ui/Floating.svelte';
  import Row from '$ui/Row.svelte';
  import { view } from '$ui/view.svelte';
  import { prefs } from '$data/prefs.svelte';
  import { addDays, sundayOf } from '$core/dates';
  import { V } from '$core/engine';
  import { num } from '$core/format';
  import type { Account } from '$core/progress';
  import Weeks from '$features/train/Weeks.svelte';
  import * as t from '$words';

  let { open = $bindable(false), acct, planned }: { open?: boolean; acct: Account; /** there is a program to plan from */ planned: boolean } = $props();

  // the average of the last four whole weeks since the account began; before there is one, this week so far
  const week = $derived.by(() => {
    const whole = acct.weeks(addDays(sundayOf(view.today), -1), 4).filter((w) => !!acct.start && w.start >= acct.start);
    const w = (whole.length ? whole : acct.weeks(view.today, 1)).map((x) => x.training), n = w.length;
    return { strength: Math.round((w.reduce((a, x) => a + x.strength, 0) / n) * 10) / 10, cardio: Math.round(w.reduce((a, x) => a + x.cardioMinutes, 0) / n) };
  });
</script>

<Floating bind:open title={t.progress.training} testid="training-card">
  <Weeks />
  {#if planned || week.strength || week.cardio}
    <div class="border-line mt-4 border-t pt-1">
      <div data-testid="training-strength"><Row title={t.progress.strength} caption={t.progress.strengthLine(num(V.strengthSessions))} value={num(week.strength, 1)} unit={t.after.aWeek} /><Bar value={week.strength} target={V.strengthSessions} zone={[V.strengthSessions, Infinity]} label={t.progress.strength} /></div>
      <div class="mt-3" data-testid="training-cardio"><Row title={t.progress.cardio} caption={t.progress.cardioLine(num(V.aerobicMinutes.min), num(V.aerobicMinutes.max))} value={num(week.cardio)} unit={t.after.minAWeek} /><Bar value={week.cardio} target={V.aerobicMinutes.min} zone={[V.aerobicMinutes.min, Infinity]} label={t.progress.cardio} /></div>
    </div>
  {:else}
    <Button full class="mt-4" onclick={() => { open = false; prefs.tab = 1; scrollTo({ top: 0 }); }} data-testid="training-plan">{t.progress.planWeek}</Button>
  {/if}
</Floating>
