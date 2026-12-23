<!-- The body and the goal: the edits, then the target they give from tomorrow, before anything is saved. The card that
     holds it pins `label()` as its action and calls `save()`. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import { toast } from '$ui/toast.svelte';
  import Row from '$ui/Row.svelte';
  import Segmented from '$ui/Segmented.svelte';
  import Options from './Options.svelte';
  import * as t from '$words';
  import { num } from '$core/format';
  import { db } from '$data/store.svelte';
  import { view } from '$ui/view.svelte';
  import { picker } from '$ui/picker.svelte';
  import { saveSettings, setGoalWeight } from '$data/actions';
  import { bmi, defaultPace, guardrails, V, type Goal } from '$core/engine';
  import { kgPerWeek, planFor } from '$core/day';
  import { addDays, yearOf } from '$core/dates';
  import { ftInToCm, heightText, kgToLb, lbToKg, weightText } from '$core/units';
  import { goalsFor, moves, nextPlan, pacesFor, targetsOf } from '$core/replan';
  import { LIMITS, weightWheel } from '$core/draft';
  import type { Profile } from '$core/records';

  let { mode, done }: { mode: 'profile' | 'goal'; done: () => void } = $props();

  // the page edits a copy taken when it opens
  const was = untrack(() => JSON.parse(JSON.stringify(db.get('profile', 'profile'))) as Profile);
  const from = addDays(view.today, 1);
  const base = untrack(() => planFor(db.live('plan'), from)!);
  const year = yearOf(view.today);
  const latest = untrack(() => db.live('weight').map((r) => r.data).filter((w) => w.date <= view.today).sort((a, b) => a.date.localeCompare(b.date)).at(-1)?.kg ?? base.weightKg);
  const sessions = untrack(() => db.get('program', 'program')?.sessions ?? []);

  let draft = $state<Profile>(JSON.parse(JSON.stringify(was)));
  let goal = $state<Goal>(base.goal);
  let rate = $state(base.ratePctPerWeek);
  // R5: the goal weight belongs to the goal, so it is edited here too (from Progress and Profile); a new goal starts without one
  let goalKg = $state<number | undefined>(base.goalWeightKg);

  const next = $derived.by(() => {
    const { goalWeightKg: _was, ...n } = nextPlan(base, was, { profile: draft, goal, rate }, { weightKg: latest, sessions, year, from });
    return goalKg && goal !== 'maintain' ? { ...n, goalWeightKg: goalKg } : n;
  });
  // only what the user changed counts: a plan from an older engine version is not news on its own
  const planChanged = $derived(goal !== base.goal || rate !== base.ratePctPerWeek);
  const changed = $derived(planChanged || goalKg !== base.goalWeightKg || JSON.stringify(draft) !== JSON.stringify(was));
  const moved = $derived(changed && moves(base, next));
  const targets = $derived(targetsOf(next, draft.sex, draft.calorieMode));
  const maintainOnly = base.flags.includes('maintainOnly');
  // goal and pace are judged at the plan's weight, the weight the plan's own pace was offered at
  const goals = goalsFor(was.heightCm, base.weightKg);
  const paces = $derived(pacesFor(goal, draft, base.weightKg, { goal: base.goal, rate: base.ratePctPerWeek }));
  const kg = $derived(kgPerWeek(next, draft.sex, draft.calorieMode));

  function pickGoal(g: Goal) {
    goal = g;
    rate = g === base.goal ? base.ratePctPerWeek : (defaultPace(g, bmi(base.weightKg, draft.heightCm), draft.experience)?.rate ?? 0);
    goalKg = g === base.goal ? base.goalWeightKg : undefined;
  }
  const metric = $derived(draft.units === 'metric');
  async function askGoalWeight() {
    const minKg = Math.max(guardrails({ age: 0, heightCm: draft.heightCm, weightKg: latest }).minGoalWeightKg, LIMITS.weightKg[0]);
    const { min, max } = weightWheel(draft.units, minKg);
    const shown = (kg: number) => Math.round((metric ? kg : kgToLb(kg)) * 10) / 10;
    const v = await picker.ask({
      title: t.plan.goalWeight, value: Math.min(max, Math.max(min, shown(goalKg ?? latest))), min, max, decimals: 1, unit: metric ? t.after.kg : t.after.lb,
      clearable: !!goalKg,
      range: (typed) => (typed < min ? t.plan.goalWeightLow(weightText(minKg, draft.units)) : t.body.weightRange(weightText(LIMITS.weightKg[0], draft.units, 0), weightText(LIMITS.weightKg[1], draft.units, 0))),
    });
    if (v !== null) goalKg = v === 0 ? undefined : Math.max(minKg, Math.round((metric ? v : lbToKg(v)) * 100) / 100);
  }
  const edit = (c: Partial<Profile>) => { draft = { ...draft, ...c }; };

  export const label = () => (!changed || moved ? t.settings.useTarget : t.settings.saveChanges);
  export const ready = () => changed;
  export function save() {
    if (!changed) return;
    const { bodyFatPct, ...rest } = draft;
    // a new goal or pace is saved as a plan even when its numbers round the same; a goal weight alone edits today's plan
    const replan = moved || planChanged;
    saveSettings({ ...rest, ...(bodyFatPct ? { bodyFatPct } : {}) }, replan ? next : undefined);
    if (!replan && goalKg !== base.goalWeightKg) setGoalWeight(view.today, goalKg ?? null);
    toast(moved ? t.settings.saved : t.settings.savedOnly);
    done();
  }

  async function askYear() {
    const v = await picker.ask({ title: t.settings.birthYear, value: draft.birthYear, min: year - LIMITS.oldestAge, max: year - V.minAge, unit: '' });
    if (v && v !== draft.birthYear) edit({ birthYear: v });
  }
  async function askHeight() {
    const metric = draft.units === 'metric';
    // shortcut: imperial height is one wheel of inches here, not onboarding's feet and inches pair; good enough to correct a height
    const inch = ftInToCm(0, 1);
    const [lo, hi] = LIMITS.heightCm;
    const start = metric ? Math.round(draft.heightCm) : Math.round(draft.heightCm / inch);
    const v = await picker.ask({
      title: t.settings.height,
      value: start,
      min: metric ? lo : Math.ceil(lo / inch),
      max: metric ? hi : Math.floor(hi / inch),
      unit: metric ? t.after.cm : t.after.in,
      hint: metric ? undefined : heightText(draft.heightCm, 'imperial'),
    });
    if (v && v !== start) edit({ heightCm: metric ? v : Math.round(v * inch * 10) / 10 }); // Save on an unchanged wheel keeps the exact height
  }
  async function askBodyFat() {
    const r = V.bodyFatRange;
    const v = await picker.ask({ title: t.plan.bodyFat, value: draft.bodyFatPct ?? 20, min: r.min, max: r.max, unit: t.after.percent, hint: t.plan.bodyFatHint, clearable: true });
    if (v !== null) edit({ bodyFatPct: v || undefined });
  }

  const steps = V.neatSteps;
  const SEXES = [{ value: 'male', label: t.sex.male }, { value: 'female', label: t.sex.female }, { value: 'unspecified', label: t.sex.unspecified, caption: t.sex.unspecifiedLine }] as const;
  const MOVES = [
    { value: 'seated', label: t.move.seated, caption: t.move.under(num(steps.seated)) },
    { value: 'light', label: t.move.light, caption: t.move.between(num(steps.seated), num(steps.light)) },
    { value: 'moving', label: t.move.moving, caption: t.move.between(num(steps.light), num(steps.moving)) },
    { value: 'physical', label: t.move.physical, caption: t.move.over(num(steps.moving)) },
  ] as const;
  const LEVELS = [{ value: 'beginner', label: t.experience.beginner }, { value: 'intermediate', label: t.experience.intermediate }, { value: 'advanced', label: t.experience.advanced }] as const;
  const GOALS = { lose: [t.goal.lose, t.goal.loseLine], maintain: [t.goal.maintain, t.goal.maintainLine], gain: [t.goal.gain, t.goal.gainLine] } as const;
</script>

<div class="flex flex-col gap-6" data-testid="plan-page">
  {#if mode === 'profile'}
    <section><h3 class="text-subhead mb-1">{t.settings.sex}</h3><Options label={t.settings.sex} value={draft.sex} onchange={(v) => edit({ sex: v })} options={SEXES} testid="set-sex" /></section>
    <div>
      <Row title={t.settings.birthYear} value={String(draft.birthYear)} onclick={askYear} testid="set-born" />
      <Row title={t.settings.height} value={heightText(draft.heightCm, draft.units)} onclick={askHeight} testid="set-height" />
      <Row title={t.plan.bodyFat} value={draft.bodyFatPct ? `${num(draft.bodyFatPct)}${t.after.percent}` : t.plan.noneYet} onclick={askBodyFat} testid="set-bodyfat" />
    </div>
    <section><h3 class="text-subhead mb-1">{t.settings.movement}</h3><Options label={t.settings.movement} value={draft.neat} onchange={(v) => edit({ neat: v })} options={MOVES} testid="set-move" /></section>
    <section><h3 class="text-subhead mb-1">{t.settings.experience}</h3><Options label={t.settings.experience} value={draft.experience} onchange={(v) => edit({ experience: v })} options={LEVELS} testid="set-experience" /></section>
  {:else if maintainOnly}
    <p class="text-body" data-testid="set-maintain-only">{t.settings.maintainOnly}</p>
  {:else}
    <section><h3 class="text-subhead mb-1">{t.goal.q}</h3><Options label={t.settings.goal} value={goal} onchange={pickGoal} options={goals.map((g) => ({ value: g, label: GOALS[g][0], caption: GOALS[g][1] }))} testid="set-goal" /></section>
    {#if paces.length}
      <section data-testid="set-pace">
        <h3 class="text-subhead mb-2">{t.pace.q}</h3>
        <Segmented label={t.pace.q} value={rate} onchange={(v) => (rate = v)} options={paces.map((p) => ({ value: p.rate, label: t.pace[p.name] }))} />
        <p class="text-callout text-ink-2 mt-2" data-testid="set-pace-line">{t.settings.paceLine(weightText(kg, draft.units))}</p>
        {#if goal === 'gain' && rate >= V.gainPaceFaster}
          <p class="text-callout text-ink-2 mt-1">{t.pace.fasterGain}</p>
          <p class="text-caption text-ink-3 mt-1" data-testid="set-provisional">{t.plan.provisional}</p>
        {/if}
      </section>
    {/if}
  {/if}

  <!-- the payoff before saving: the target this gives, from tomorrow -->
  <div class="bg-surface-2 rounded-lg p-4" data-testid="set-target" aria-live="polite">
    {#if moved}
      <p class="text-caption text-ink-2">{t.settings.newTarget}</p>
      <p class="text-subhead num">{targets.every !== undefined ? t.settings.targetEvery(num(targets.every)) : t.settings.targetTraining(num(targets.training))}</p>
      {#if targets.every === undefined}<p class="text-callout num text-ink-2">{t.plan.onRest(num(targets.rest))}</p>{/if}
    {:else}
      <p class="text-callout text-ink-2">{t.settings.targetSame}</p>
    {/if}
  </div>
  {#if mode === 'goal' && !maintainOnly && goal !== 'maintain'}
    <Row title={t.plan.goalWeight} caption={t.plan.goalWeightHint} value={goalKg ? weightText(goalKg, draft.units) : t.progress.boxSet} onclick={askGoalWeight} testid="set-goal-weight" />
  {/if}
</div>
