<!-- Four weeks of seven rounded squares, Sunday to Saturday, this week at the bottom, each row named by its Sunday.
     Green a workout, grey a training day without one, an outline a rest day, faint the days to come or before the plan. -->
<script lang="ts">
  import { addDays, monthShort, weekdayOf } from '$core/dates';
  import * as t from '$words';

  let { days, today, label }: { days: { date: string; state: 'done' | 'missed' | 'rest' }[]; today: string; label: string } = $props();

  // 180 high, as the other charts are with their two text lines
  const HEAD = 20, LEFT = 60, P = 40, S = 32;
  // the Sunday that starts this week, then three weeks back (weekdayOf counts Monday as 0)
  const start = $derived(addDays(today, -((weekdayOf(today) + 1) % 7) - 21));
  const cells = $derived.by(() => {
    const known = new Map(days.filter((d) => d.date <= today).map((d) => [d.date, d.state]));
    return Array.from({ length: 28 }, (_, i) => { const date = addDays(start, i); return { date, i, state: known.get(date) ?? ('faint' as const) }; });
  });
  const CLS = { done: 'fill-done', missed: 'fill-ink-3', rest: 'fill-none stroke-ink-3', faint: 'fill-track' };
  const KEY = [['done', t.progress.dotDone], ['missed', t.progress.dotMissed], ['rest', t.progress.dotRest]] as const;
</script>

<div data-testid="train-dots">
  <svg width={LEFT + 7 * P} height={HEAD + 4 * P} viewBox="0 0 {LEFT + 7 * P} {HEAD + 4 * P}" role="img" aria-label={label} class="mx-auto block h-auto max-w-full">
    {#each [6, 0, 1, 2, 3, 4, 5] as d, c (d)}<text x={LEFT + c * P + P / 2} y={HEAD - 7} text-anchor="middle" class="fill-ink-3 text-caption">{t.week.letters[d]}</text>{/each}
    {#each [0, 1, 2, 3] as r (r)}
      {@const d = addDays(start, 7 * r)}
      <text x={LEFT - 8} y={HEAD + r * P + P / 2 + 4} text-anchor="end" class="fill-ink-2 text-caption num">{Number(d.slice(8))} {monthShort(d)}</text>
    {/each}
    {#each cells as c (c.date)}
      <rect x={LEFT + (c.i % 7) * P + (P - S) / 2} y={HEAD + Math.floor(c.i / 7) * P + (P - S) / 2} width={S} height={S} rx="8" stroke-width={c.state === 'rest' ? 1.5 : 0} class={CLS[c.state]} data-testid="dot-{c.state}" />
    {/each}
  </svg>
  <div class="text-caption text-ink-2 mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1" aria-hidden="true">
    {#each KEY as [state, name] (state)}<span class="inline-flex items-center gap-1.5"><svg width="10" height="10"><rect x="0.75" y="0.75" width="8.5" height="8.5" rx="2.5" stroke-width={state === 'rest' ? 1.5 : 0} class={CLS[state]} /></svg>{name}</span>{/each}
  </div>
</div>
