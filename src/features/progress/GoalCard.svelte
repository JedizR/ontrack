<!-- Change the goal: the target it gives, which stays in sight, then the goal in words, the pace and whether every day has the
     same one, saved together. A goal weight moves no target: on its own it is kept as it is picked. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import Floating from '$ui/Floating.svelte';
  import Button from '$ui/Button.svelte';
  import Count from '$ui/Count.svelte';
  import Row from '$ui/Row.svelte';
  import Segmented from '$ui/Segmented.svelte';
  import Switch from '$ui/Switch.svelte';
  import Words from '$ui/Words.svelte';
  import { cards } from '$ui/cards.svelte';
  import { view } from '$ui/view.svelte';
  import { picker } from '$ui/picker.svelte';
  import { toast, undoToast } from '$ui/toast.svelte';
  import { haptic } from '$ui/haptics';
  import { db } from '$data/store.svelte';
  import { saveSettings, setGoalWeight } from '$data/actions';
  import { bmi, defaultPace, guardrails, V, type Goal } from '$core/engine';
  import { checkinWhen } from '$core/checkin-when';
  import { kgPerWeek, planFor } from '$core/day';
  import { addDays, dayTitleShort, yearOf } from '$core/dates';
  import { kgToLb, lbToKg, weightText } from '$core/units';
  import { goalsFor, nextPlan, pacesFor, targetsOf } from '$core/replan';
  import { LIMITS, weightRange } from '$core/draft';
  import { num } from '$core/format';
  import type { Plan, Profile, Session } from '$core/records';
  import * as t from '$words';

  // a copy of the account taken as the card opens
  let was = $state.raw<{ profile: Profile; base: Plan; latest: number; sessions: Session[]; from: string } | null>(null);
  let goal = $state<Goal>('maintain');
  let rate = $state(0);
  let goalKg = $state<number | undefined>();
  let mode = $state<Profile['calorieMode']>('matched');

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
      mode = profile.calorieMode;
    });
  });

  const planChanged = $derived(!!was && (goal !== was.base.goal || rate !== was.base.ratePctPerWeek));
  const next = $derived.by(() => {
    if (!was) return null;
    if (!planChanged) return was.base; // the same goal keeps its numbers, whatever a new formula would say
    const { goalWeightKg: _old, ...n } = nextPlan(was.base, was.profile, { profile: was.profile, goal, rate }, { weightKg: was.latest, sessions: was.sessions, year: yearOf(view.today), from: was.from });
    return goalKg && goal !== 'maintain' ? { ...n, goalWeightKg: goalKg } : n;
  });
  const evened = $derived(!!was && mode !== was.profile.calorieMode);
  const changed = $derived(planChanged || evened || (!!was && goalKg !== was.base.goalWeightKg));
  // a new goal or pace is checked after two weeks of its own
  const nextCheckin = $derived(planChanged && was && next ? checkinWhen([...db.live('plan'), { updatedAt: Infinity, data: next }], was.profile.checkinWeekday, was.from, db.live('checkin').map((r) => r.data.date)).next : null);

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
    const { min, max } = weightRange(units, minKg);
    const inUnit = Math.round((metric ? (goalKg ?? was!.latest) : kgToLb(goalKg ?? was!.latest)) * 10) / 10;
    const v = await picker.ask({
      title: t.plan.goalWeight, value: Math.min(max, Math.max(min, inUnit)), min, max, decimals: 1, unit: metric ? t.after.kg : t.after.lb, clearable: !!goalKg,
      range: (typed) => (typed < min ? t.plan.goalWeightLow(weightText(minKg, units)) : t.body.weightRange(weightText(LIMITS.weightKg[0], units, 0), weightText(LIMITS.weightKg[1], units, 0))),
    });
    if (v === null || !was) return;
    goalKg = v === 0 ? undefined : Math.max(minKg, Math.round((metric ? v : lbToKg(v)) * 100) / 100);
    if (planChanged || goalKg === was.base.goalWeightKg) return;
    const { from } = was, old = was.base.goalWeightKg;
    const keep = (kg?: number) => {
      setGoalWeight(from, kg ?? null);
      if (!planChanged) goalKg = kg;
      if (was) was = { ...was, base: { ...was.base, goalWeightKg: kg } };
    };
    keep(goalKg);
    undoToast(goalKg ? t.goalSheet.weightSaved : t.goalSheet.weightCleared, () => keep(old));
  }
  function save() {
    if (!changed || !was || !next) return;
    const { bodyFatPct, ...rest } = was.profile;
    // a new goal or pace is saved as a plan even when its numbers round the same; a goal weight alone edits the plan it was read from
    saveSettings({ ...rest, calorieMode: mode, ...(bodyFatPct ? { bodyFatPct } : {}) }, planChanged ? next : undefined);
    if (!planChanged && goalKg !== was.base.goalWeightKg) setGoalWeight(was.from, goalKg ?? null);
    toast(planChanged ? t.goalSheet.saved : t.goalSheet.savedOnly);
    cards.goal = false;
  }
</script>

{#snippet footer()}
  <Button variant="primary" size="lg" full disabled={!changed} onclick={save} data-testid="goal-save">{!changed || planChanged || evened ? t.goalSheet.use : t.goalSheet.save}</Button>
{/snippet}

<Floating bind:open={cards.goal} title={t.goalSheet.title} {footer} testid="goal-sheet">
  {#if was && next}
    {@const { profile, base } = was}
    {@const paces = pacesFor(goal, profile, base.weightKg, { goal: base.goal, rate: base.ratePctPerWeek })}
    {@const targets = targetsOf(next, profile.sex, mode)}
    <div class="bg-surface border-line sticky -top-1 z-10 -mx-1 mb-2 border-b px-1 pt-1 pb-3" aria-live="polite" data-testid="set-target">
      <p class="text-caption text-ink-2 num">{nextCheckin ? t.goalSheet.fromNext(dayTitleShort(nextCheckin)) : base.effectiveFrom > view.today ? t.goalSheet.tomorrow : evened ? t.goalSheet.now : t.goalSheet.current}</p>
      <p class="text-display num flex flex-wrap items-baseline gap-x-2"><Count value={targets.every ?? targets.training} /><span class="text-callout text-ink-3 font-normal tracking-normal">{targets.every === undefined ? t.after.kcalTraining : t.after.kcalDay}</span></p>
      {#if targets.every === undefined}<p class="text-callout text-ink-2 num">{t.plan.onRest(num(targets.rest))}</p>{/if}
    </div>
    {#if base.flags.includes('maintainOnly')}
      <p class="text-body" data-testid="set-maintain-only">{t.goalSheet.maintainOnly}</p>
    {:else}
      <Words small label={t.goalSheet.title} options={(['lose', 'gain', 'maintain'] as const).filter((g) => goalsFor(profile.heightCm, base.weightKg).includes(g)).map((g) => ({ title: t.goal[g], line: t.goal[`${g}Line`], on: g === goal, pick: () => pickGoal(g) }))} testid="set-goal" />
      {#if paces.length}
        <div class="mt-4" data-testid="set-pace">
          {#if paces.length > 1}<Segmented label={t.pace.q} value={rate} onchange={(v) => (rate = v)} options={paces.map((p) => ({ value: p.rate, label: t.pace[p.name] }))} />{/if}
          <p class="text-callout text-ink-2 mt-2" data-testid="set-pace-line">{t.goalSheet.paceLine(weightText(kgPerWeek(next, profile.sex, mode), profile.units))}</p>
          {#if goal === 'gain' && rate >= V.gainPaceFaster}
            <p class="text-callout text-ink-2 mt-1" data-testid="set-provisional">{t.pace.fasterGain} {t.plan.provisional}.</p>
          {/if}
        </div>
      {/if}
      {#if goal !== 'maintain'}
        <div class="mt-2"><Row title={t.plan.goalWeight} caption={t.plan.goalWeightHint} value={goalKg ? weightText(goalKg, profile.units) : t.goalSheet.set} chevron onclick={askGoalWeight} testid="set-goal-weight" /></div>
      {/if}
    {/if}
    <label class="block"><Row title={t.plan.even} caption={t.goalSheet.evenLine}>{#snippet trailing()}<Switch checked={mode === 'even'} label={t.plan.even} onchange={(on) => (mode = on ? 'even' : 'matched')} testid="set-even" />{/snippet}</Row></label>
    <Row title={t.goalSheet.how} chevron onclick={() => (cards.how = true)} testid="set-how" />
  {/if}
</Floating>
