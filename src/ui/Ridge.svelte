<!-- Training over time, as a range of hills. Each week is one line, Sunday to Saturday; a session raises a hill on its day,
     as high as its minutes. Done is a green hill under the ink line; what this week still plans is an outline, and what an
     older one did not do is not drawn. Older weeks stand behind and get lighter. The dot is on today, and rides the line under a finger drawn across. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import { backOut, cubicOut } from 'svelte/easing';
  import { Tween } from 'svelte/motion';
  import * as t from '$words';
  import { dur, haptic } from './haptics';
  import { grip } from './grip';
  import { dayAt, EDGE, heightAt, REACH, ridge, xOf } from './ridge';

  let { weeks, today, label, at = $bindable(null), high = 56, gap = 22, left = 0, surface = false, pages = false }: {
    /** oldest first, seven days each from Sunday, in minutes; `name` is said at the left of its line */
    weeks: { name?: string; days: { done: number; plan: number }[] }[];
    /** which day of the last week is today, 0 to 6 */
    today: number;
    label: string;
    /** the day under the finger */
    at?: { week: number; day: number } | null;
    /** the highest hill, and how far one week stands from the next */
    high?: number; gap?: number;
    /** room for the names */
    left?: number;
    /** on a floating card, not the page */
    surface?: boolean;
    /** a finger drawn across turns to the next tab here; resting on the line for a moment first, it reads */
    pages?: boolean;
  } = $props();

  const SUNDAY_FIRST = [6, 0, 1, 2, 3, 4, 5], TOP = 8;
  let box = $state<HTMLElement>(), wide = $state(320);
  const w = $derived(wide - left), last = $derived(weeks.length - 1), base = $derived(TOP + high);
  // an hour is never the whole height, and one very long day never flattens the rest
  const top = $derived(Math.min(150, Math.max(75, ...weeks.flatMap((k) => k.days.map((d) => d.done + d.plan)))));
  const tall = (minutes: number) => Math.min(1, minutes / top) * high;
  const rows = $derived(weeks.map((k) => k.days.map((d) => tall(d.done))));
  const plan = $derived(weeks[last].days.map((d) => (d.plan ? tall(d.done + d.plan) : 0)));
  // this week's hills rise when a session is ticked
  const front = new Tween(untrack(() => rows[last]), { easing: backOut });
  $effect(() => { void front.set(rows[last], { duration: untrack(() => dur('--d-pop')) }); });
  const doneOf = (r: number) => (r === last ? front.current : (rows[r] ?? rows[last]));

  // ----- the dot, and the finger that moves it -----
  const x = new Tween(untrack(() => today + 0.5), { easing: cubicOut }), row = new Tween(untrack(() => last), { easing: cubicOut });
  $effect(() => { if (!at) { void x.set(today + 0.5, { duration: 0 }); void row.set(last, { duration: 0 }); } });
  const dotY = $derived.by(() => {
    const a = Math.floor(row.current), k = row.current - a, up = (r: number) => base + r * gap - heightAt(doneOf(r), x.current);
    return up(a) * (1 - k) + (k ? up(a + 1) * k : 0);
  });
  const HOLD = 220;
  let from: { x: number; y: number } | null = null, home: ReturnType<typeof setTimeout> | undefined, wait: ReturnType<typeof setTimeout> | undefined;
  let reads = false; // the finger is the line's now
  function read(e: PointerEvent, glide = 0) {
    const r = box!.getBoundingClientRect(), px = Math.min(7, Math.max(0, dayAt(7, w)(e.clientX - r.left - left)));
    const day = Math.min(6, Math.floor(px)), week = Math.min(last, Math.max(0, Math.ceil((e.clientY - r.top - base) / gap)));
    if (at?.day !== day || at.week !== week) { haptic('tick'); at = { week, day }; void row.set(week, { duration: dur('--d-fade') }); }
    void x.set(glide ? day + 0.5 : px, { duration: glide });
  }
  function rest() { clearTimeout(wait); from = null; reads = false; void x.set(today + 0.5, { duration: dur('--d-settle') }); void row.set(last, { duration: dur('--d-settle') }).then(() => { if (!from) at = null; }); }
  const finger = {
    onpointerdown: (e: PointerEvent) => {
      clearTimeout(home); clearTimeout(wait);
      from = { x: e.clientX, y: e.clientY };
      reads = !pages || e.pointerType === 'mouse';
      if (!reads) wait = setTimeout(() => { reads = true; read(e, dur('--d-fade')); }, HOLD);
      box!.setPointerCapture(e.pointerId);
    },
    // a finger on its way down the page, or to the next tab, reads nothing
    onpointermove: (e: PointerEvent) => {
      if (!from) return;
      if (!reads) { if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > 8) rest(); return; }
      if (at || Math.abs(e.clientX - from.x) > 6) read(e);
    },
    onpointerup: (e: PointerEvent) => { clearTimeout(wait); if (!from) return; read(e, dur('--d-settle')); from = null; reads = false; home = setTimeout(rest, 2600); },
    onpointercancel: rest,
  };
  $effect(() => () => { clearTimeout(home); clearTimeout(wait); });

  const X = $derived(xOf(7, w));
  // the line is drawn as far as the week has come: to the dot, or down the far side of today's hill
  const come = $derived(rows[last][today] ? Math.min(7 + EDGE, today + 0.5 + REACH) : today + 0.5);
  const paper = $derived(surface ? 'var(--surface)' : 'var(--canvas)');
  // older weeks give way to the paper
  const faded = (colour: string, r: number) => `color-mix(in srgb, ${colour} ${Math.round(100 - ((last - r) / 12) * 82)}%, ${paper})`;
  const shut = (y: number) => `L${w} ${y}L0 ${y}Z`;
</script>

<div bind:this={box} bind:clientWidth={null, (v) => { if (v) wide = v; }} class="relative touch-pan-y select-none" style:height="{base + last * gap + 26}px" role="img" aria-label={label} data-no-swipe={pages ? undefined : ''} data-no-drag data-testid="ridge" {...finger} {@attach grip(() => pages && reads)}>
  {#each weeks as week, r (r)}
    {@const done = doneOf(r)}{@const now = r === last}
    <svg width={w} height={base + gap} class="week absolute top-0 overflow-visible" style="left: {left}px; translate: 0 {r * gap}px; transform-origin: 0 {base}px; --i: {r}" aria-hidden="true">
      {#if last}<path d={ridge(now ? done.map((h, d) => Math.max(h, plan[d])) : done, w, base) + shut(base + gap)} style:fill={paper} />{/if}
      {#if done.some(Boolean)}<path d={ridge(done, w, base) + shut(base)} style:fill={faded('var(--done)', r)} data-hills />{/if}
      {#if now}
        {#if plan.some(Boolean)}<path d={ridge(plan, w, base)} fill="none" class="stroke-edge" stroke-width="1.5" stroke-dasharray="1.5 4" stroke-linecap="round" />{/if}
        <path d="M{X(come)} {base}H{w}" class="stroke-line-strong" stroke-width="2" stroke-linecap="round" />
      {/if}
      <path d={ridge(done, w, base, undefined, now ? come : undefined)} fill="none" stroke-width={now ? 2 : 1.5} stroke-linejoin="round" stroke-linecap="round" style:stroke={faded('var(--ink)', r)} data-line />
    </svg>
    {#if week.name}<span class="text-caption text-ink-3 absolute left-0 leading-none" style:top="{base + r * gap - 9}px" aria-hidden="true">{week.name}</span>{/if}
  {/each}
  <i class="bg-ink absolute top-0 -mt-1.25 -ml-1.25 size-2.5 rounded-full" style="left: {left}px; translate: {X(x.current)}px {dotY}px; box-shadow: 0 0 0 3px {paper}" data-spot aria-hidden="true"></i>
  <span class="absolute right-0 bottom-0" style:left="{left}px" aria-hidden="true">
    {#each SUNDAY_FIRST as d, i (d)}<span class="text-caption absolute bottom-0 -translate-x-1/2 leading-none transition-colors duration-[var(--d-settle)] {i === (at ? at.day : today) ? 'text-ink font-medium' : 'text-ink-3'}" style:left="{X(i + 0.5)}px">{t.week.letters[d]}</span>{/each}
  </span>
</div>

<style>
  /* the hills stand up once, the ones behind first */
  .week { animation: stand var(--d-count) var(--ease-out) backwards; animation-delay: calc(var(--i) * 45ms); }
  @keyframes stand { from { scale: 1 0; opacity: 0; } }
</style>
