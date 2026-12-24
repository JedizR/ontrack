<!-- Up to twelve weeks of training as one range of hills, and one sentence about what changed. Reads the store itself, so it can
     stand in any card. Only what was done, and the plan that was in force; nothing before the account began. -->
<script lang="ts">
  import Facts from '$ui/Facts.svelte';
  import Ridge from '$ui/Ridge.svelte';
  import { sessionTitle } from '$core/session-title';
  import { view } from '$ui/view.svelte';
  import { db } from '$data/store.svelte';
  import { addDays, dayTitleShort, monthShort, shortDate, weekdayOf } from '$core/dates';
  import { num } from '$core/format';
  import { daysIn, firstDay, pace, trainWeeks, weeksOf } from '$core/workout';
  import * as t from '$words';

  const input = $derived({ plans: db.live('plan'), sessions: db.get('program', 'program')?.sessions ?? [], logs: db.live('slog').map((r) => r.data), today: view.today });
  const weeks = $derived(trainWeeks(input, weeksOf(input)));
  // a month is named on its first line
  const months = $derived(weeks.map((w) => monthShort(addDays(w.start, 6))));
  const rows = $derived(weeks.map((w, r) => ({ name: months[r] !== months[r - 1] ? months[r] : undefined, days: w.days })));
  // fewer weeks have more room each
  const size = $derived(weeks.length < 2 ? { high: 84, gap: 0 } : weeks.length < 5 ? { high: 74, gap: 32 } : weeks.length < 9 ? { high: 62, gap: 26 } : { high: 54, gap: 20 });

  const sentence = $derived.by(() => {
    const { now, was } = pace(weeks, firstDay(input)), w = t.train.weeks, done = daysIn(weeks.at(-1)!);
    if (!weeks.some(daysIn)) return w.none;
    if (now === null) return w.first(num(done));
    return was === null ? w.pace(num(now)) : now > was ? w.up(num(now), num(was)) : now < was ? w.down(num(now), num(was)) : w.same(num(now));
  });

  let at = $state<{ week: number; day: number } | null>(null);
  const read = $derived.by(() => {
    if (!at) return null;
    const w = weeks[at.week], d = w.days[at.day], done = d.items.filter((i) => i.status === 'done'), list = done.length || d.date < view.today ? done : d.items.filter((i) => !i.status);
    const minutes = list.reduce((a, i) => a + i.session.minutes, 0);
    return {
      title: list.map((i) => sessionTitle(i.session)).join(', ') || (d.date < view.today && d.items.length ? t.history.nothing : t.train.rest),
      facts: [dayTitleShort(d.date), !!minutes && t.after.minN(num(minutes)), !done.length && !!minutes && t.train.planned, t.train.weeks.that(num(daysIn(w)))],
    };
  });
</script>

<div data-testid="weeks">
  <div class="min-h-13" aria-live="polite">
    <p class="text-subhead {read ? 'truncate' : 'text-balance'}" data-testid="weeks-line">{read?.title ?? sentence}</p>
    <p class="text-callout text-ink-2 num mt-0.5" data-testid="weeks-read">{#if read}<Facts facts={read.facts} />{:else}{t.train.weeks.hint}{/if}</p>
  </div>
  <div class="mt-2"><Ridge weeks={rows} today={(weekdayOf(view.today) + 1) % 7} label={t.train.weeks.label(num(weeks.length))} left={40} high={size.high} gap={size.gap} surface bind:at /></div>
  <ul class="sr-only">{#each weeks as w (w.start)}<li>{t.train.weeks.row(shortDate(w.start), num(daysIn(w)), num(w.days.reduce((a, d) => a + d.done, 0)))}</li>{/each}</ul>
</div>
