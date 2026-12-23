<!-- The weight chart: daily weights as faint dots, the trend as a smooth ink line, the goal as a hairline. Touch or drag
     to read a day. Always drawn: with fewer than two weigh-ins it says so in its middle. -->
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
</script>
<script lang="ts">
  import Facts from './Facts.svelte';
  import * as t from '$words';

  type Point = { day: number; value: number; trend: number; facts: string[] };
  let { points, span, goal, from, to, label }: {
    /** weigh-ins in the user's unit, `day` counted from the first day in view */
    points: Point[];
    span: number;
    goal?: { value: number; text: string };
    from: string;
    to: string;
    label: string;
  } = $props();

  const H = 140, PAD = 8;
  let w = $state(320);
  let at = $state<number | null>(null);
  const drawn = $derived(points.length > 1);
  // the goal joins the scale only when it is near, so a far one never flattens the line
  const domain = $derived.by(() => {
    const ys = points.flatMap((p) => [p.value, p.trend]);
    const lo = Math.min(...ys), hi = Math.max(...ys), near = Math.max(hi - lo, 2);
    const g = goal && goal.value >= lo - near && goal.value <= hi + near ? goal.value : undefined;
    return { lo: Math.min(lo, g ?? lo), hi: Math.max(hi, g ?? hi), goal: g };
  });
  const x = (day: number) => PAD + (day / Math.max(1, span)) * (w - 2 * PAD);
  const y = (v: number) => PAD + 12 + (1 - (v - domain.lo) / (domain.hi - domain.lo || 1)) * (H - 2 * PAD - 12);
  const sel = $derived(at == null ? undefined : points[at]);

  function scrub(e: PointerEvent) {
    const px = e.clientX - (e.currentTarget as Element).getBoundingClientRect().left;
    if (drawn) at = points.reduce((best, p, i) => (Math.abs(x(p.day) - px) < Math.abs(x(points[best].day) - px) ? i : best), 0);
  }
</script>

<!-- a hidden tab measures 0 wide: keep the last width -->
<div bind:clientWidth={null, (v) => { if (v) w = v; }} data-testid="weight-chart">
  <p class="text-caption text-ink-2 num h-5 truncate" aria-live="polite" data-testid="chart-read">{#if sel}<Facts facts={sel.facts} />{:else if goal}{goal.text}{/if}</p>
  <svg width={w} height={H} role="img" aria-label={label} class="block touch-pan-y select-none" data-no-swipe onpointerdown={scrub} onpointermove={scrub}>
    <line x1="0" x2={w} y1={H - 0.5} y2={H - 0.5} class="stroke-line" />
    {#if drawn}
      {#if domain.goal != null}<line x1="0" x2={w} y1={y(domain.goal)} y2={y(domain.goal)} class="stroke-ink-3" stroke-dasharray="4 4" data-testid="chart-goal" />{/if}
      {#each points as p (p.day)}<circle cx={x(p.day)} cy={y(p.value)} r="3" class="fill-ink-3 opacity-50" data-testid="chart-dot" />{/each}
      <path d={smoothPath(points.map((p) => [x(p.day), y(p.trend)]))} fill="none" class="stroke-ink draw-in" pathLength="1" stroke-width="2.5" stroke-linecap="round" />
      {#if sel}<line x1={x(sel.day)} x2={x(sel.day)} y1="0" y2={H} class="stroke-line" /><circle cx={x(sel.day)} cy={y(sel.trend)} r="5" class="fill-ink" />{/if}
    {:else}
      <text x={w / 2} y={H / 2} text-anchor="middle" class="fill-ink-3 text-callout" data-testid="chart-empty">{t.progress.noData}</text>
    {/if}
  </svg>
  <div class="text-caption text-ink-3 mt-1 flex justify-between"><span>{from}</span><span>{to}</span></div>
</div>
