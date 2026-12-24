<!-- Eating against the target. The target is the line; each day, or each week, hangs its dot over or under it by as much
     as it was over or under: green once reached, ink when under, violet for what is past it. A day not fully logged is a speck on the floor: it says nothing about
     the target. A finger along it picks one, and `onscrub` says which. -->
<script lang="ts" module>
  import { ticks } from './TrendChart.svelte';
  /** How far over and under the scale goes: both sides hold a labelled line, and the farther dot fits. */
  export function reachOf(gaps: number[], least: number) {
    const over = Math.max(least, ...gaps), under = Math.max(least, ...gaps.map((g) => -g));
    const step = ticks(0, Math.max(over, under)).at(-1)!;
    return { step, over: Math.max(over, step), under: Math.max(under, step) };
  }
</script>
<script lang="ts">
  import { num } from '$core/format';
  import { scrub } from './scrub';
  import * as t from '$words';

  type Item = { value: number | null; target: number; reached?: boolean; /** calories past the target: that piece is violet, as on Today's ring */ over?: boolean; /** not fully logged */ part?: boolean };
  let { items, least, target, from, to, label, onscrub }: {
    items: Item[];
    /** the scale shows at least this much either side, so a small gap looks small */
    least: number;
    /** the line's own words */
    target: string;
    from: string;
    to: string;
    label: string;
    onscrub?: (i: number | null) => void;
  } = $props();

  // as tall as the weight chart, so nothing under them moves
  const H = 164, TOP = 18, FOOT = 14, SCALE = 62;
  let w = $state(320);
  let at = $state<number | null>(null);
  const whole = $derived(items.filter((b) => b.value != null && !b.part));
  const drawn = $derived(items.some((b) => b.value));
  const reach = $derived(reachOf(whole.map((b) => b.value! - b.target), least));
  const y = (gap: number) => TOP + ((reach.over - gap) / (reach.over + reach.under)) * (H - TOP - FOOT);
  const slot = $derived((w - SCALE) / Math.max(1, items.length));
  const r = $derived(Math.max(2, Math.min(5, slot * 0.38)));
  // a finger over an empty day reads the nearest one with something on it
  const nearest = (px: number) => items.reduce<number | null>((best, b, i) => (b.value != null && (best == null || Math.abs((i + 0.5) * slot - px) < Math.abs((best + 0.5) * slot - px)) ? i : best), null);
</script>

<div bind:clientWidth={null, (v) => { if (v) w = v; }} data-testid="day-chart">
  <svg width={w} height={H} role="img" aria-label={label} class="block touch-pan-y select-none" data-no-swipe data-no-drag {@attach scrub(nearest, (i) => { at = i; onscrub?.(i); })}>
    {#if drawn}
      {#each [reach.step, -reach.step] as v (v)}
        <line x1="0" x2={w} y1={y(v)} y2={y(v)} class="stroke-line" />
        <text x={w} y={y(v) - 5} text-anchor="end" class="fill-ink-3 text-caption num" data-testid="chart-scale">{num(Math.abs(v))} {v > 0 ? t.after.over : t.after.under}</text>
      {/each}
      <line x1="0" x2={w} y1={y(0)} y2={y(0)} class="stroke-ink-3" data-testid="chart-target" />
      <text x={w} y={y(0) - 5} text-anchor="end" class="fill-ink-2 text-caption num">{target}</text>
      {#each items as b, i (i)}
        {@const x = (i + 0.5) * slot}
        <g class="transition-opacity duration-[var(--d-fade)] {at != null && at !== i ? 'opacity-30' : ''}">
          {#if b.value == null}<!-- nothing logged: nothing there -->
          {:else if b.part}<circle cx={x} cy={H - 4} r="1.5" class="fill-ink-3" data-testid="part" />
          {:else}
            {@const gap = y(b.value - b.target) - y(0)}
            <g transform="translate({x} {y(0)})" style="--i: {Math.min(i, 24)}; --gap: {-gap}px">
              <line x1="0" x2="0" y1="0" y2={gap} stroke-width="1.5" class="stem" stroke={b.over ? 'var(--over)' : 'var(--line-strong)'} />
              <circle cx="0" cy={gap} {r} class="mark" fill={b.over ? 'var(--over)' : b.reached ? 'var(--done)' : 'var(--ink)'} data-testid="mark" />
            </g>
          {/if}
        </g>
      {/each}
    {:else}
      <line x1="0" x2={w} y1={H - 0.5} y2={H - 0.5} class="stroke-line" />
      <text x={w / 2} y={H / 2} text-anchor="middle" class="fill-ink-3 text-callout" data-testid="chart-empty">{t.progress.noData}</text>
    {/if}
  </svg>
  <div class="text-caption text-ink-3 mt-1 flex justify-between" style="padding-right: {drawn ? SCALE : 0}px"><span>{from}</span>{#if to !== from}<span>{to}</span>{/if}</div>
</div>

<style>
  /* every dot starts on the target and goes to its day */
  .mark { animation: mark var(--d-move) var(--ease-out) backwards calc(var(--i) * 18ms); }
  .stem { transform-origin: 0 0; animation: stem var(--d-move) var(--ease-out) backwards calc(var(--i) * 18ms); }
  @keyframes mark { from { translate: 0 var(--gap); } }
  @keyframes stem { from { scale: 1 0; } }
</style>
