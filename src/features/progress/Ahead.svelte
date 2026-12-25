<!-- A new target taken, drawn on: the weight of the last weeks, then on to where the plan should take it. The dot draws one
     line in one move once the number above has landed, and the weight in the words goes along with it. The look is TrendChart's. -->
<script lang="ts">
  import { cubicInOut } from 'svelte/easing';
  import { Tween } from 'svelte/motion';
  import { smoothPath, ticks } from '$ui/TrendChart.svelte';
  import { dur } from '$ui/haptics';
  import { num } from '$core/format';
  import * as t from '$words';

  let { points, today, span, end, goal, from, to, unit }: {
    /** weigh-ins in the user's unit, `day` counted from the first day drawn */
    points: { day: number; value: number; trend: number }[];
    today: number;
    /** the last day drawn, and the weight there */
    span: number;
    end: number;
    goal?: { value: number; text: string };
    from: string;
    to: string;
    unit: string;
  } = $props();

  const TOP = 18, FOOT = 10, LEFT = 6, SCALE = 40;
  let w = $state(300), h = $state(144);
  const domain = $derived.by(() => {
    const ys = [end, ...points.flatMap((p) => [p.value, p.trend])];
    let lo = Math.min(...ys), hi = Math.max(...ys);
    const near = Math.max(hi - lo, 2), g = goal && goal.value >= lo - near && goal.value <= hi + near ? goal.value : undefined;
    [lo, hi] = [Math.min(lo, g ?? lo), Math.max(hi, g ?? hi)];
    const pad = Math.max(0, 1.2 - (hi - lo)) / 2;
    return { lo: lo - pad, hi: hi + pad, goal: g };
  });
  const x = (day: number) => LEFT + (day / span) * (w - LEFT - SCALE);
  const y = (v: number) => TOP + (1 - (v - domain.lo) / (domain.hi - domain.lo)) * (h - TOP - FOOT);
  const lines = $derived(ticks(domain.lo, domain.hi).filter((v) => domain.goal == null || Math.abs(y(v) - y(domain.goal)) > 14));

  const now = $derived(points[points.length - 1]);
  const d = $derived(smoothPath([...points.map((p) => [x(p.day), y(p.trend)] as [number, number]), [x(span), y(end)]]));
  // measured off the page, so it never waits for the one drawn
  const line = $derived.by(() => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); return { p, length: p.getTotalLength() }; });
  const drawn = new Tween(0, { delay: dur('--d-count'), duration: dur('--d-step'), easing: cubicInOut });
  $effect(() => { drawn.target = 1; });
  const head = $derived(line.p.getPointAtLength(line.length * drawn.current));
  const gone = $derived(Math.min(1, Math.max(0, (head.x - x(now.day)) / (x(span) - x(now.day)))));
  const say = (v: number) => t.checkin.ahead(`${num(v, 1)} ${unit}`, to);
</script>

<p class="text-subhead num" data-testid="ahead">{say(now.trend + (end - now.trend) * gone)}</p>
<div class="short:h-24 mt-1 h-36" bind:clientWidth={w} bind:clientHeight={h}>
  <svg width={w} height={h} role="img" aria-label={say(end)} class="block" data-testid="ahead-chart">
    <defs><clipPath id="ahead-was"><rect width={Math.min(head.x, x(now.day))} height={h} /></clipPath><clipPath id="ahead-will"><rect x={x(now.day)} width={Math.max(0, head.x - x(now.day))} height={h} /></clipPath></defs>
    {#each lines as v (v)}
      <line x1="0" x2={w} y1={y(v)} y2={y(v)} class="stroke-line" />
      <text x={w} y={y(v) - 5} text-anchor="end" class="fill-ink-3 text-caption num">{num(v, 1)}</text>
    {/each}
    {#if goal && domain.goal != null}
      <line x1="0" x2={w} y1={y(domain.goal)} y2={y(domain.goal)} class="stroke-ink-3" stroke-dasharray="4 4" data-testid="ahead-goal" />
      <text x={w} y={y(domain.goal) - 5} text-anchor="end" class="fill-ink-2 text-caption num">{goal.text}</text>
    {/if}
    <line x1={x(today)} x2={x(today)} y1={TOP / 2} y2={h} class="stroke-line-strong" />
    {#each points as p (p.day)}{#if x(p.day) <= head.x}<circle cx={x(p.day)} cy={y(p.value)} r="2.5" class="fill-ink-3 opacity-40" />{/if}{/each}
    <path {d} fill="none" class="stroke-ink" stroke-width="2.5" stroke-linecap="round" clip-path="url(#ahead-was)" />
    <path {d} fill="none" class="stroke-ink" stroke-width="3" stroke-linecap="round" stroke-dasharray="0 7" clip-path="url(#ahead-will)" />
    <circle cx={head.x} cy={head.y} r="6" class="fill-ink" data-testid="ahead-dot" />
  </svg>
</div>
<div class="text-caption text-ink-3 relative mt-1 flex justify-between" style:padding-right="{SCALE}px" aria-hidden="true"><span>{from}</span><span class="absolute -translate-x-1/2" style:left="{x(today)}px">{t.goalStep.today}</span><span>{to}</span></div>
