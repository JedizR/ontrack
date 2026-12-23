<!-- Change the goal: the goal as tiles, the pace, the goal weight, and the target they give from tomorrow, saved together. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import Floating from '$ui/Floating.svelte';
  import Button from '$ui/Button.svelte';
  import Row from '$ui/Row.svelte';
  import Segmented from '$ui/Segmented.svelte';
  import { cards } from '$ui/cards.svelte';
  import { view } from '$ui/view.svelte';
  import { picker } from '$ui/picker.svelte';
  import { toast } from '$ui/toast.svelte';
  import { haptic } from '$ui/haptics';
  import { db } from '$data/store.svelte';
  import { saveSettings, setGoalWeight } from '$data/actions';
  import { bmi, defaultPace, guardrails, V, type Goal } from '$core/engine';
  import { kgPerWeek, planFor } from '$core/day';
  import { addDays, yearOf } from '$core/dates';
  import { kgToLb, lbToKg, weightText } from '$core/units';
  import { goalsFor, moves, nextPlan, pacesFor, targetsOf } from '$core/replan';
  import { LIMITS, weightWheel } from '$core/draft';
  import { num } from '$core/format';
  import type { Plan, Profile, Session } from '$core/records';
  import * as t from '$words';

  // a copy of the account taken as the card opens
  let was = $state.raw<{ profile: Profile; base: Plan; latest: number; sessions: Session[]; from: string } | null>(null);
  let goal = $state<Goal>('maintain');
  let rate = $state(0);
  let goalKg = $state<number | undefined>();

  $effect(() => {
    if (!cards.goal) return;
    untrack(() => {
      const from = addDays(view.today, 1);
      const profile = db.get('profile', 'profile'), base = planFor(db.live('plan'), from);
      if (!profile || !base) return void (cards.goal = false);
      const latest = db.live('weight').map((r) => r.data).filter((w) => w.date <= view.today).sort((a, b) => a.date.localeCompare(b.date)).at(-1)?.kg ?? base.weightKg;
      was = { profile: $state.snapshot(profile) as Profile, base, latest, sessions: db.get('program', 'program')?.sessions ?? [], from };
      goal = base.goal;
      rate = base.ratePctPerWeek;
      goalKg = base.goalWeightKg;
    });
  });

  const next = $derived.by(() => {
    if (!was) return null;
    const { goalWeightKg: _old, ...n } = nextPlan(was.base, was.profile, { profile: was.profile, goal, rate }, { weightKg: was.latest, sessions: was.sessions, year: yearOf(view.today), from: was.from });
    return goalKg && goal !== 'maintain' ? { ...n, goalWeightKg: goalKg } : n;
  });
  const planChanged = $derived(!!was && (goal !== was.base.goal || rate !== was.base.ratePctPerWeek));
  const changed = $derived(planChanged || (!!was && goalKg !== was.base.goalWeightKg));
  const moved = $derived(changed && !!was && !!next && moves(was.base, next));

  function pickGoal(g: Goal) {
    if (g === goal || !was) return;
    haptic();
    goal = g;
    rate = g === was.base.goal ? was.base.ratePctPerWeek : (defaultPace(g, bmi(was.base.weightKg, was.profile.heightCm), was.profile.experience)?.rate ?? 0);
    goalKg = g === was.base.goal ? was.base.goalWeightKg : undefined; // a new goal starts without a goal weight
  }
  async function askGoalWeight() {
    const { units, heightCm } = was!.profile, metric = units === 'metric';
    const minKg = Math.max(guardrails({ age: 0, heightCm, weightKg: was!.latest }).minGoalWeightKg, LIMITS.weightKg[0]);
    const { min, max } = weightWheel(units, minKg);
    const inUnit = Math.round((metric ? (goalKg ?? was!.latest) : kgToLb(goalKg ?? was!.latest)) * 10) / 10;
    const v = await picker.ask({
      title: t.plan.goalWeight, value: Math.min(max, Math.max(min, inUnit)), min, max, decimals: 1, unit: metric ? t.after.kg : t.after.lb, clearable: !!goalKg,
      range: (typed) => (typed < min ? t.plan.goalWeightLow(weightText(minKg, units)) : t.body.weightRange(weightText(LIMITS.weightKg[0], units, 0), weightText(LIMITS.weightKg[1], units, 0))),
    });
    if (v !== null) goalKg = v === 0 ? undefined : Math.max(minKg, Math.round((metric ? v : lbToKg(v)) * 100) / 100);
  }
  function save() {
    if (!changed || !was || !next) return;
    const { bodyFatPct, ...rest } = was.profile;
    // a new goal or pace is saved as a plan even when its numbers round the same; a goal weight alone edits today's plan
    const replan = moved || planChanged;
    saveSettings({ ...rest, ...(bodyFatPct ? { bodyFatPct } : {}) }, replan ? next : undefined);
    if (!replan) setGoalWeight(view.today, goalKg ?? null);
    toast(moved ? t.goalSheet.saved : t.goalSheet.savedOnly);
    cards.goal = false;
  }
</script>

{#snippet footer()}
  <Button variant="primary" size="lg" full disabled={!changed} onclick={save} data-testid="goal-save">{!changed || moved ? t.goalSheet.use : t.goalSheet.save}</Button>
{/snippet}

<Floating bind:open={cards.goal} title={t.goalSheet.title} {footer} testid="goal-sheet">
  {#if was && next}
    {@const { profile, base } = was}
    {@const paces = pacesFor(goal, profile, base.weightKg, { goal: base.goal, rate: base.ratePctPerWeek })}
    {@const targets = targetsOf(next, profile.sex, profile.calorieMode)}
    {#if base.flags.includes('maintainOnly')}
      <p class="text-body" data-testid="set-maintain-only">{t.goalSheet.maintainOnly}</p>
    {:else}
      <div class="grid auto-cols-fr grid-flow-col gap-2" role="radiogroup" aria-label={t.goalSheet.title} data-testid="set-goal">
        {#each goalsFor(profile.heightCm, base.weightKg) as g (g)}
          <button type="button" role="radio" aria-checked={g === goal} class="press text-callout min-h-18 rounded-md px-2 py-3 text-center font-medium text-balance {g === goal ? 'bg-ink text-canvas' : 'bg-surface-2'}" onclick={() => pickGoal(g)}>{t.goal[g]}</button>
        {/each}
      </div>
      <p class="text-callout text-ink-2 mt-2 text-center">{t.goal[`${goal}Line`]}</p>
      {#if paces.length}
        <div class="mt-4" data-testid="set-pace">
          {#if paces.length > 1}<Segmented label={t.pace.q} value={rate} onchange={(v) => (rate = v)} options={paces.map((p) => ({ value: p.rate, label: t.pace[p.name] }))} />{/if}
          <p class="text-callout text-ink-2 mt-2 text-center" data-testid="set-pace-line">{t.goalSheet.paceLine(weightText(kgPerWeek(next, profile.sex, profile.calorieMode), profile.units))}</p>
          {#if goal === 'gain' && rate >= V.gainPaceFaster}
            <p class="text-callout text-ink-2 mt-1 text-center">{t.pace.fasterGain}</p>
            <p class="text-caption text-ink-3 mt-1 text-center" data-testid="set-provisional">{t.plan.provisional}</p>
          {/if}
        </div>
      {/if}
      {#if goal !== 'maintain'}
        <div class="mt-2"><Row title={t.plan.goalWeight} caption={t.plan.goalWeightHint} value={goalKg ? weightText(goalKg, profile.units) : t.goalSheet.set} chevron onclick={askGoalWeight} testid="set-goal-weight" /></div>
      {/if}
    {/if}
    <div class="border-line mt-3 border-t pt-4" aria-live="polite" data-testid="set-target">
      {#if moved}
        <p class="text-caption text-ink-2">{t.goalSheet.from}</p>
        <p class="text-display num">{num(targets.every ?? targets.training)}<span class="text-callout text-ink-3 font-normal tracking-normal">{' '}{targets.every === undefined ? t.after.kcalTraining : t.after.kcalDay}</span></p>
        {#if targets.every === undefined}<p class="text-callout text-ink-2 num">{t.plan.onRest(num(targets.rest))}</p>{/if}
      {:else}
        <p class="text-callout text-ink-2">{t.goalSheet.same}</p>
      {/if}
    </div>
  {/if}
</Floating>
