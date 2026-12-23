<!-- The days, newest at the right, sliding a week at a time. The dot stands behind the one on screen and runs to the next
     one picked. Under a day: a mark once something is logged, green when it ended in its zone. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import * as t from '$words';
  import { weekdayOf } from '$core/dates';
  import { dot } from './dot';
  import { haptic, reducedMotion } from './haptics';

  let { days, today, selected = today, onselect }: {
    /** consecutive local days, oldest first, today last */
    days: { date: string; logged: boolean; onTrack: boolean }[];
    today: string;
    selected?: string;
    onselect?: (date: string) => void;
  } = $props();

  const fmt = new Intl.DateTimeFormat('en-US', { weekday: 'long', day: 'numeric', month: 'long' });
  // a local calendar day is read at local noon, never as UTC
  const local = (d: string) => { const [y, m, day] = d.split('-').map(Number); return new Date(y, m - 1, day, 12); };
  const nameOf = (d: (typeof days)[number]) => (d.onTrack ? t.week.onTrackDay(fmt.format(local(d.date))) : fmt.format(local(d.date)));

  let scroller = $state<HTMLElement>();
  const toEnd = (el: HTMLElement) => { el.scrollLeft = el.scrollWidth; };
  // a day picked elsewhere (Progress, Back to today) is brought into view
  $effect(() => {
    const i = days.findIndex((d) => d.date === selected);
    untrack(() => {
      if (!scroller || i < 0) return;
      const slot = scroller.scrollWidth / days.length, left = i * slot;
      if (left < scroller.scrollLeft - 1 || left + slot > scroller.scrollLeft + scroller.clientWidth + 1) scroller.scrollTo({ left: left - 3 * slot, behavior: reducedMotion() ? 'auto' : 'smooth' });
    });
  });
</script>

<nav aria-label={t.week.label} data-testid="week">
  <div bind:this={scroller} {@attach toEnd} {@attach dot('behind')} class="no-scrollbar -mx-2 flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain" data-testid="week-slide">
    {#each days as d (d.date)}
      {@const on = d.date === selected}
      <button type="button" class="relative grid w-[calc(100%/7)] flex-none snap-start justify-items-center gap-0.5 pt-1 active:opacity-60" aria-label={nameOf(d)} aria-pressed={onselect ? on : undefined} aria-current={d.date === today ? 'date' : undefined} disabled={!onselect} onclick={() => { if (!on) haptic(); onselect?.(d.date); }} data-testid={d.date === today ? 'week-today' : undefined}>
        <span class="text-caption transition-colors duration-[var(--d-settle)] {on ? 'text-ink font-medium' : 'text-ink-3'}">{t.week.letters[weekdayOf(d.date)]}</span>
        <span class="text-body num grid size-10 place-items-center font-medium transition-colors duration-[var(--d-settle)] {on ? 'text-canvas' : d.logged || d.date === today ? 'text-ink' : 'text-ink-3'}" data-dot>{local(d.date).getDate()}</span>
        <i class="mark size-1.5 rounded-full {d.onTrack ? 'bg-done' : 'bg-edge'}" class:on={d.logged}></i>
      </button>
    {/each}
  </div>
</nav>

<style>
  .mark { scale: 0; transition: scale var(--d-pop) var(--spring-pop), background-color var(--d-settle); }
  .on { scale: 1; }
</style>
