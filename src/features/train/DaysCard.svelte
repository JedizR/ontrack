<!-- Move the week's sessions between days, all at once. Cardio after a lift moves with it. -->
<script lang="ts">
  import Floating from '$ui/Floating.svelte';
  import Button from '$ui/Button.svelte';
  import { undoToast } from '$ui/toast.svelte';
  import { changeProgram } from '$data/actions';
  import { num } from '$core/format';
  import * as t from '$words';
  import type { Program } from '$core/records';
  import DayPicker from '$ui/DayPicker.svelte';
  import { perDay } from './kcal';

  let { open = $bindable(), program, weightKg }: { open: boolean; program: Program; weightKg: number } = $props();

  let draft = $state<Program['sessions']>([]);
  $effect.pre(() => { if (open) draft = $state.snapshot(program.sessions); });
  const after = (key: string) => `${key.slice(0, 18)}-c`;
  const linked = $derived(new Set(draft.map((s) => after(s.key))));

  function move(key: string, weekday: number) {
    for (const s of draft) if (s.key === key || s.key === after(key)) s.weekday = weekday;
  }
  function save() {
    if (JSON.stringify(draft) !== JSON.stringify(program.sessions)) undoToast(t.train.saved, changeProgram({ name: program.name, sessions: $state.snapshot(draft) }));
    open = false;
  }
</script>

{#snippet footer()}
  <p class="text-callout num text-ink-2 mb-3 text-center" aria-live="polite">{t.train.adds(num(perDay(draft, weightKg)))}</p>
  <Button variant="primary" size="lg" full onclick={save} data-testid="days-save">{t.train.save}</Button>
{/snippet}

<Floating bind:open title={t.train.changeDays} testid="days-card" {footer}>
  <div class="flex flex-col gap-5">
    {#each draft.filter((s) => !linked.has(s.key)) as s (s.key)}
      <div data-testid="days-session">
        <p class="text-body mb-1 font-medium">{s.name}</p>
        <DayPicker value={s.weekday} onpick={(d) => move(s.key, d)} label={s.name} />
      </div>
    {/each}
  </div>
</Floating>
