<!-- The ready programs. A tap shows one and what it changes; using it replaces the current program, with Undo. -->
<script lang="ts">
  import Floating from '$ui/Floating.svelte';
  import Button from '$ui/Button.svelte';
  import Row from '$ui/Row.svelte';
  import { TEMPLATES, type Template } from '$core/tables/templates';
  import { LIBRARY } from '$core/tables/exercises';
  import { MUSCLES, V, analyseProgram, type Experience, type Goal } from '$core/engine';
  import { num } from '$core/format';
  import * as t from '$words';
  import { ridge } from '$ui/ridge';
  import type { Program, Session } from '$core/records';
  import { freshKeys, perDay, use } from './program';
  import Proposal from './Proposal.svelte';

  let { open = $bindable(), first = null, program, goal, experience, weightKg }: { open: boolean; /** the one it opens on */ first?: string | null; /** the one it would replace */ program: Program; goal: Goal; experience: Experience; weightKg: number } = $props();
  let chosen = $state<Template | null>(null);
  $effect.pre(() => { if (open) chosen = TEMPLATES.find((x) => x.id === first) ?? null; });
  const a = $derived(chosen ? analyseProgram(chosen.sessions, { goal, experience, library: LIBRARY }) : null);

  // a program's week in small: its line of hills, Sunday first
  const hills = (list: Session[]) => ridge([6, 0, 1, 2, 3, 4, 5].map((d) => list.filter((s) => s.weekday === d).reduce((a, s) => a + s.minutes, 0) / 6), 48, 32);

  function take() {
    if (chosen && use({ name: chosen.name, sessions: freshKeys($state.snapshot(chosen.sessions)) }, t.train.saved)) open = false;
  }
</script>

{#snippet footer()}
  <p class="text-callout num text-ink-2 mb-3 text-center">{t.train.adds(num(perDay(chosen!.sessions, weightKg)))}</p>
  <Button variant="primary" size="lg" full onclick={take} data-testid="template-confirm">{t.train.use}</Button>
{/snippet}

<Floating bind:open title={chosen?.name ?? t.train.templates} step={chosen?.id ?? ''} onback={chosen ? () => (chosen = null) : undefined} backLabel={t.train.back} footer={chosen ? footer : undefined} testid="templates-sheet">
  {#if chosen && a}
    <p>{t.train.suits[chosen.id]}</p>
    <div class="mt-3"><Proposal sessions={chosen.sessions} was={program.sessions} testid="template-week" /></div>
    <p class="text-callout text-ink-2 mt-3">{t.train.balanceOf(num(MUSCLES.filter((m) => a.muscles[m].band === 'inRange').length), num(MUSCLES.length), num(V.setsRange), num(V.setsHigh))}</p>
    {#if a.aerobicMinutes}<p class="text-callout text-ink-2" data-testid="template-cardio">{t.train.cardioOf(num(a.aerobicMinutes), num(V.aerobicMinutes.min), num(V.aerobicMinutes.max))}</p>{/if}
    {#if program.sessions.length}<p class="text-callout text-ink-2 mt-3">{t.train.useBody}</p>{/if}
  {:else}
    {#each TEMPLATES as tpl (tpl.id)}
      <Row title={tpl.name} caption={t.train.minWeek(num(tpl.sessions.reduce((a, s) => a + s.minutes, 0)))} onclick={() => (chosen = tpl)} chevron testid="template-{tpl.id}">
        {#snippet leading()}<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={hills(tpl.sessions)} /></svg>{/snippet}
      </Row>
    {/each}
  {/if}
</Floating>
