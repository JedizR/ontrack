<!-- The days, newest at the right, sliding a week at a time. Each day is a dot: it fills once something is logged, and
     carries a green mark when the day ended in its zone. Picking one opens it. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import * as t from '$words';
  import { weekdayOf } from '$core/dates';
  import { reducedMotion } from './haptics';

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
  <div bind:this={scroller} {@attach toEnd} class="no-scrollbar -mx-2 flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain" data-testid="week-slide">
    {#each days as d (d.date)}
      {@const on = d.date === selected}
      <button type="button" class="press grid w-[calc(100%/7)] flex-none snap-start justify-items-center gap-1 py-1" aria-label={nameOf(d)} aria-pressed={onselect ? on : undefined} aria-current={d.date === today ? 'date' : undefined} disabled={!onselect} onclick={() => onselect?.(d.date)} data-testid={d.date === today ? 'week-today' : undefined}>
        <span class="text-caption {on ? 'text-ink font-medium' : 'text-ink-3'}">{t.week.letters[weekdayOf(d.date)]}</span>
        <span class="text-callout num relative grid size-9 place-items-center rounded-full font-medium transition-colors duration-[var(--d-settle)] {on ? 'bg-ink text-canvas' : d.logged ? 'bg-surface-2 text-ink' : 'text-ink-3'} {d.date === today && !on ? 'ring-line-strong ring-[1.5px] ring-inset' : ''}">
          {local(d.date).getDate()}
          {#if d.onTrack}<i class="bg-done ring-canvas absolute -top-0.5 -right-0.5 size-2.5 rounded-full ring-2"></i>{/if}
        </span>
      </button>
    {/each}
  </div>
</nav>
