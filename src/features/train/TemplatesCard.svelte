<!-- SCREENS.md section 8, Templates: each program with its days a week, who it suits, the muscle balance it produces
     and, for the two with cardio, its cardio minutes. "Use this program" replaces the current one after a confirm; the
     targets follow from tomorrow. -->
<script lang="ts">
  import Floating from '$ui/Floating.svelte';
  import Button from '$ui/Button.svelte';
  import { changeProgram } from '$data/actions';
  import { TEMPLATES, type Template } from '$core/tables/templates';
  import { LIBRARY } from '$core/tables/exercises';
  import { MUSCLES, V, analyseProgram, type Experience, type Goal } from '$core/engine';
  import { num } from '$core/format';
  import { undoToast } from '$ui/toast.svelte';
  import * as t from '$words';

  let { open = $bindable(), goal, experience }: { open: boolean; goal: Goal; experience: Experience } = $props();
  let confirm = $state<Template | null>(null);

  const analysed = $derived(TEMPLATES.map((tpl) => analyseProgram(tpl.sessions, { goal, experience, library: LIBRARY })));
  function use() {
    if (!confirm) return;
    undoToast(t.train.saved, changeProgram({ name: confirm.name, sessions: $state.snapshot(confirm.sessions) }));
    confirm = null;
    open = false;
  }
</script>

<Floating bind:open title={t.train.templates} layer="base" testid="templates-sheet">
  <div class="flex flex-col gap-3">
  {#each TEMPLATES as tpl, i (tpl.id)}
    {@const a = analysed[i]}
    <div class="bg-surface-2 rounded-lg p-6" data-testid="template-{tpl.id}">
      <!-- U3: four lines of one caption read as one grey block; now the days, the name, who it suits, then the numbers -->
      <p class="text-eyebrow text-ink-2">{t.train.perWeek(num(tpl.daysPerWeek))}</p>
      <h3 class="text-subhead mt-1">{tpl.name}</h3>
      <p class="text-callout text-ink-2 mt-1">{t.train.suits[tpl.id]}</p>
      <p class="text-caption text-ink-2 mt-2">{t.train.balanceOf(num(MUSCLES.filter((m) => a.muscles[m].band === 'inRange').length), num(MUSCLES.length), num(V.setsRange), num(V.setsHigh))}</p>
      {#if a.aerobicMinutes}<p class="text-caption text-ink-2" data-testid="template-cardio">{t.train.cardioOf(num(a.aerobicMinutes), num(V.aerobicMinutes.min), num(V.aerobicMinutes.max))}</p>{/if}
      <Button variant="plain" size="sm" class="mt-1 -ml-4" onclick={() => (confirm = tpl)} data-testid="template-use">{t.train.use}</Button>
    </div>
  {/each}
  </div>
</Floating>

{#snippet footer()}
  <Button variant="primary" size="lg" full onclick={use} data-testid="template-confirm">{t.train.use}</Button>
{/snippet}
<Floating bind:open={() => confirm !== null, (v) => { if (!v) confirm = null; }} title={t.train.useTitle} layer="nested" testid="template-confirm-sheet" {footer}>
  <p class="text-body">{t.train.useBody(confirm?.name ?? '')}</p>
</Floating>
