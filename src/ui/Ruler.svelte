<!-- A number: one figure over a line of ticks, which passes under a dot that stays in the middle. Under the finger it goes as the
     finger goes; let go, it runs on and stops with a tick under the dot, in one move the phone draws by itself (a transform).
     The figure is a field, so it is grey: tapping it types the number, which is kept inside min and max. For assistive tech the
     line is a slider with arrow keys. -->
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
  import { count, flick, indexOf, parse, parseWhole, snap, valueAt } from './ruler';
  import { dur, haptic } from './haptics';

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
  const px = (v: number) => (Math.max(min, Math.min(max, v)) - min) / by * GAP;

  let line = $state<HTMLElement>(), strip: HTMLElement, held = $state(false);
  let at = $state(untrack(() => indexOf(value, min, by)));   // the tick under the dot
  // only the ticks around it are drawn: a line of kilos is ten metres long
  const AROUND = 60;
  let lo = $state(0), hi = $state(0);
  const draw = (a: number, b: number) => { lo = fit(Math.floor(Math.min(a, b) / GAP) - AROUND); hi = fit(Math.ceil(Math.max(a, b) / GAP) + AROUND); };
  untrack(() => draw(at * GAP, at * GAP));
  // the long ticks: how far the first one is from the start
  const first = $derived((major - (Math.round(min / by) % major)) % major);
  const names = $derived(Array.from({ length: Math.floor((hi - lo) / major) + 1 }, (_, k) => lo + ((((first - lo) % major) + major) % major) + k * major).filter((i) => i <= hi));
  let tone = $state('none');   // --edge: a picture cannot read a token itself
  const tile = $derived(`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${GAP * major}" height="22"><path d="${Array.from({ length: major }, (_, i) => `M${i * GAP + 1} 0v${i ? (i * 2 === major ? 13 : 8) : 20}`).join('')}" stroke="${tone}" stroke-width="1.5"/></svg>`)}")`);

  // ----- where the line is, in px from its first tick: `x` under the dot, or on its way there -----
  let x = untrack(() => at) * GAP, run: { anim: Animation; from: number; to: number; live: boolean } | null = null, frame = 0, ticked = 0;
  const shift = (px: number) => `translate3d(${-px}px, 0, 0)`;
  function put(px: number) {
    x = px;
    if (px / GAP - lo < AROUND / 2 || hi - px / GAP < AROUND / 2) draw(px, px);
    strip.style.transform = shift(px);
  }
  /** what is under the dot now is the value, and the thumb feels it pass */
  function pass() {
    const i = fit(Math.round(x / GAP)), now = performance.now();
    if (i === at) return;
    if (now - ticked > 40) { ticked = now; haptic('tick'); }
    set(i);
  }
  /** on to a tick: the phone moves the line, and the figure follows where it has got to. `quiet`: the value is already the last one */
  function glide(i: number, ms: number, quiet = false) {
    halt();
    const to = i * GAP;
    if (Math.abs(to - x) > 2400) x = to - Math.sign(to - x) * 2400;
    if (to === x || !dur('--d-move')) { put(to); if (!quiet) pass(); return; }
    draw(x, to);
    strip.style.transform = shift(to);
    run = { from: x, to, live: !quiet, anim: strip.animate({ transform: [shift(x), shift(to)] }, { duration: ms, easing: 'cubic-bezier(0.25, 1, 0.5, 1)' }) };
    frame = requestAnimationFrame(follow);
  }
  function follow() {
    if (!run) return;
    const k = run.anim.effect?.getComputedTiming().progress ?? 1;
    x = run.from + (run.to - run.from) * k;
    if (run.live) pass();
    if (k < 1) frame = requestAnimationFrame(follow); else run = null;
  }
  /** a finger on it stops it where it is */
  function halt() {
    if (!run) return false;
    cancelAnimationFrame(frame);
    follow();
    cancelAnimationFrame(frame);
    run?.anim.cancel();
    run = null;
    put(x);
    return true;
  }
  function set(i: number, v = valueAt(i, min, by)) {
    if (line?.closest('[inert]')) return;   // its page is leaving: a flick still gliding is not an answer to the next question
    at = i;
    if (v === value) return;
    value = v;
    onchange?.(v);
  }
  const go = (i: number, v?: number) => { set(fit(i), v); glide(at, 420, true); };

  // a value set from outside (clamped, other units) moves the line; its own never does, or a flick would stop at the first tick
  $effect(() => { const i = indexOf(value, min, by); void last; untrack(() => { if (i !== at) { halt(); at = i; draw(i * GAP, i * GAP); put(i * GAP); } else if (hi > last) draw(x, x); }); });
  onMount(() => {
    put(x);
    if (line) tone = getComputedStyle(line).getPropertyValue('--edge').trim();
    return () => { cancelAnimationFrame(frame); clearTimeout(idle); };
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

  // ----- the finger -----
  let hand: { id: number; at: number; from: number; caught: boolean; path: [time: number, x: number][] } | null = null, idle: ReturnType<typeof setTimeout> | undefined;
  function down(e: PointerEvent) {
    if (hand || !e.isPrimary || e.button) return;
    const caught = halt();
    hand = { id: e.pointerId, at: e.clientX, from: x, caught, path: [[e.timeStamp, x]] };
    held = true;
    line?.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent) {
    if (hand?.id !== e.pointerId) return;
    if (halt()) [hand.from, hand.at] = [x, e.clientX];   // a number being typed was taken in by this same touch
    const to = hand.from + hand.at - e.clientX, end = Math.max(0, Math.min(last * GAP, to));
    put(end + (to - end) * 0.35);   // past an end it gives, and pulls back
    hand.path = [...hand.path.filter(([t]) => e.timeStamp - t < 90), [e.timeStamp, x]];
    pass();
  }
  function up(e: PointerEvent) {
    if (hand?.id !== e.pointerId) return;
    const { path, at: began, caught } = hand, [t0, a] = path[0], [t1, b] = path[path.length - 1];
    hand = null;
    held = false;
    if (e.type === 'pointerup' && !caught && Math.abs(e.clientX - began) < 4) {
      const r = line!.getBoundingClientRect();
      haptic('tick');
      return go(at + Math.round((e.clientX - r.left - r.width / 2) / GAP));
    }
    const still = e.type !== 'pointerup' || e.timeStamp - t1 > 60 || t1 === t0;   // held before it was let go
    const { to, ms } = flick(x, still ? 0 : (b - a) / (t1 - t0), last, GAP);
    glide(to, ms);
  }
  function wheel(e: WheelEvent) {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    halt();
    put(Math.max(0, Math.min(last * GAP, x + e.deltaX)));
    pass();
    clearTimeout(idle);
    idle = setTimeout(() => glide(at, 240), 120);
  }

  // typing
  let field = $state<HTMLInputElement>(), typing = $state<string>(), drop = false, was = 0;
  const parsed = (s: string) => (read ?? (decimals ? parse : parseWhole))(s);
  /** as soon as what is typed can be the number, it is: the line goes there, and whoever asked says so */
  function type(s: string) {
    typing = s;
    const v = parsed(s);
    if (v >= min && v <= max) { const kept = snap(v, min, max, decimals ? 0.1 : 1); go(indexOf(kept, min, by), kept); }
  }
  function typed() {
    if (!field) return;
    const v = drop ? was : parsed(field.value);
    drop = false;
    if (!Number.isNaN(v)) {
      const kept = snap(v, min, max, decimals ? 0.1 : 1);   // as typed, also between two ticks
      go(indexOf(kept, min, by), kept);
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
  <label class="bg-surface-2 focus-within:ring-ink mx-auto flex w-fit cursor-text items-baseline justify-center gap-1.5 rounded-lg px-5 focus-within:ring-2 {big ? 'text-hero py-2 short:py-1' : 'text-display py-2'}">
    <!-- the field is as wide as what is in it -->
    <span class="relative"><span class="num invisible px-0.5 whitespace-pre" aria-hidden="true">{typing ?? text(value)}</span><input
      bind:this={field} type="text" inputmode={show ? 'text' : decimals ? 'decimal' : 'numeric'} enterkeyhint="done" autocomplete="off" aria-label={label} value={typing ?? text(value)}
      class="num absolute inset-y-0 -inset-x-3 w-[calc(100%+24px)] bg-transparent text-center outline-none" style="font: inherit; letter-spacing: inherit" data-no-drag
      onfocus={(e) => { halt(); was = value; e.currentTarget.select(); }} oninput={(e) => type(e.currentTarget.value)} onblur={typed}
      onkeydown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); drop = true; e.currentTarget.blur(); } }}
    /></span>
    {#if unit}<span class="text-subhead text-ink-3 font-normal" aria-hidden="true">{unit}</span>{/if}
  </label>

  <div class="relative -mx-5 mt-3 h-19 overflow-x-clip">
    <div
      bind:this={line} class="absolute inset-0 cursor-grab touch-pan-y outline-none focus-visible:[&+span]:ring-ink" role="slider" tabindex="0" aria-label={label} aria-orientation="horizontal"
      aria-valuemin={min} aria-valuemax={max} aria-valuenow={value} aria-valuetext={said} data-no-drag
      onkeydown={key} onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up} onwheel={wheel}
    >
      <div bind:this={strip} class="absolute top-0 left-1/2 h-full will-change-transform" aria-hidden="true">
        <div class="bg-track absolute top-[18px] h-1 rounded-full" style="left: {lo * GAP}px; width: {(hi - lo) * GAP}px"></div>
        {#if band}{@const a = Math.max(lo * GAP, px(band[0]))}<div class="bg-done absolute top-[18px] h-1 rounded-full" style="left: {a}px; width: {Math.max(0, Math.min(hi * GAP, px(band[1])) - a)}px"></div>{/if}
        <div class="absolute top-[34px] -ml-px h-[22px] bg-repeat-x" style="left: {lo * GAP}px; width: {(hi - lo) * GAP + 2}px; background-image: {tile}; background-position-x: {(first - lo) * GAP}px"></div>
        {#if mark && px(mark.at) >= lo * GAP && px(mark.at) <= hi * GAP}<span class="bg-edge ring-canvas absolute top-[14px] -ml-1.5 size-3 rounded-full ring-3" style="left: {px(mark.at)}px"></span><span class="text-caption text-ink-2 absolute -top-1 w-20 -translate-x-1/2 text-center transition-opacity duration-[var(--d-settle)] {Math.abs(px(mark.at) / GAP - at) < 4 ? 'opacity-0' : ''}" style="left: {px(mark.at)}px">{mark.name}</span>{/if}
        {#each names as i (i)}<span class="text-caption num text-ink-3 absolute top-[57px] w-16 -translate-x-1/2 text-center" style="left: {i * GAP}px">{text(valueAt(i, min, by)).replace(/\.0$/, '')}</span>{/each}
      </div>
    </div>
    <span class="bg-ink ring-canvas pointer-events-none absolute top-[20px] left-1/2 -mt-2.5 -ml-2.5 size-5 rounded-full ring-4 transition-[scale] duration-[var(--d-move)] ease-[var(--spring)] {held ? 'scale-130' : ''}" aria-hidden="true"></span>
  </div>
</div>
