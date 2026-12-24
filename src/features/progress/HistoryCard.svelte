<!-- Looking back: a month of plates, Sunday first. Every logged day is there, from the first meal on; a day without one is
     simply empty. The months slide under a finger or by the arrows, and a day opens in Today. -->
<script lang="ts">
  import { tick } from 'svelte';
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import Floating from '$ui/Floating.svelte';
  import { haptic, reducedMotion } from '$ui/haptics';
  import { view } from '$ui/view.svelte';
  import { prefs } from '$data/prefs.svelte';
  import { addDays, dayTitle, monthTitle, sundayOf } from '$core/dates';
  import { num } from '$core/format';
  import type { Account } from '$core/progress';
  import * as t from '$words';
  import DayPlate from './DayPlate.svelte';
  import PlateKey from './PlateKey.svelte';

  let { open = $bindable(false), acct, photos }: { open?: boolean; acct: Account; /** a day's meal with a photo */ photos: Map<string, string> } = $props();

  const today = $derived(view.today);
  /** the first of each month, from the first thing logged to now */
  const months = $derived.by(() => {
    const out: string[] = [], last = today.slice(0, 7);
    for (let m = `${(acct.start ?? today).slice(0, 7)}-01`; m.slice(0, 7) <= last; m = `${addDays(m, 31).slice(0, 7)}-01`) out.push(m);
    return out;
  });
  let picked = $state<number | null>(null); // null: this month
  const at = $derived(Math.min(picked ?? months.length - 1, months.length - 1));
  $effect(() => { if (open) picked = null; });

  // whole weeks of a month; a day outside it is null
  const grid = (first: string) => {
    const start = sundayOf(first), month = first.slice(0, 7);
    return Array.from({ length: 42 }, (_, i) => addDays(start, i)).filter((d) => d.slice(0, 7) <= month).map((d) => (d.startsWith(month) ? d : null));
  };
  const logged = $derived(Array.from({ length: 31 }, (_, i) => addDays(months[at], i)).filter((d) => d.startsWith(months[at].slice(0, 7)) && d <= today).map((d) => acct.day(d)).filter((d) => d?.items));

  let slide = $state<HTMLElement>();
  // on this month, once the card is where it stays: a node that is moved forgets how far it was scrolled
  $effect(() => { if (open && slide) void tick().then(() => { if (slide) slide.scrollLeft = slide.scrollWidth; }); });
  function scrolled() {
    if (!slide?.clientWidth) return;
    const i = Math.round(slide.scrollLeft / slide.clientWidth);
    if (Math.abs(slide.scrollLeft - (aim ?? at) * slide.clientWidth) < 2) aim = null;
    if (i !== at) { picked = i; haptic('tick'); }
  }
  let aim: number | null = null; // where the arrows are taking it, so two quick taps are two months
  const go = (by: number) => { aim = Math.min(months.length - 1, Math.max(0, (aim ?? at) + by)); slide?.scrollTo({ left: aim * slide.clientWidth, behavior: reducedMotion() ? 'auto' : 'smooth' }); };
  function show(date: string) {
    haptic();
    open = false;
    prefs.tab = 0;
    view.date = date;
    scrollTo({ top: 0 });
  }
  const said = (date: string) => { const d = acct.day(date); return [dayTitle(date), d?.items ? t.after.kcalN(num(Math.round(d.intake))) : t.history.nothing, ...(d?.onTrack ? [t.today.onTrack] : d?.complete ? [t.progress.vsTarget(Math.round(d.intake - d.target), num(Math.abs(Math.round(d.intake - d.target))))] : [])].join(', '); };
  const arrow = 'press active:bg-surface-2 text-ink-2 grid size-11 flex-none place-items-center rounded-full disabled:opacity-30';
</script>

{#snippet trailing()}
  <button type="button" class={arrow} aria-label={t.history.earlier} disabled={at === 0} onclick={() => go(-1)} data-testid="month-earlier"><ChevronLeft size={22} strokeWidth={2} /></button>
  <button type="button" class={arrow} aria-label={t.history.later} disabled={at === months.length - 1} onclick={() => go(1)} data-testid="month-later"><ChevronRight size={22} strokeWidth={2} /></button>
{/snippet}

<Floating bind:open title={monthTitle(months[at])} {trailing} testid="history-sheet">
  <!-- a few pixels into the card's sides: seven days a finger can hit -->
  <div class="text-caption text-ink-3 -mx-1.5 grid grid-cols-7 text-center max-[374px]:-mx-[11px]" aria-hidden="true">{#each [6, 0, 1, 2, 3, 4, 5] as d (d)}<span>{t.week.letters[d]}</span>{/each}</div>
  <!-- as many plates as a finger could be about to reach: this month and the ones beside it -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div bind:this={slide} onscroll={scrolled} ontouchstart={() => { aim = null; }} class="no-scrollbar -mx-1.5 mt-1 flex snap-x max-[374px]:-mx-[11px] snap-mandatory overflow-x-auto overscroll-x-contain" data-no-drag data-testid="months">
    {#each months as m, i (m)}
      <div class="grid w-full flex-none snap-start snap-always grid-cols-7 content-between gap-y-1" inert={i !== at} data-testid={i === at ? 'month' : undefined}>
        {#if Math.abs(i - at) < 2}
          {#each grid(m) as d, k (k)}
            {#if !d}<span></span>
            {:else if d > today}<span class="opacity-40"><DayPlate day={null} label={String(Number(d.slice(8)))} /></span>
            {:else}<button type="button" class="press" aria-label={said(d)} onclick={() => show(d)} data-testid={acct.day(d)?.items ? 'history-day' : undefined}><DayPlate day={acct.day(d)} photo={photos.get(d)} label={String(Number(d.slice(8)))} today={d === today} /></button>{/if}
          {/each}
        {/if}
      </div>
    {/each}
  </div>
  <p class="text-callout text-ink-2 num mt-4" data-testid="month-sum">{logged.length ? t.history.logged(num(logged.length)) : t.history.nothing}</p>
  <PlateKey />
</Floating>
