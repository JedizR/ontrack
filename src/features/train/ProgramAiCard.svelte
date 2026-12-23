<!-- Say how you train or what to change; the coach proposes the whole week, shown day by day before anything changes.
     The numbers come from the engine, never from the model. Limits are the server's, answered as sentences. -->
<script lang="ts">
  import Floating from '$ui/Floating.svelte';
  import Button from '$ui/Button.svelte';
  import Facts from '$ui/Facts.svelte';
  import Skeleton from '$ui/Skeleton.svelte';
  import { haptic } from '$ui/haptics';
  import { undoToast } from '$ui/toast.svelte';
  import { askProgram } from '$data/coach';
  import { changeProgram } from '$data/actions';
  import { num } from '$core/format';
  import type { Program } from '$core/records';
  import type { Goal, Experience } from '$core/engine';
  import * as t from '$words';
  import { perDay } from './kcal';

  let { open = $bindable(), program, goal, experience, today, weightKg }: { open: boolean; program: Program; goal: Goal; experience: Experience; today: string; weightKg: number } = $props();

  let draft = $state('');
  let phase = $state<{ kind: 'idle' | 'asking' } | { kind: 'ready'; program: Program; summary: string } | { kind: 'failed'; message: string }>({ kind: 'idle' });
  $effect.pre(() => { if (open) { phase = { kind: 'idle' }; draft = ''; } });

  async function ask(q: string) {
    const question = q.trim().slice(0, 300);
    if (!question || phase.kind === 'asking') return;
    draft = question;
    haptic();
    phase = { kind: 'asking' };
    const r = await askProgram(question, $state.snapshot(program) as Program, { goal, experience }, today);
    phase = r.ok ? { kind: 'ready', program: r.program, summary: r.summary } : { kind: 'failed', message: r.error };
  }
  function use() {
    if (phase.kind !== 'ready') return;
    haptic();
    undoToast(t.aiProgram.used, changeProgram(phase.program));
    open = false;
  }
</script>

{#snippet footer()}
  {#if phase.kind === 'ready'}
    <p class="text-callout num text-ink-2 mb-3 text-center">{t.train.adds(num(perDay(phase.program.sessions, weightKg)))}</p>
    <Button variant="primary" size="lg" full onclick={use} data-testid="program-ai-use">{t.aiProgram.use}</Button>
  {:else}
    <Button variant="primary" size="lg" full disabled={!draft.trim() || phase.kind === 'asking'} onclick={() => ask(draft)} data-testid="program-ai-ask">{t.aiProgram.ask}</Button>
  {/if}
{/snippet}

<Floating bind:open title={t.aiProgram.title} step={phase.kind === 'ready'} onback={phase.kind === 'ready' ? () => (phase = { kind: 'idle' }) : undefined} backLabel={t.aiProgram.again} {footer} testid="program-ai-sheet">
  {#if phase.kind === 'ready'}
    <p data-testid="program-ai-summary">{phase.summary}</p>
    <p class="text-caption text-ink-3 mt-2">{t.coach.written}</p>
    <div class="mt-3" data-testid="program-ai-preview">
      {#each t.train.weekdays as name, d (name)}
        <div class="border-line text-callout flex items-start gap-3 border-t py-2.5">
          <span class="w-10 flex-none font-medium">{t.train.weekdaysShort[d]}</span>
          <span class="min-w-0 flex-1">
            {#each phase.program.sessions.filter((s) => s.weekday === d) as s (s.key)}
              <span class="block">{s.name} <span class="text-ink-2"><Facts facts={[t.after.minN(num(s.minutes)), !!s.exercises?.length && t.train.exN(num(s.exercises.length)), s.setup && t.train.machines[s.setup.machine]]} /></span></span>
            {:else}
              <span class="text-ink-2">{t.train.rest}</span>
            {/each}
          </span>
        </div>
      {/each}
    </div>
  {:else}
    <p class="text-ink-2">{t.aiProgram.lead}</p>
    <textarea bind:value={draft} rows="3" maxlength="300" placeholder={t.aiProgram.placeholder} aria-label={t.aiProgram.title} class="field mt-3 resize-none py-3" disabled={phase.kind === 'asking'} data-testid="program-ai-field"></textarea>
    {#if phase.kind === 'asking'}
      <div class="mt-4 flex flex-col gap-2" aria-busy="true" aria-label={t.ask.thinking}>
        <Skeleton class="h-4 w-3/4 rounded-xs" /><Skeleton class="h-10 w-full rounded-sm" /><Skeleton class="h-10 w-full rounded-sm" />
      </div>
    {:else}
      {#if phase.kind === 'failed'}<p class="text-callout text-alert mt-3" role="alert">{phase.message}</p>{/if}
      <div class="mt-3 flex flex-col items-start gap-2" data-testid="program-ai-chips">
        {#each t.aiProgram.chips as c (c)}
          <button type="button" class="press bg-surface-2 active:bg-surface-3 text-callout min-h-11 rounded-md px-4 py-2 text-left" onclick={() => ask(c)} data-testid="program-ai-chip">{c}</button>
        {/each}
      </div>
    {/if}
  {/if}
</Floating>
