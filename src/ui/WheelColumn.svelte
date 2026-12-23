<!-- One column of a Wheel: a native scroller whose rows snap to the band. iOS does the momentum. The column is a slider
     for assistive tech (VoiceOver's swipe up and down arrives as arrow keys). Tapping another row brings it to the band;
     tapping the row on the band, or Enter, asks the Wheel for a text field. -->
<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { reducedMotion } from './haptics';

  let {
    labels,
    index = $bindable(),
    label,
    min,
    max,
    valueOf,
    textOf,
    ontype,
  }: {
    labels: string[];
    /** the row on the band */
    index: number;
    label: string;
    min: number;
    max: number;
    /** the value and its words for a row, for aria-valuenow and aria-valuetext */
    valueOf: (i: number) => number;
    textOf: (i: number) => string;
    ontype: () => void;
  } = $props();

  let el = $state<HTMLDivElement>();
  let rowH = 0;
  // the row under the band while the finger moves; index is written only once the scroll settles
  let live = $state(index);
  // scroll events from a move made in code are ignored until this time, unless a finger takes over
  let ignoreUntil = 0;
  // a finger is on the column: nothing settles under it
  let touching = false;
  let frame = 0;
  let settle: ReturnType<typeof setTimeout> | undefined;
  const last = $derived(labels.length - 1);
  const fit = (i: number) => Math.max(0, Math.min(last, i));

  function measure() {
    // whole pixels: fractional rows drift away from the snap points
    rowH = Math.round((el?.firstElementChild as HTMLElement | null)?.offsetHeight ?? 0);
  }
  function place(i: number, smooth = false) {
    if (!el || !rowH) return;
    const top = i * rowH;
    if (Math.abs(el.scrollTop - top) < 1) return;
    const glide = smooth && !reducedMotion();
    ignoreUntil = performance.now() + (glide ? 700 : 80);
    el.scrollTo({ top, behavior: glide ? 'smooth' : 'instant' });
  }
  /** Write a row and bring it to the band. A bound value can come back clamped (300.7 kg is 300.0). */
  function choose(i: number) {
    index = i;
    live = index;
    place(index, true);
  }
  const go = (i: number) => choose(fit(i));

  /** Safari before 26.2 has no scrollend: settle 120 ms after the last scroll event, once the finger is up */
  function later() {
    clearTimeout(settle);
    if (!('onscrollend' in window)) settle = setTimeout(commit, 120);
  }
  function onscroll() {
    if (!el || !rowH) return;
    later();
    if (performance.now() < ignoreUntil) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const i = el ? fit(Math.round(el.scrollTop / rowH)) : live;
      if (i === live) return;
      live = i;
      navigator.vibrate?.(4); // a row passes the band: Android ticks, iPhone has no way to
    });
  }
  function grab() {
    touching = true;
    ignoreUntil = 0;
    clearTimeout(settle);
  }
  function release() {
    touching = false;
    // a lift with nothing left to scroll sends no scrollend: settle anyway (commit waits for a row on the band)
    clearTimeout(settle);
    settle = setTimeout(commit, 120);
  }
  function commit() {
    if (!el || !rowH || touching || performance.now() < ignoreUntil) return;
    const i = fit(Math.round(el.scrollTop / rowH));
    // still gliding between rows: the snap will bring a row to the band and settle again
    if (Math.abs(el.scrollTop - i * rowH) > 1) return later();
    if (i !== index) choose(i);
    else live = i;
  }

  // a value set from outside (typed, clamped, a unit change) moves the column at once
  $effect(() => {
    const i = index;
    untrack(() => {
      if (i === live) return;
      live = i;
      place(i);
    });
  });

  onMount(() => {
    // after the first paint, and again once the fonts are in: the row height can change with them
    const again = () => { measure(); place(live); };
    const raf = requestAnimationFrame(again);
    void document.fonts?.ready.then(again);
    const ro = new ResizeObserver(again);
    if (el?.firstElementChild) ro.observe(el.firstElementChild);
    return () => { cancelAnimationFrame(raf); cancelAnimationFrame(frame); clearTimeout(settle); ro.disconnect(); };
  });

  function key(e: KeyboardEvent) {
    const by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key];
    if (by) go(live + by);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(last);
    else if (e.key === 'Enter') ontype();
    else return;
    e.preventDefault();
  }
  // a tap that starts a scroll is not a click on iOS, so a click is always a tap on a row
  function tap(e: MouseEvent) {
    const row = (e.target as HTMLElement).closest<HTMLElement>('[data-i]');
    if (!row) return;
    const i = Number(row.dataset.i);
    if (i === live) ontype();
    else go(i);
  }
  const width = $derived(Math.max(...labels.map((l) => l.length)));
</script>

<div
  bind:this={el}
  role="slider"
  tabindex="0"
  aria-label={label}
  aria-orientation="vertical"
  aria-valuemin={min}
  aria-valuemax={max}
  aria-valuenow={valueOf(live)}
  aria-valuetext={textOf(live)}
  class="text-heading num no-scrollbar h-full flex-none snap-y snap-mandatory overflow-y-auto overscroll-contain outline-none [mask-image:linear-gradient(transparent,black_35%,black_65%,transparent)]"
  style="padding-block: calc(2 * var(--wheel-row)); width: calc({width}ch + 12px)"
  data-no-drag
  data-no-swipe
  {onscroll}
  onscrollend={commit}
  ontouchstart={grab}
  ontouchend={release}
  ontouchcancel={release}
  onpointerdown={() => (ignoreUntil = 0)}
  onkeydown={key}
  onclick={tap}
>
  {#each labels as text, i (i)}
    <div class="row grid h-[var(--wheel-row)] snap-center place-items-center" aria-hidden="true" data-i={i} data-selected={i === live || undefined}>
      <span class="transition-colors duration-[var(--d-press)] {i === live ? 'text-ink' : 'text-ink-3'}">{text}</span>
    </div>
  {/each}
</div>

<style>
  /* the rows turn away from the band like the iPhone's drum, driven by the scroll itself; without scroll timelines they stay flat.
     Only the words turn: the row keeps its place, so it still snaps */
  @supports (animation-timeline: view()) {
    .row { view-timeline: --row block; }
    .row span { animation: turn linear both; animation-timeline: --row; }
    @keyframes turn {
      0% { transform: perspective(400px) translateY(-14px) rotateX(-68deg); }
      50% { transform: perspective(400px); }
      100% { transform: perspective(400px) translateY(14px) rotateX(68deg); }
    }
  }
</style>
