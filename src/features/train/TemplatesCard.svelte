<!-- The ready programs, with the one before this first and none at all last. A tap shows one and what it changes; using it
     replaces the current program, with Undo. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import Floating from '$ui/Floating.svelte';
  import Button from '$ui/Button.svelte';
  import Row from '$ui/Row.svelte';
  import { TEMPLATES } from '$core/tables/templates';
  import { LIBRARY } from '$core/tables/exercises';
  import { MUSCLES, V, analyseProgram, type Experience, type Goal } from '$core/engine';
  import { num } from '$core/format';
  import * as t from '$words';
  import { prefs } from '$data/prefs.svelte';
  import { ridge } from '$ui/ridge';
  import type { Program, Session } from '$core/records';
  import { freshKeys, later, perDay, use } from './program';
  import Proposal from './Proposal.svelte';

  let { open = $bindable(), first = null, program, goal, experience, weightKg }: { open: boolean; /** the one it opens on */ first?: string | null; /** the one it would replace */ program: Program; goal: Goal; experience: Experience; weightKg: number } = $props();
  type Choice = { id: string; title: string; caption: string; line: string; program: Program };
  const week = (list: Session[]) => t.train.minWeek(num(list.reduce((a, s) => a + s.minutes, 0)));
  const list = $derived.by((): Choice[] => {
    const last = prefs.lastProgram;
    return [
      // under its own keys, so what was ticked is its own again; one already back is not offered
      ...(last?.sessions.length && !last.sessions.some((s) => program.sessions.some((x) => x.key === s.key)) ? [{ id: 'before', title: t.train.before, caption: last.name || week(last.sessions), line: last.name, program: last }] : []),
      ...TEMPLATES.map((x) => ({ id: x.id, title: x.name, caption: week(x.sessions), line: t.train.suits[x.id], program: { name: x.name, sessions: freshKeys(x.sessions) } })),
      ...(program.sessions.length ? [{ id: 'none', title: t.train.none, caption: t.train.noneLine, line: t.train.noneBody, program: { name: '', sessions: [] } }] : []),
    ];
  });
  let chosen = $state<Choice | null>(null);
  $effect.pre(() => { if (open) { const id = first; chosen = untrack(() => list.find((x) => x.id === id) ?? null); } });
  const sessions = $derived(chosen?.program.sessions ?? []);
  const a = $derived(chosen ? analyseProgram(sessions, { goal, experience, library: LIBRARY }) : null);

  // a program's week in small: its line of hills, Sunday first
  const hills = (list: Session[]) => ridge([6, 0, 1, 2, 3, 4, 5].map((d) => list.filter((s) => s.weekday === d).reduce((a, s) => a + s.minutes, 0) / 6), 48, 32);

  function take() {
    if (chosen && use($state.snapshot(chosen.program) as Program, sessions.length || later() ? undefined : t.train.emptyTitle)) open = false;
  }
</script>

{#snippet footer()}
  {#if sessions.length}<p class="text-callout num text-ink-2 mb-3 text-center">{t.train.adds(num(perDay(sessions, weightKg)))}</p>{/if}
  <Button variant="primary" size="lg" full onclick={take} data-testid="template-confirm">{sessions.length ? t.train.use : t.train.noneUse}</Button>
{/snippet}

<Floating bind:open title={chosen?.title ?? t.train.templates} step={chosen?.id ?? ''} onback={chosen ? () => (chosen = null) : undefined} backLabel={t.train.back} footer={chosen ? footer : undefined} testid="templates-sheet">
  {#if chosen && a}
    {#if chosen.line}<p>{chosen.line}</p>{/if}
    <div class="mt-3"><Proposal {sessions} was={program.sessions} testid="template-week" /></div>
    {#if a.hasExercises}<p class="text-callout text-ink-2 mt-3">{t.train.balanceOf(num(MUSCLES.filter((m) => a.muscles[m].band === 'inRange').length), num(MUSCLES.length), num(V.setsRange), num(V.setsHigh))}</p>{/if}
    {#if a.aerobicMinutes}<p class="text-callout text-ink-2" data-testid="template-cardio">{t.train.cardioOf(num(a.aerobicMinutes), num(V.aerobicMinutes.min), num(V.aerobicMinutes.max))}</p>{/if}
    {#if program.sessions.length}<p class="text-callout text-ink-2 mt-3">{t.train.useBody(later())}</p>{/if}
  {:else}
    {#each list as c (c.id)}
      <Row title={c.title} caption={c.caption} onclick={() => (chosen = c)} chevron testid="template-{c.id}">
        {#snippet leading()}<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={hills(c.program.sessions)} /></svg>{/snippet}
      </Row>
    {/each}
  {/if}
</Floating>
