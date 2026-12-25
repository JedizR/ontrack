<!-- The weight chart: daily weights as faint dots, the trend as a smooth ink line that ends in the dot of today, two or
     three labelled lines for a scale, the goal as a dashed one. A finger along it moves the dot, and `onscrub` says where
     it is. One weigh-in is the dot the line will start from; with none it says so in its middle. -->
<script lang="ts" module>
  /** A monotone cubic through points of rising x (Fritsch and Butland): smooth, and never past a point. */
  export function smoothPath(p: [number, number][]) {
    const d = p.slice(1).map((b, i) => (b[1] - p[i][1]) / (b[0] - p[i][0]));
    const m = p.map((_, i) => (i === 0 ? d[0] : i === p.length - 1 ? d[i - 1] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i])));
    return p.slice(1).reduce((s, [x, y], i) => {
      const [x0, y0] = p[i], h = (x - x0) / 3;
      return `${s}C${x0 + h},${y0 + m[i] * h} ${x - h},${y - m[i + 1] * h} ${x},${y}`;
    }, p.length ? `M${p[0][0]},${p[0][1]}` : '');
  }
  /** Two or three round numbers between two values: the lines of a scale. */
  export function ticks(lo: number, hi: number): number[] {
    for (let ten = 0.1; ; ten *= 10) for (const by of [1, 2, 5]) {
      const step = ten * by, first = Math.ceil(lo / step - 1e-9), n = Math.floor(hi / step + 1e-9) - first + 1;
      if (n <= 3) return Array.from({ length: Math.max(0, n) }, (_, i) => Math.round((first + i) * step * 10) / 10);
    }
  }
</script>
<script lang="ts">
  import { num } from '$core/format';
  import { scrub } from './scrub';
  import * as t from '$words';

  let { points, span, goal, from, to, label, onscrub }: {
    /** weigh-ins in the user's unit, `day` counted from the first day in view */
    points: { day: number; value: number; trend: number }[];
    span: number;
    goal?: { value: number; text: string };
    from: string;
    to: string;
    label: string;
    onscrub?: (i: number | null) => void;
  } = $props();

  // the scale's numbers stand in a column of their own on the right, and the line ends before them
  const H = 164, TOP = 18, FOOT = 10, LEFT = 6, SCALE = 40;
  let w = $state(320);
  let at = $state<number | null>(null);
  const drawn = $derived(points.length > 0);
  // the goal joins the scale only when it is near, so a far one never flattens the line; a held weight is not blown up into hills
  const domain = $derived.by(() => {
    const ys = points.flatMap((p) => [p.value, p.trend]);
    let lo = Math.min(...ys), hi = Math.max(...ys);
    const near = Math.max(hi - lo, 2), g = goal && goal.value >= lo - near && goal.value <= hi + near ? goal.value : undefined;
    [lo, hi] = [Math.min(lo, g ?? lo), Math.max(hi, g ?? hi)];
    const pad = Math.max(0, 1.2 - (hi - lo)) / 2;
    return { lo: lo - pad, hi: hi + pad, goal: g };
  });
  const x = (day: number) => LEFT + (day / Math.max(1, span)) * (w - LEFT - SCALE);
  const y = (v: number) => TOP + (1 - (v - domain.lo) / (domain.hi - domain.lo)) * (H - TOP - FOOT);
  const lines = $derived(ticks(domain.lo, domain.hi).filter((v) => domain.goal == null || Math.abs(y(v) - y(domain.goal)) > 14));
  const here = $derived(points[at ?? points.length - 1]);
  const nearest = (px: number) => (drawn ? points.reduce((best, p, i) => (Math.abs(x(p.day) - px) < Math.abs(x(points[best].day) - px) ? i : best), 0) : null);
</script>

<!-- a hidden tab measures 0 wide: keep the last width -->
<div bind:clientWidth={null, (v) => { if (v) w = v; }} data-testid="weight-chart">
  <svg width={w} height={H} role="img" aria-label={label} class="block touch-pan-y select-none" data-no-swipe data-no-drag {@attach scrub(nearest, (i) => { at = i; onscrub?.(i); })}>
    {#if drawn}
      {#each lines as v (v)}
        <line x1="0" x2={w} y1={y(v)} y2={y(v)} class="stroke-line" />
        <text x={w} y={y(v) - 5} text-anchor="end" class="fill-ink-3 text-caption num" data-testid="chart-scale">{num(v, 1)}</text>
      {/each}
      {#if goal && domain.goal != null}
        <line x1="0" x2={w} y1={y(domain.goal)} y2={y(domain.goal)} class="stroke-ink-3" stroke-dasharray="4 4" data-testid="chart-goal" />
        <text x={w} y={y(domain.goal) - 5} text-anchor="end" class="fill-ink-2 text-caption num">{goal.text}</text>
      {/if}
      {#each points as p, i (p.day)}<circle cx={x(p.day)} cy={y(p.value)} r={points.length > 90 ? 1.5 : 2.5} class="fill-ink-3 {at === i ? '' : 'opacity-40'}" data-testid="chart-dot" />{/each}
      <path d={smoothPath(points.map((p) => [x(p.day), y(p.trend)]))} fill="none" class="stroke-ink draw-in" pathLength="1" stroke-width="2.5" stroke-linecap="round" />
      {#if at != null}<line x1={x(here.day)} x2={x(here.day)} y1="0" y2={H} class="stroke-line-strong" />{/if}
      <g transform="translate({x(here.day)} {y(here.trend)})"><circle r="6" class="fill-ink end" data-testid="chart-now" /></g>
    {:else}
      <line x1="0" x2={w} y1={H - 0.5} y2={H - 0.5} class="stroke-line" />
      <text x={w / 2} y={H / 2} text-anchor="middle" class="fill-ink-3 text-callout" data-testid="chart-empty">{t.progress.noData}</text>
    {/if}
  </svg>
  <div class="text-caption text-ink-3 mt-1 flex justify-between" style="padding-right: {drawn ? SCALE : 0}px"><span>{from}</span>{#if to !== from}<span>{to}</span>{/if}</div>
</div>

<style>
  /* the dot lands once the line has reached it */
  .end { animation: end var(--d-settle) var(--ease-out) backwards calc(var(--d-count) * 0.6); }
  @keyframes end { from { scale: 0; } }
</style>
