<!-- The day's meter is the mark itself: Ontrack's track, drawn large, with its dot moving round as the day is eaten.
     Ink on the way, green once the day is in its zone. Nothing turns red past it. -->
<script lang="ts">
  import { Spring } from 'svelte/motion';
  import type { Snippet } from 'svelte';
  import { untrack } from 'svelte';
  import { haptic, reducedMotion } from './haptics';

  let { value, target, zone, label, scope, children }: {
    value: number;
    target: number;
    zone: [number, number];
    /** the same in words, "1,240 of 1,900 kcal" */
    label: string;
    /** whose value it is: another day is going there, not getting there, so nothing celebrates */
    scope?: unknown;
    children: Snippet;
  } = $props();

  let w = $state(350), h = $state(190);
  const S = 14;                                   // the line's width
  const r = $derived((h - S) / 2);
  const flat = $derived(Math.max(0, w - h));      // the straight part
  const len = $derived(2 * flat + 2 * Math.PI * r);
  const reached = $derived(value >= zone[0] && value <= zone[1]);
  const at = $derived(target > 0 ? Math.min(1, value / target) : 0);
  const go = new Spring(untrack(() => at), { stiffness: 0.045, damping: 0.42, precision: 0.0005 });
  $effect(() => { void go.set(at, { instant: reducedMotion() }); });
  const p = $derived(Math.max(0, Math.min(1, go.current)));
  // clockwise from the top middle, as a clock and the mark read
  const path = $derived(`M ${w / 2} ${S / 2} H ${w / 2 + flat / 2} A ${r} ${r} 0 0 1 ${w / 2 + flat / 2} ${h - S / 2} H ${w / 2 - flat / 2} A ${r} ${r} 0 0 1 ${w / 2 - flat / 2} ${S / 2} Z`);
  const dot = $derived.by(() => {
    const d = p * len, a = flat / 2, c = Math.PI * r;
    if (d <= a) return [w / 2 + d, S / 2];
    if (d <= a + c) { const th = (d - a) / r; return [w / 2 + a + r * Math.sin(th), h / 2 - r * Math.cos(th)]; }
    if (d <= a + c + flat) return [w / 2 + a - (d - a - c), h - S / 2];
    if (d <= a + 2 * c + flat) { const th = (d - a - c - flat) / r; return [w / 2 - a - r * Math.sin(th), h / 2 + r * Math.cos(th)]; }
    return [w / 2 - a + (d - a - 2 * c - flat), S / 2];
  });

  let was: boolean | undefined, seen: unknown;
  let ring = $state(0);
  $effect(() => {
    if (scope !== seen) [seen, was] = [scope, undefined];
    if (reached && was === false) { haptic('done'); ring++; }
    was = reached;
  });
</script>

<div class="relative h-47.5 short:h-38" bind:clientWidth={w} bind:clientHeight={h} role="progressbar" aria-valuemin={0} aria-valuemax={Math.round(target)} aria-valuenow={Math.round(Math.min(value, target))} aria-label={label} aria-valuetext={label} data-reached={reached} data-testid="meter">
  <svg class="absolute inset-0 size-full overflow-visible" viewBox="0 0 {w} {h}" fill="none" aria-hidden="true">
    <path d={path} pathLength="1" stroke="var(--track)" stroke-width={S} />
    {#if p > 0.001}<path d={path} pathLength="1" stroke-dasharray="{p} 2" stroke={reached ? 'var(--done)' : 'var(--ink)'} stroke-width={S} stroke-linecap="round" class="transition-[stroke] duration-[var(--d-move)]" />{/if}
    <g transform="translate({dot[0]} {dot[1]})">
      <circle r={S / 2 + 6} fill="var(--canvas)" />
      <circle r={S / 2 + 1.5} class="transition-[fill] duration-[var(--d-move)]" fill={reached ? 'var(--done)' : 'var(--ink)'} />
      {#key ring}{#if ring}<circle r={S / 2} class="pulse" stroke="var(--done)" stroke-width="3" />{/if}{/key}
    </g>
  </svg>
  <div class="absolute inset-0 grid place-content-center justify-items-center px-12 text-center">{@render children()}</div>
</div>

<style>
  .pulse { animation: pulse 900ms var(--ease-out) forwards; }
  @keyframes pulse { from { scale: 1; opacity: 1; } to { scale: 4.5; opacity: 0; } }
</style>
