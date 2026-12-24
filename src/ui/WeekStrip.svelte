<!-- The days, a week at a time, Sunday first as everywhere, the days to come waiting in grey. The dot stands behind the one on screen and runs to the next
     one picked; another week brings the same weekday of it. Under a day: a mark once something is logged, green when it counts, violet when it went
     over instead. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import * as t from '$words';
  import { weekdayOf } from '$core/dates';
  import { dot } from './dot';
  import { haptic, reducedMotion } from './haptics';

  let { days, today, selected = today, onselect }: {
    /** whole weeks of local days, Sunday first, oldest first; the last holds today */
    days: { date: string; logged: boolean; onTrack: boolean; over: boolean }[];
    today: string;
    selected?: string;
    onselect?: (date: string) => void;
  } = $props();

  const fmt = new Intl.DateTimeFormat('en-US', { weekday: 'long', day: 'numeric', month: 'long' });
  // a local calendar day is read at local noon, never as UTC
  const local = (d: string) => { const [y, m, day] = d.split('-').map(Number); return new Date(y, m - 1, day, 12); };
  const nameOf = (d: (typeof days)[number]) => (d.onTrack ? t.week.onTrackDay(fmt.format(local(d.date))) : d.over ? t.week.overDay(fmt.format(local(d.date))) : fmt.format(local(d.date)));

  let scroller = $state<HTMLElement>(), width = $state(0);
  let seen = 0, byHand = false; // a finger or a wheel moved it, not the page
  const toEnd = (el: HTMLElement) => { el.scrollLeft = el.scrollWidth; };
  const moved = (el: HTMLElement) => { for (const e of ['touchstart', 'wheel']) el.addEventListener(e, () => (byHand = true), { passive: true }); };
  // a day picked elsewhere (Progress, Back to today) is brought into view
  $effect(() => {
    const i = days.findIndex((d) => d.date === selected), wide = width; // and again when it is back on screen, where it had no width
    untrack(() => {
      if (!scroller || i < 0 || !wide) return;
      const back = wide !== seen;
      seen = wide;
      const slot = scroller.scrollWidth / days.length, left = i * slot;
      if (left < scroller.scrollLeft - 1 || left + slot > scroller.scrollLeft + scroller.clientWidth + 1) {
        byHand = false;
        scroller.scrollTo({ left: Math.floor(i / 7) * 7 * slot, behavior: back || reducedMotion() ? 'auto' : 'smooth' });
      }
    });
  });
  // swiped to another week, the page goes along: its same weekday, or today when that is still to come
  let rest: ReturnType<typeof setTimeout> | undefined;
  function stopped() {
    clearTimeout(rest);
    rest = setTimeout(() => {
      if (!scroller || !onselect || !byHand) return;
      const week = Math.round(scroller.scrollLeft / (scroller.scrollWidth / days.length) / 7), i = days.findIndex((d) => d.date === selected);
      if (i < 0 || Math.floor(i / 7) === week) return;
      const d = days[week * 7 + (i % 7)]?.date;
      if (d) { haptic('tick'); onselect(d > today ? today : d); }
    }, 140);
  }
</script>

<nav aria-label={t.week.label} data-testid="week">
  <div bind:this={scroller} {@attach toEnd} {@attach moved} {@attach dot('behind')} class="no-scrollbar -mx-2 flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain" data-testid="week-slide" onscroll={stopped} bind:clientWidth={width}>
    {#each days as d, i (d.date)}
      {@const on = d.date === selected}
      {@const ahead = d.date > today}
      <button type="button" class="relative grid w-[calc(100%/7)] flex-none {i % 7 ? '' : 'snap-start'} justify-items-center gap-0.5 pt-1 active:opacity-60" aria-label={nameOf(d)} aria-pressed={onselect ? on : undefined} aria-current={d.date === today ? 'date' : undefined} disabled={!onselect || ahead} onclick={() => { if (!on) haptic('tick'); onselect?.(d.date); }} data-testid={d.date === today ? 'week-today' : undefined}>
        <span class="text-caption transition-colors duration-[var(--d-settle)] {on ? 'text-ink font-medium' : 'text-ink-3'}">{t.week.letters[weekdayOf(d.date)]}</span>
        <span class="text-body num grid size-10 place-items-center font-medium transition-colors duration-[var(--d-settle)] {on ? 'text-canvas' : ahead ? 'text-ink-3 font-normal opacity-60' : d.logged || d.date === today ? 'text-ink' : 'text-ink-3'}" data-dot>{local(d.date).getDate()}</span>
        <i class="mark size-1.5 rounded-full {d.onTrack ? 'bg-done' : d.over ? 'bg-over' : 'bg-edge'}" class:on={d.logged}></i>
      </button>
    {/each}
  </div>
</nav>

<style>
  .mark { scale: 0; transition: scale var(--d-pop) var(--spring-pop), background-color var(--d-settle); }
  .on { scale: 1; }
</style>
