<!-- The body the numbers rest on: the edits, then the target they give from tomorrow, before anything is saved. The card
     that holds it pins `label()` as its action and calls `save()`. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import { toast } from '$ui/toast.svelte';
  import Row from '$ui/Row.svelte';
  import Words from '$ui/Words.svelte';
  import * as t from '$words';
  import { num } from '$core/format';
  import { db } from '$data/store.svelte';
  import { view } from '$ui/view.svelte';
  import { picker } from '$ui/picker.svelte';
  import { saveSettings } from '$data/actions';
  import { V } from '$core/engine';
  import { planFor } from '$core/day';
  import { addDays, yearOf } from '$core/dates';
  import { cmToIn, feet, ftInToCm, heightText, readFeet } from '$core/units';
  import { moves, nextPlan, targetsOf } from '$core/replan';
  import { LIMITS } from '$core/draft';
  import type { Profile } from '$core/records';

  let { done }: { done: () => void } = $props();

  // the page edits a copy taken when it opens
  const was = untrack(() => JSON.parse(JSON.stringify(db.get('profile', 'profile'))) as Profile);
  const from = addDays(view.today, 1);
  const base = untrack(() => planFor(db.live('plan'), from)!);
  const year = yearOf(view.today);
  const latest = untrack(() => db.live('weight').map((r) => r.data).filter((w) => w.date <= view.today).sort((a, b) => a.date.localeCompare(b.date)).at(-1)?.kg ?? base.weightKg);
  const sessions = untrack(() => db.get('program', 'program')?.sessions ?? []);

  let draft = $state<Profile>(JSON.parse(JSON.stringify(was)));

  const next = $derived.by(() => {
    const n = nextPlan(base, was, { profile: draft, goal: base.goal, rate: base.ratePctPerWeek }, { weightKg: latest, sessions, year, from });
    return base.goalWeightKg && base.goal !== 'maintain' ? { ...n, goalWeightKg: base.goalWeightKg } : n;
  });
  // only what the user changed counts: a plan from an older engine version is not news on its own
  const changed = $derived(JSON.stringify(draft) !== JSON.stringify(was));
  const moved = $derived(changed && moves(base, next));
  const targets = $derived(targetsOf(next, draft.sex, draft.calorieMode));
  const edit = (c: Partial<Profile>) => { draft = { ...draft, ...c }; };

  export const label = () => (!changed || moved ? t.settings.useTarget : t.settings.saveChanges);
  export const ready = () => changed;
  export function save() {
    if (!changed) return;
    const { bodyFatPct, ...rest } = draft;
    saveSettings({ ...rest, ...(bodyFatPct ? { bodyFatPct } : {}) }, moved ? next : undefined);
    toast(moved ? t.settings.saved : t.settings.savedOnly);
    done();
  }

  async function askYear() {
    const v = await picker.ask({ title: t.settings.birthYear, value: draft.birthYear, min: year - LIMITS.oldestAge, max: year - V.minAge, unit: '' });
    if (v && v !== draft.birthYear) edit({ birthYear: v });
  }
  async function askHeight() {
    const metric = draft.units === 'metric';
    const inch = ftInToCm(0, 1), [lo, hi] = LIMITS.heightCm, start = metric ? Math.round(draft.heightCm) : cmToIn(draft.heightCm);
    const v = await picker.ask({
      title: t.settings.height, value: start, min: metric ? lo : Math.ceil(lo / inch), max: metric ? hi : Math.floor(hi / inch), unit: metric ? t.after.cm : '',
      ruler: metric ? undefined : { major: 12, show: feet, read: readFeet, say: (v) => heightText(v * inch, 'imperial') },
    });
    if (v && v !== start) edit({ heightCm: metric ? v : Math.round(v * inch * 10) / 10 }); // Save on an unmoved ruler keeps the exact height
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
  const words = <T,>(list: readonly { value: T; label: string; caption?: string }[], now: T, pick: (v: T) => void) => list.map((o) => ({ title: o.label, line: o.caption, on: now === o.value, pick: () => pick(o.value) }));
</script>

<div class="flex flex-col gap-6" data-testid="plan-page">
  <section><h3 class="text-subhead mb-1">{t.settings.sex}</h3><Words small label={t.settings.sex} options={words(SEXES, draft.sex, (v) => edit({ sex: v }))} testid="set-sex" /></section>
  <div>
    <Row title={t.settings.birthYear} value={String(draft.birthYear)} onclick={askYear} chevron testid="set-born" />
    <Row title={t.settings.height} value={heightText(draft.heightCm, draft.units)} onclick={askHeight} chevron testid="set-height" />
    <Row title={t.plan.bodyFat} value={draft.bodyFatPct ? `${num(draft.bodyFatPct)}${t.after.percent}` : t.plan.noneYet} onclick={askBodyFat} chevron testid="set-bodyfat" />
  </div>
  <section><h3 class="text-subhead mb-1">{t.settings.movement}</h3><Words small label={t.settings.movement} options={words(MOVES, draft.neat, (v) => edit({ neat: v }))} testid="set-move" /></section>
  <section><h3 class="text-subhead mb-1">{t.settings.experience}</h3><Words small label={t.settings.experience} options={words(LEVELS, draft.experience, (v) => edit({ experience: v }))} testid="set-experience" /></section>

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
</div>
