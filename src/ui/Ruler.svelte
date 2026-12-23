<!-- A number: one figure over a line of ticks. The line is a native scroller, so a flick glides as iOS glides, and the dot
     stays in the middle while the line passes under it. Tapping the figure types it; a typed value is kept inside min and
     max. For assistive tech the line is a slider with arrow keys. -->
<script lang="ts" module>
  let refused = -Infinity;   // when a typed number was last brought inside its range
  /** Before a number is kept: takes in one still being typed. False when that has only just been changed for them, by this same
      tap or key: they see what it became, and why, before it is saved. */
  export function taken() {
    if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
    return performance.now() - refused > 700;
  }
</script>
<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { count, indexOf, parse, parseWhole, snap, valueAt } from './ruler';
  import { reducedMotion } from './haptics';

  let {
    value = $bindable(), min, max, step = 1, decimals = 0, unit = '', label, testid, big = false, major = 10, band, mark, show, say, read, onchange, onclamp,
  }: {
    value: number;
    min: number;
    max: number;
    /** whole steps; a value to the tenth uses `decimals` */
    step?: number;
    decimals?: 0 | 1;
    unit?: string;
    label: string;
    testid?: string;
    /** the one number of a screen, not of a card */
    big?: boolean;
    /** a long tick with its number every so many ticks */
    major?: number;
    /** a stretch of the line that is good, in green */
    band?: [from: number, to: number];
    /** a place on the line with a name, "Today" */
    mark?: { at: number; name: string };
    /** the figure, its spoken words, and a typed text read back, where they are not plain: feet and inches */
    show?: (v: number) => string;
    say?: (v: number) => string;
    read?: (text: string) => number;
    onchange?: (v: number) => void;
    /** a typed value fell outside min and max and was brought inside */
    onclamp?: (typed: number) => void;
  } = $props();

  const GAP = 10;
  const by = $derived(decimals ? 0.1 : step);
  const last = $derived(count(min, max, by) - 1);
  const fit = (i: number) => Math.max(0, Math.min(last, i));
  const text = (v: number) => (show ? show(v) : decimals ? v.toFixed(1) : String(v));
  const x = (v: number) => (Math.max(min, Math.min(max, v)) - min) / by * GAP;

  let line = $state<HTMLElement>(), held = $state(false);
  let at = $state(untrack(() => indexOf(value, min, by)));   // the tick under the dot
  // the long ticks: how far the first one is from the start
  const first = $derived((major - (Math.round(min / by) % major)) % major);
  const names = $derived.by(() => {
    const near = Math.round((at - first) / major);
    return Array.from({ length: 9 }, (_, k) => first + (near - 4 + k) * major).filter((i) => i >= 0 && i <= last);
  });
  let tone = $state('none');   // --edge: a picture cannot read a token itself
  const tile = $derived(`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${GAP * major}" height="22"><path d="${Array.from({ length: major }, (_, i) => `M${i * GAP + 1} 0v${i ? (i * 2 === major ? 13 : 8) : 20}`).join('')}" stroke="${tone}" stroke-width="1.5"/></svg>`)}")`);

  // scroll events from a move made in code are ignored until this time, unless a finger takes over
  let ignore = 0, touching = false, idle: ReturnType<typeof setTimeout> | undefined;
  function place(i: number, glide = false) {
    if (!line) return;
    if (Math.abs(line.scrollLeft - i * GAP) < 0.6) return;
    // far away it is simply there: Chrome glides on for over a second, and what passed by would be read as answers
    const smooth = glide && !reducedMotion() && Math.abs(line.scrollLeft - i * GAP) < 600;
    ignore = performance.now() + (smooth ? 600 : 80);
    line.scrollTo({ left: i * GAP, behavior: smooth ? 'smooth' : 'instant' });
  }
  function set(i: number) {
    if (line?.closest('[inert]')) return;   // its page is leaving: a flick still gliding is not an answer to the next question
    at = i;
    const v = valueAt(i, min, by);
    if (v === value) return;
    value = v;
    onchange?.(v);
  }
  function scrolled() {
    clearTimeout(idle);
    idle = setTimeout(settle, 140);
    if (!line || performance.now() < ignore) return;
    const i = fit(Math.round(line.scrollLeft / GAP));
    if (i === at) return;
    set(i);
    navigator.vibrate?.(4); // Android ticks as a mark passes; iPhone has no way to
  }
  // at rest a tick is under the dot, never half of one. A mouse sets the scroll itself, so each of its moves ends one
  function settle() { if (!touching && !held && performance.now() >= ignore) place(at, true); }
  const go = (i: number) => { set(fit(i)); place(at, true); };

  // a value set from outside (clamped, other units) moves the line; its own never does, or a flick would stop at the first tick
  $effect(() => { const i = indexOf(value, min, by); untrack(() => { if (i !== at) place((at = i)); }); });
  onMount(() => {
    const again = () => { ignore = performance.now() + 80; line?.scrollTo({ left: at * GAP, behavior: 'instant' }); };
    again();
    if (line) tone = getComputedStyle(line).getPropertyValue('--edge').trim();
    const size = new ResizeObserver(again);
    if (line) size.observe(line);
    return () => { size.disconnect(); clearTimeout(idle); };
  });

  function key(e: KeyboardEvent) {
    const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key];
    if (d) go(at + d);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(last);
    else if (e.key === 'Enter') field?.focus();
    else return;
    e.preventDefault();
  }

  // a mouse has no flick: it drags the line, and a click goes to where it was
  let from: { x: number; left: number; moved: boolean } | null = null;
  function down(e: PointerEvent) { held = true; ignore = 0; if (e.pointerType !== 'mouse' || !line) return; from = { x: e.clientX, left: line.scrollLeft, moved: false }; line.setPointerCapture(e.pointerId); }
  function move(e: PointerEvent) { if (!from || !line) return; if (Math.abs(e.clientX - from.x) > 3) from.moved = true; line.scrollLeft = from.left - (e.clientX - from.x); }
  function up() { held = false; from = from?.moved ? from : null; settle(); }
  function click(e: MouseEvent) {
    const dragged = from?.moved;
    from = null;
    if (dragged || !line) return;
    const r = line.getBoundingClientRect();
    go(at + Math.round((e.clientX - r.left - r.width / 2) / GAP));
  }

  // typing
  let field = $state<HTMLInputElement>(), typing = $state<string>(), drop = false;
  function typed() {
    if (!field) return;
    const v = drop ? NaN : (read ?? (decimals ? parse : parseWhole))(field.value);
    drop = false;
    if (!Number.isNaN(v)) {
      set(indexOf(snap(v, min, max, by), min, by));
      place(at, true);
      const out = v < min || v > max;
      refused = out ? performance.now() : -Infinity;
      if (out) onclamp?.(v);
    }
    field.value = text(value);
    typing = undefined;
  }
  const said = $derived(say ? say(value) : `${decimals ? +value.toFixed(1) : value}${unit ? ` ${unit}` : ''}`);
</script>

<div class="w-full select-none" data-testid={testid}>
  <label class="mx-auto flex w-fit items-baseline justify-center gap-1.5 {big ? 'text-hero' : 'text-display'}">
    <!-- the field is as wide as what is in it -->
    <span class="relative"><span class="num invisible px-0.5 whitespace-pre" aria-hidden="true">{typing ?? text(value)}</span><input
      bind:this={field} type="text" inputmode={show ? 'text' : decimals ? 'decimal' : 'numeric'} enterkeyhint="done" autocomplete="off" aria-label={label} value={text(value)}
      class="num focus-visible:decoration-ink absolute inset-y-0 -inset-x-3 w-[calc(100%+24px)] bg-transparent text-center outline-none focus-visible:underline focus-visible:decoration-2 focus-visible:underline-offset-8" style="font: inherit; letter-spacing: inherit" data-no-drag
      onfocus={(e) => e.currentTarget.select()} oninput={(e) => (typing = e.currentTarget.value)} onblur={typed}
      onkeydown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); drop = true; e.currentTarget.blur(); } }}
    /></span>
    {#if unit}<span class="text-subhead text-ink-3 font-normal" aria-hidden="true">{unit}</span>{/if}
  </label>

  <div class="relative -mx-5 mt-2 h-19">
    <div
      bind:this={line} class="no-scrollbar absolute inset-0 cursor-grab overflow-x-scroll overflow-y-hidden overscroll-x-contain outline-none focus-visible:[&+span]:ring-ink" role="slider" tabindex="0" aria-label={label} aria-orientation="horizontal"
      aria-valuemin={min} aria-valuemax={max} aria-valuenow={value} aria-valuetext={said} data-no-drag
      onscroll={scrolled} onscrollend={settle} onkeydown={key} onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up} onclick={click}
      ontouchstart={() => { touching = true; ignore = 0; clearTimeout(idle); }} ontouchend={() => { touching = false; held = false; clearTimeout(idle); idle = setTimeout(settle, 140); }} ontouchcancel={() => { touching = false; held = false; }}
    >
      <div class="relative h-full" style="width: calc(100% + {last * GAP}px)" aria-hidden="true">
        <div class="bg-track absolute top-[18px] left-1/2 h-1 rounded-full" style="width: {last * GAP}px; left: calc((100% - {last * GAP}px) / 2)"></div>
        <div class="absolute top-0 h-full" style="left: calc((100% - {last * GAP}px) / 2); width: {last * GAP}px">
          {#if band}<div class="bg-done absolute top-[18px] h-1 rounded-full" style="left: {x(band[0])}px; width: {x(band[1]) - x(band[0])}px"></div>{/if}
          <div class="absolute top-[34px] -right-px -left-px h-[22px] bg-repeat-x" style="background-image: {tile}; background-position-x: {first * GAP}px"></div>
          {#if mark}<span class="bg-edge ring-canvas absolute top-[14px] -ml-1.5 size-3 rounded-full ring-3" style="left: {x(mark.at)}px"></span><span class="text-caption text-ink-2 absolute -top-1 w-20 -translate-x-1/2 text-center transition-opacity duration-[var(--d-settle)] {Math.abs(x(mark.at) / GAP - at) < 4 ? 'opacity-0' : ''}" style="left: {x(mark.at)}px">{mark.name}</span>{/if}
          {#each names as i (i)}<span class="text-caption num text-ink-3 absolute top-[57px] w-16 -translate-x-1/2 text-center" style="left: {i * GAP}px">{text(valueAt(i, min, by)).replace(/\.0$/, '')}</span>{/each}
        </div>
      </div>
    </div>
    <span class="bg-ink ring-canvas pointer-events-none absolute top-[20px] left-1/2 -mt-2.5 -ml-2.5 size-5 rounded-full ring-4 transition-[scale] duration-[var(--d-move)] ease-[var(--spring)] {held ? 'scale-130' : ''}" aria-hidden="true"></span>
  </div>
</div>
