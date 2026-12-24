<!-- Move the week's sessions between days, all at once. Cardio after a lift moves with it. -->
<script lang="ts">
  import Floating from '$ui/Floating.svelte';
  import Button from '$ui/Button.svelte';
  import { num } from '$core/format';
  import * as t from '$words';
  import { sessionTitle } from '$core/session-title';
  import { afterKey, moveSession } from '$core/workout';
  import type { Program, Session } from '$core/records';
  import DayPicker from '$ui/DayPicker.svelte';
  import { perDay, use } from './program';

  let { open = $bindable(), program, weightKg }: { open: boolean; program: Program; weightKg: number } = $props();

  let draft = $state<Program['sessions']>([]);
  $effect.pre(() => { if (open) draft = $state.snapshot(program.sessions); });
  const linked = $derived(new Set(draft.map((s) => afterKey(s.key))));
  // four called Strength are four names: the day each is on now
  const titleOf = (s: Session) => {
    const name = sessionTitle(s), now = program.sessions.find((x) => x.key === s.key);
    return now && program.sessions.some((x) => x.key !== s.key && sessionTitle(x) === name) ? t.train.onDay(t.train.weekdays[now.weekday], name) : name;
  };
  const minutes = (key: string) => draft.filter((s) => s.key === key || s.key === afterKey(key)).reduce((a, s) => a + s.minutes, 0);

  function save() {
    if (JSON.stringify(draft) === JSON.stringify(program.sessions) || use({ name: program.name, sessions: $state.snapshot(draft) }, t.train.saved)) open = false;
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
        <p class="mb-1 flex items-baseline justify-between gap-3"><span class="min-w-0 truncate font-medium">{titleOf(s)}</span><span class="text-callout text-ink-2 num flex-none">{t.after.minN(num(minutes(s.key)))}</span></p>
        <DayPicker value={s.weekday} onpick={(d) => (draft = moveSession(draft, s.key, d))} label={titleOf(s)} />
      </div>
    {/each}
  </div>
</Floating>
