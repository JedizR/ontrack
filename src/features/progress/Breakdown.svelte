<!-- How a day target was calculated: resting energy, daily movement, what the check-ins measured, training, the goal
     adjustment and any lift to the floor, summing exactly to the target (targetParts). Each line opens its sources and their status. Rows only: the
     caller puts them on a card or a sheet. The faster gain pace (F19) cites its own source, Being checked. -->
<script lang="ts">
  import { collapse } from '$ui/haptics';
  import Row from '$ui/Row.svelte';
  import { C, V, type Goal } from '$core/engine';
  import type { targetParts } from '$core/day';
  import { num } from '$core/format';
  import { SOURCES } from '$core/tables/sources';
  import * as t from '$words';

  let { parts, goal, rate, bodyFat }: {
    parts: ReturnType<typeof targetParts>;
    goal: Goal;
    /** the plan's pace, percent a week */
    rate: number;
    /** resting energy from lean mass */
    bodyFat: boolean;
  } = $props();
  const pace = $derived(goal === 'lose' ? C.losePace : rate >= V.gainPaceFaster ? C.gainPaceFaster : C.gainPace);

  // each line names the constants behind it, so it can show their sources and status
  type Basis = { source: keyof typeof SOURCES | 'OT'; status: string };
  const say = (b: Basis, how: 'short' | 'cite') => (b.source === 'OT' ? t.plan.resultsLine : SOURCES[b.source]?.[how]);
  const lines = $derived(
    [
      { key: 'bmr', label: t.plan.bmr, value: parts.bmr, basis: [bodyFat ? C.cunningham : C.mifflin] },
      { key: 'movement', label: t.plan.movement, value: parts.movement, basis: [C.neat] },
      { key: 'results', label: t.plan.results, value: parts.results, basis: [C.observedWeight] },
      { key: 'training', label: t.plan.training, value: parts.training, basis: [C.metStrength] },
      { key: 'goal', label: t.plan.goal, value: parts.goal, basis: [pace, C.kcalPerKg] },
      { key: 'floor', label: t.plan.floorLift, value: parts.floorLift, basis: [C.floor] },
    ].filter((l, i) => i < 2 || l.value !== 0) as { key: string; label: string; value: number; basis: Basis[] }[],
  );
  let opened = $state<string | null>(null);
  const signed = (v: number, first: boolean) => (first || v < 0 ? num(v) : `+${num(v)}`);
</script>

{#each lines as l, i (l.key)}
  <Row title={l.label} value={signed(l.value, i === 0)} unit={t.after.kcal} onclick={() => (opened = opened === l.key ? null : l.key)} testid="line-{l.key}">
    <!-- one line closed (the first source), every citation and its status open -->
    {#snippet caption()}
      <!-- the citations open in place of the short source, each growing or shrinking, so the row eases to its new height -->
      {#if opened === l.key}
        <span class="block" in:collapse out:collapse={{ leave: true }}>
          {#each l.basis as b (b.source)}<span class="block pt-1">{say(b, 'cite')}</span>{/each}
          {#if l.basis.some((b) => b.status === 'assumption')}<span class="block pt-1">{t.plan.assumption}</span>{/if}
          {#if l.basis.some((b) => b.status === 'provisional')}<span class="block pt-1" data-testid="provisional">{t.plan.provisional}</span>{/if}
        </span>
      {:else}
        <span class="block" in:collapse out:collapse={{ leave: true }}>{say(l.basis[0], 'short')}</span>
      {/if}
    {/snippet}
  </Row>
{/each}
<Row title={t.plan.total} value={num(parts.total)} unit={t.after.kcal} testid="line-total" />
