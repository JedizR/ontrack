<!-- One suggestion at most: a program that fits a week with no exercises listed, else how long this person has lifted. -->
<script lang="ts">
  import Box from '$ui/Box.svelte';
  import BoxHead from '$ui/BoxHead.svelte';
  import Button from '$ui/Button.svelte';
  import Chip from '$ui/Chip.svelte';
  import { collapse } from '$ui/haptics';
  import { undoToast } from '$ui/toast.svelte';
  import { view } from '$ui/view.svelte';
  import { db } from '$data/store.svelte';
  import { prefs } from '$data/prefs.svelte';
  import { changeProgram, saveSettings } from '$data/actions';
  import { TEMPLATES, suggestTemplate, type TrainKind } from '$core/tables/templates';
  import { STRENGTH, type Experience, type Goal } from '$core/engine';
  import { planFor } from '$core/day';
  import { addDays } from '$core/dates';
  import { num } from '$core/format';
  import type { Profile, Session } from '$core/records';
  import * as t from '$words';
  import { perDay } from './kcal';

  let { sessions, goal, experience, weightKg }: { sessions: Session[]; goal: Goal; experience: Experience; weightKg: number } = $props();

  const lifts = $derived(sessions.some((s) => s.type === 'strength' || s.type === 'circuit'));
  const kind = $derived<TrainKind>(lifts && sessions.some((s) => s.type === 'cardio') ? 'both' : lifts ? 'lifting' : 'cardio');
  const days = $derived(new Set(sessions.map((s) => s.weekday)).size);
  const tpl = $derived.by(() => {
    if (prefs.suggestOff || sessions.some((s) => s.exercises?.length)) return undefined;
    const id = suggestTemplate(kind, days, experience, goal);
    return TEMPLATES.find((x) => x.id === id);
  });
  // a gain week without lifting gets the strength sessions added to it; otherwise the template replaces the week
  const adds = $derived(kind === 'cardio');
  const program = $derived(tpl && (adds ? { name: '', sessions: [...tpl.sessions, ...sessions] } : { name: tpl.name, sessions: tpl.sessions }));

  // asked once per phone; a gain plan is asked in onboarding and Settings
  const profile = $derived(db.get('profile', 'profile'));
  const next = $derived(planFor(db.live('plan'), addDays(view.today, 1))?.goal ?? goal);
  const ask = $derived(!prefs.liftAsked && goal !== 'gain' && next !== 'gain' && !!profile && sessions.some((s) => STRENGTH.has(s.type)));
  let picked = $state<Profile['experience'] | null>(null);
  function save() {
    if (picked && profile) saveSettings({ ...$state.snapshot(profile), experience: picked }); // changes no target for lose or maintain
    prefs.liftAsked = true;
  }
</script>

{#if program && tpl}
  <div out:collapse={{ leave: true }}>
    <Box data-testid="train-suggest">
      <BoxHead eyebrow={t.suggest.title} title={tpl.name} line={adds ? t.suggest.gainLine : t.train.suits[tpl.id]} />
      <p class="text-callout num text-ink-2 mt-3">{t.train.adds(num(perDay(program.sessions, weightKg)))}</p>
      <div class="mt-2 flex flex-wrap gap-x-2">
        <Button size="sm" class="[&>span]:bg-canvas" onclick={() => undoToast(t.train.saved, changeProgram($state.snapshot(program)))} data-testid="suggest-use">{t.suggest.use}</Button>
        <Button variant="plain" size="sm" onclick={() => (prefs.suggestOff = true)} data-testid="suggest-later">{t.suggest.later}</Button>
      </div>
    </Box>
  </div>
{:else if ask}
  <div out:collapse={{ leave: true }}>
    <Box data-testid="train-experience">
      <BoxHead title={t.experience.q} line={t.experience.trainLine} />
      <div class="mt-3 flex flex-wrap gap-2 [&>button]:not-aria-pressed:bg-canvas" role="group" aria-label={t.experience.q}>
        {#each ['beginner', 'intermediate', 'advanced'] as const as level (level)}
          <Chip selected={picked === level} onclick={() => (picked = level)}>{t.experience[level]}</Chip>
        {/each}
      </div>
      <div class="mt-2 flex flex-wrap gap-x-2">
        <Button size="sm" class="[&>span]:bg-canvas" disabled={!picked} onclick={save} data-testid="experience-save">{t.experience.save}</Button>
        <Button variant="plain" size="sm" onclick={() => (prefs.liftAsked = true)} data-testid="experience-later">{t.suggest.later}</Button>
      </div>
    </Box>
  </div>
{/if}
