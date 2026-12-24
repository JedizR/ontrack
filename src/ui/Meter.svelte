<!-- The day's meter is the mark itself: Ontrack's track, drawn large, with its dot moving round as the day is eaten.
     Ink on the way, green the moment the dot gets into its zone, and it stays green. Past the target the dot goes round
     again in violet: that second lap is what is over, as long as it is much. Nothing turns red. It runs for as long and on
     the same curve as Count, so the number inside and the dot are the same clock. -->
<script module lang="ts">
  let left: DOMRect | null = null;
  /** the plan is saved: the next meter to come, Today's, is this same ring, and starts from where it stood */
  export const carry = (ring?: Element | null) => { left = ring?.getBoundingClientRect() ?? null; };
</script>
<script lang="ts">
  import { Tween } from 'svelte/motion';
  import { cubicInOut, quintOut } from 'svelte/easing';
  import type { Snippet } from 'svelte';
  import { onMount, untrack } from 'svelte';
  import { NEAR } from '$core/day';
  import { dur, haptic, reducedMotion } from './haptics';

  let { value, target, zone, label, scope, exact = false, children }: {
    value: number;
    target: number;
    zone: [number, number];
    /** the same in words, "1,240 of 1,900 kcal" */
    label: string;
    /** whose value it is: another day is going there, not getting there, so nothing celebrates */
    scope?: unknown;
    /** the value comes frame by frame from a clock of its own: the dot is there, not on its way */
    exact?: boolean;
    children: Snippet;
  } = $props();

  let w = $state(350), h = $state(190);
  const S = 14;                                   // the line's width
  const r = $derived((h - S) / 2);
  const flat = $derived(Math.max(0, w - h));      // the straight part
  const len = $derived(2 * flat + 2 * Math.PI * r);
  const reached = $derived(value >= zone[0] && value <= zone[1]);
  const at = $derived(target > 0 ? Math.min(value - target < NEAR ? 1 : 1.98, value / target) : 0);
  const from = untrack(() => !exact && !reducedMotion()) ? left : null;
  const go = new Tween(untrack(() => (from ? 1 : at)), { duration: () => dur('--d-count'), easing: quintOut });
  let green = $state(!!from);   // the plan's ring is, and turns to ink as it goes
  $effect(() => { void go.set(at, exact ? { duration: 0 } : untrack(() => green) ? { easing: cubicInOut } : {}); });
  const p = $derived(go.current);
  const over = $derived(Math.max(0, p - 1));
  const inside = $derived(green || value >= zone[0] && p >= Math.min(1, zone[0] / target) - 1e-6);
  // clockwise from the top middle, as a clock and the mark read
  const path = $derived(`M ${w / 2} ${S / 2} H ${w / 2 + flat / 2} A ${r} ${r} 0 0 1 ${w / 2 + flat / 2} ${h - S / 2} H ${w / 2 - flat / 2} A ${r} ${r} 0 0 1 ${w / 2 - flat / 2} ${S / 2} Z`);
  const dot = $derived.by(() => {
    const d = (over || p) * len, a = flat / 2, c = Math.PI * r;
    if (d <= a) return [w / 2 + d, S / 2];
    if (d <= a + c) { const th = (d - a) / r; return [w / 2 + a + r * Math.sin(th), h / 2 - r * Math.cos(th)]; }
    if (d <= a + c + flat) return [w / 2 + a - (d - a - c), h - S / 2];
    if (d <= a + 2 * c + flat) { const th = (d - a - c - flat) / r; return [w / 2 - a - r * Math.sin(th), h / 2 + r * Math.cos(th)]; }
    return [w / 2 - a + (d - a - 2 * c - flat), S / 2];
  });

  let host: HTMLElement, face: HTMLElement;
  onMount(() => {
    if (exact) return;
    left = null;
    if (!from) return;
    for (const a of host.closest('.rise')?.getAnimations() ?? []) a.finish();   // it is here already, so it does not come in with the rest
    const now = host.getBoundingClientRect();
    host.animate([{ transform: `translate(${from.x - now.x}px, ${from.y - now.y}px)` }, { transform: 'none' }], { duration: dur('--d-count'), easing: 'cubic-bezier(0.645, 0.045, 0.355, 1)' });
    requestAnimationFrame(() => (green = false));
    face.animate([{ opacity: 0 }, { opacity: 1 }], { duration: dur('--d-move'), easing: 'ease-out' });
  });

  let was: boolean | undefined, seen: unknown, due = false;
  let ring = $state(0);
  $effect(() => {
    if (scope !== seen) [seen, was, due] = [scope, undefined, false];
    due = reached && (due || was === false);
    was = reached;
    if (due && inside && !green) { due = false; haptic('done'); ring++; }
  });
</script>

<div bind:this={host} class="relative h-47.5 short:h-38" bind:clientWidth={w} bind:clientHeight={h} role="progressbar" aria-valuemin={0} aria-valuemax={Math.round(target)} aria-valuenow={Math.round(Math.min(value, target))} aria-label={label} aria-valuetext={label} data-reached={reached} data-testid="meter">
  <svg class="absolute inset-0 size-full overflow-visible" viewBox="0 0 {w} {h}" fill="none" aria-hidden="true">
    <path d={path} pathLength="1" stroke="var(--track)" stroke-width={S} />
    {#if p > 0.001}<path d={path} pathLength="1" stroke-dasharray="{Math.min(1, p)} 2" stroke={inside ? 'var(--done)' : 'var(--ink)'} stroke-width={S} stroke-linecap="round" class="transition-[stroke] duration-[var(--d-move)]" />{/if}
    {#if over > 0.004}
      <path d={path} pathLength="1" stroke-dasharray="{over} 2" stroke="var(--canvas)" stroke-width={S + 7} stroke-linecap="round" />
      <path d={path} pathLength="1" stroke-dasharray="{over} 2" stroke="var(--over)" stroke-width={S} stroke-linecap="round" data-testid="meter-over" />
    {/if}
    <g transform="translate({dot[0]} {dot[1]})">
      <circle r={S / 2 + 6} fill="var(--canvas)" />
      <circle r={S / 2 + 1.5} class="transition-[fill] duration-[var(--d-settle)]" fill={over > 0.004 ? 'var(--over)' : inside ? 'var(--done)' : 'var(--ink)'} />
      {#key ring}{#if ring}<circle r={S / 2} class="pulse" stroke="var(--done)" stroke-width="3" />{/if}{/key}
    </g>
  </svg>
  <div bind:this={face} class="absolute inset-0 grid [container-type:size] place-content-center justify-items-center px-12 text-center">{@render children()}</div>
</div>

<style>
  .pulse { animation: pulse 900ms var(--ease-out) forwards; }
  @keyframes pulse { from { scale: 1; opacity: 1; } to { scale: 4.5; opacity: 0; } }
</style>
