<!-- Looking back: every past check-in, or every day since the account began, newest first. A day opens in Today. -->
<script lang="ts">
  import Floating from '$ui/Floating.svelte';
  import Row from '$ui/Row.svelte';
  import { cards } from '$ui/cards.svelte';
  import { view } from '$ui/view.svelte';
  import { prefs } from '$data/prefs.svelte';
  import { addDays, dayTitle, daysBetween, monthTitle } from '$core/dates';
  import { num } from '$core/format';
  import type { Account, DayStats } from '$core/progress';
  import * as t from '$words';

  let { kind = $bindable(null), acct, checkins }: { kind?: 'checkins' | 'days' | null; acct: Account; checkins: { date: string; outcome: string }[] } = $props();

  // built as it opens and kept while the card leaves, so a closed card costs nothing
  let shown = $state<'checkins' | 'days'>('days');
  let months = $state.raw<{ title: string; days: DayStats[] }[]>([]);
  $effect(() => {
    if (!kind) return;
    shown = kind;
    if (kind !== 'days') return;
    const out: { title: string; days: DayStats[] }[] = [];
    for (let i = 0, n = daysBetween(acct.first ?? view.today, view.today); i <= n; i++) {
      const d = acct.day(addDays(view.today, -i));
      if (!d) continue;
      const title = monthTitle(d.date);
      if (out.at(-1)?.title !== title) out.push({ title, days: [] });
      out.at(-1)!.days.push(d);
    }
    months = out;
  });

  function show(date: string) {
    kind = null;
    prefs.tab = 0;
    view.date = date;
    scrollTo({ top: 0 });
  }
</script>

<Floating bind:open={() => !!kind, (v) => { if (!v) kind = null; }} title={shown === 'days' ? t.history.title : t.progress.checkins} testid="history-sheet">
  {#if shown === 'checkins'}
    {#each checkins as c (c.date)}
      <Row title={dayTitle(c.date)} caption={c.outcome} chevron onclick={() => (cards.checkin = c.date)} testid="checkin-row" />
    {/each}
  {:else}
    {#each months as m, i (m.title)}
      <h3 class="text-caption text-ink-2 {i ? 'mt-5' : ''}">{m.title}</h3>
      {#each m.days as d (d.date)}
        <Row title={dayTitle(d.date)} value={d.items ? num(Math.round(d.intake)) : undefined} unit={t.after.kcal} onclick={() => show(d.date)} testid="history-day">
          {#snippet caption()}
            {#if d.onTrack}<span class="text-done-ink">{t.today.onTrack}</span>{:else if d.items}{t.checkin.target(num(d.target))}{:else}{t.history.nothing}{/if}
          {/snippet}
        </Row>
      {/each}
    {/each}
  {/if}
</Floating>
