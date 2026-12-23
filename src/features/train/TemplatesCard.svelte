<!-- The ready programs. A tap shows one and what it changes; using it replaces the current program, with Undo. -->
<script lang="ts">
  import Floating from '$ui/Floating.svelte';
  import Button from '$ui/Button.svelte';
  import Row from '$ui/Row.svelte';
  import { undoToast } from '$ui/toast.svelte';
  import { changeProgram } from '$data/actions';
  import { TEMPLATES, type Template } from '$core/tables/templates';
  import { LIBRARY } from '$core/tables/exercises';
  import { MUSCLES, V, analyseProgram, type Experience, type Goal } from '$core/engine';
  import { num } from '$core/format';
  import * as t from '$words';
  import { perDay } from './kcal';

  let { open = $bindable(), goal, experience, weightKg }: { open: boolean; goal: Goal; experience: Experience; weightKg: number } = $props();
  let chosen = $state<Template | null>(null);
  $effect.pre(() => { if (open) chosen = null; });
  const a = $derived(chosen ? analyseProgram(chosen.sessions, { goal, experience, library: LIBRARY }) : null);

  function use() {
    if (!chosen) return;
    undoToast(t.train.saved, changeProgram({ name: chosen.name, sessions: $state.snapshot(chosen.sessions) }));
    open = false;
  }
</script>

{#snippet footer()}
  <p class="text-callout num text-ink-2 mb-3 text-center">{t.train.adds(num(perDay(chosen!.sessions, weightKg)))}</p>
  <Button variant="primary" size="lg" full onclick={use} data-testid="template-confirm">{t.train.use}</Button>
{/snippet}

<Floating bind:open title={chosen?.name ?? t.train.templates} step={chosen?.id ?? ''} onback={chosen ? () => (chosen = null) : undefined} backLabel={t.train.back} footer={chosen ? footer : undefined} testid="templates-sheet">
  {#if chosen && a}
    <p>{t.train.suits[chosen.id]}</p>
    <p class="text-callout text-ink-2 mt-3">{t.train.balanceOf(num(MUSCLES.filter((m) => a.muscles[m].band === 'inRange').length), num(MUSCLES.length), num(V.setsRange), num(V.setsHigh))}</p>
    {#if a.aerobicMinutes}<p class="text-callout text-ink-2" data-testid="template-cardio">{t.train.cardioOf(num(a.aerobicMinutes), num(V.aerobicMinutes.min), num(V.aerobicMinutes.max))}</p>{/if}
    <p class="text-callout text-ink-2 mt-3">{t.train.useBody}</p>
  {:else}
    {#each TEMPLATES as tpl (tpl.id)}
      <Row title={tpl.name} caption={t.train.perWeek(num(tpl.daysPerWeek))} onclick={() => (chosen = tpl)} chevron testid="template-{tpl.id}" />
    {/each}
  {/if}
</Floating>
