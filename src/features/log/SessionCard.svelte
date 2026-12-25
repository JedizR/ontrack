<!-- A training session's menu: done, or skip it today, which returns the day to its rest target. An activity of the day's own
     can only be taken off it. -->
<script lang="ts">
  import Floating from '$ui/Floating.svelte';
  import Button from '$ui/Button.svelte';
  import Facts from '$ui/Facts.svelte';
  import { cards } from '$ui/cards.svelte';
  import { haptic } from '$ui/haptics';
  import { undoToast } from '$ui/toast.svelte';
  import { db } from '$data/store.svelte';
  import { clearSessionLog, logSession } from '$data/actions';
  import { planFor } from '$core/day';
  import { ids } from '$core/records';
  import { sessionKcal } from '$core/engine';
  import { num } from '$core/format';
  import * as t from '$words';

  const extra = $derived(cards.session ? db.get('slog', ids.slog(cards.session.date, cards.session.key))?.extra : undefined);
  const plan = $derived(cards.session ? planFor(db.live('plan'), cards.session.date) : undefined);
  // the day's own plan first: the program may have changed since
  const s = $derived(extra ?? (cards.session ? [...(plan?.sessions ?? []), ...(db.get('program', 'program')?.sessions ?? [])].find((x) => x.key === cards.session!.key) : undefined));
  function mark(status: 'done' | 'skipped') {
    const s = cards.session;
    haptic(status === 'done' ? 'done' : 'tap');
    if (s) logSession({ date: s.date, sessionKey: s.key, status });
    cards.session = null;
  }
  function off() {
    const undo = clearSessionLog(cards.session!.date, cards.session!.key);
    haptic('firm');
    cards.session = null;
    undoToast(t.train.removed, undo);
  }
</script>

<Floating bind:open={() => cards.session !== null, (v) => { if (!v) cards.session = null; }} title={cards.session?.name ?? ''} testid="session-card">
  {#if s}<p class="text-body num"><Facts facts={[s.name !== t.train.types[s.type] && t.train.types[s.type], t.after.minN(num(s.minutes)), !!plan && t.today.burn(num(Math.round(sessionKcal(s, plan.weightKg))))]} /></p>{/if}
  {#if !extra}<p class="text-callout text-ink-2 mt-1">{t.today.skipEffect}</p>{/if}
  <div class="mt-5 flex flex-col gap-2">
    {#if extra}
      <Button size="lg" full onclick={off} data-testid="session-off">{t.today.takeOff}</Button>
    {:else}
      <Button variant="primary" size="lg" full onclick={() => mark('done')} data-testid="session-mark-done">{t.today.done}</Button>
      <Button size="lg" full onclick={() => mark('skipped')} data-testid="session-skip">{t.today.skip}</Button>
    {/if}
  </div>
</Floating>
