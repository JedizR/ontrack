<!-- The goal weight: a wheel that starts a safe way from today, under the healthy range for this height with today and the goal on
     it. The wheel stops at the underweight line. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import Wheel from '$ui/Wheel.svelte';
  import { kgToLb, lbToKg, weightText } from '$core/units';
  import { V, weightAtBmi } from '$core/engine';
  import { LIMITS, START, minGoalWeightKg, weightWheel, type Draft } from '$core/draft';
  import * as t from '$words';

  let { d }: { d: Draft } = $props();

  const { now, lo, hi, floor, first } = untrack(() => {
    const now = d.weightKg ?? START.weightKg, h = d.heightCm ?? START.body.unspecified.cm, floor = minGoalWeightKg(d);
    const lo = weightAtBmi(V.underweightBmi, h), hi = weightAtBmi(V.fasterPaceMinBmi, h);
    // a first value a safe way from today, in the goal's direction: an interface default, not advice
    const first = Math.round(d.goal === 'lose' ? Math.min(now * 0.92, Math.max(hi - 1, now - 1)) : Math.min(LIMITS.weightKg[1], Math.max(now * 1.06, now + 1)));
    return { now, lo, hi, floor, first: Math.max(floor, d.goalWeightKg ?? first) };
  });
  let kg = $state(first);
  export const answer = (): Partial<Draft> => ({ goalWeightKg: Math.max(floor, Math.round(kg * 100) / 100) });

  const metric = $derived(d.units === 'metric');
  const bounds = $derived(weightWheel(d.units, floor));
  // a little either side of the range, today and the goal
  const min = $derived(Math.min(lo, now, kg) * 0.94), max = $derived(Math.max(hi, now, kg) * 1.04);
  const at = (x: number) => ((x - min) / (max - min)) * 100;
  const fits = $derived(kg >= lo && kg < hi);
</script>

<div data-testid="goal-range" data-fits={fits}>
  <p class="text-callout {fits ? 'text-done-ink font-medium' : 'text-ink-2'}">{t.goalStep.range(weightText(lo, d.units, 0), weightText(hi, d.units, 0))}</p>
  <div class="relative mt-4 mb-7 h-1 short:mt-3" aria-hidden="true">
    <div class="bg-track absolute inset-0 rounded-full"></div>
    <div class="bg-done absolute inset-y-0 rounded-full" style="left: {at(lo)}%; width: {at(hi) - at(lo)}%"></div>
    {#each [[t.goalStep.today, now, 'bg-edge size-2.5'], [t.goalStep.goal, kg, 'bg-ink size-3.5']] as const as [name, x, look] (name)}
      <div class="absolute inset-0 transition-[translate] duration-[var(--d-press)]" style="translate: {at(x)}%">
        <span class="ring-canvas absolute top-1/2 left-0 -translate-1/2 rounded-full ring-4 {look}"></span>
        <span class="text-caption text-ink-2 absolute top-3 left-0 -translate-x-1/2 {name === t.goalStep.today && Math.abs(at(now) - at(kg)) < 12 ? 'opacity-0' : ''}">{name}</span>
      </div>
    {/each}
  </div>
</div>
<Wheel bind:value={() => Math.round((metric ? kg : kgToLb(kg)) * 10) / 10, (v) => (kg = metric ? v : lbToKg(v))} min={bounds.min} max={bounds.max} decimals={1} unit={metric ? t.after.kg : t.after.lb} label={t.plan.goalWeight} testid="wheel-goal-weight" />
