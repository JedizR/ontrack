<!-- The one line that runs through onboarding, with its dot. It is told what to be (shapes.ts) and where there is room for
     it, and becomes that from whatever it was, spreading out from the dot. It is drawn straight to the DOM, frame by frame,
     and only while it moves. -->
<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { cubicInOut } from 'svelte/easing';
  import { reducedMotion } from '$ui/haptics';
  import { spring } from '$ui/stage.svelte';
  import { lid, N, shut, type Box, type Shape } from './shapes';

  let { draw, stage, start, tag = '', done = false, hidden = false, pull = 0, onrest }: {
    draw: (b: Box) => Shape;
    /** the room the page leaves for it */
    stage: HTMLElement | null;
    /** where the dot comes from the first time: the button that started all this */
    start?: { x: number; y: number };
    /** what the dot carries */
    tag?: string;
    done?: boolean;
    /** something else draws the same line now */
    hidden?: boolean;
    /** how far a finger holds the picture it belongs to from its place */
    pull?: number;
    onrest?: () => void;
  } = $props();

  let host = $state<HTMLElement>(), way: SVGPathElement, ink: SVGPathElement, dot: SVGGElement, halo: SVGCircleElement, core: SVGCircleElement, label: HTMLElement;
  let wide = $state(0);   // the words the dot carries, kept inside the page
  let now: Shape | null = null, from: Shape, to: Shape, t0 = 0, ms = 0, frame = 0, last = 0, on: HTMLElement | null = null, next: Shape, began: typeof start, drawn = '';
  const LAG = 0.35;   // how much later the far end answers than the dot

  const copy = (s: Shape): Shape => ({ ...s, points: s.points.slice() });
  /** laid out, not drawn: nothing that is moving may throw the line off */
  function room(el: HTMLElement): Box {
    let x = 0, y = 0;
    for (let n: HTMLElement | null = el; n && n !== host?.offsetParent; n = n.offsetParent as HTMLElement | null) { x += n.offsetLeft; y += n.offsetTop; }
    return { x, y, w: el.offsetWidth, h: el.offsetHeight };
  }
  const name = (b: Box) => `${b.x} ${b.y} ${b.w} ${b.h}`;
  function paint(s: Shape) {
    const p = s.points, whole = s.ink !== undefined, cut = (whole ? s.at - Math.floor(s.at) : Math.max(0, Math.min(1, s.at))) * (N - 1), k = Math.min(N - 2, Math.floor(cut)), f = cut - k;
    const x = p[k * 2] + (p[k * 2 + 2] - p[k * 2]) * f, y = p[k * 2 + 1] + (p[k * 2 + 3] - p[k * 2 + 1]) * f;
    let d = '', until = '';
    for (let i = 0; i < N; i++) { d += `${i ? 'L' : 'M'}${p[i * 2].toFixed(1)} ${p[i * 2 + 1].toFixed(1)}`; if (i === k) until = d; }
    way.setAttribute('d', d);
    ink.setAttribute('d', whole ? d : `${until}L${x.toFixed(1)} ${y.toFixed(1)}`);
    ink.style.opacity = whole ? `${s.ink}` : '';
    way.style.strokeWidth = ink.style.strokeWidth = `${s.thick}`;
    dot.style.transform = `translate(${x}px, ${y}px)`;
    core.setAttribute('r', s.dot.toFixed(2));
    halo.setAttribute('r', (s.dot + 4.5).toFixed(2));
    label.style.transform = `translate(${Math.max(20 + wide / 2, Math.min((host?.clientWidth ?? 390) - 20 - wide / 2, x))}px, ${y - s.dot - 34}px) translateX(-50%)`;
  }
  function step(time: number) {
    const k = ms ? Math.min(1, Math.max(0, (time - t0) / ms)) : 1, e = spring(k), g = cubicInOut(k), mix = (a: number, b: number, u: number) => a + (b - a) * u;
    // a page that shrank and grew again between two frames told nobody (a keyboard going as the number is set)
    if (k === 1) { frame = 0; paint((now = copy(next))); return stage && name(room(stage)) !== drawn ? go() : onrest?.(); }
    const s = now!;
    for (let i = 0; i < N; i++) {
      const u = to.round ? e : spring(Math.max(0, Math.min(1, k * (1 + LAG) - Math.abs(i / (N - 1) - to.at) * LAG)));
      s.points[i * 2] = mix(from.points[i * 2], to.points[i * 2], u);
      s.points[i * 2 + 1] = mix(from.points[i * 2 + 1], to.points[i * 2 + 1], u);
    }
    s.at = mix(from.at, to.at, g);
    if (to.ink !== undefined) s.ink = Math.max(0, Math.min(1, mix(from.ink!, to.ink!, g)));
    s.thick = mix(from.thick, to.thick, g);
    s.dot = Math.max(0, mix(from.dot, to.dot, e));
    paint(s);
    frame = requestAnimationFrame(step);
  }
  function go(jump = false) {
    if (!stage || !host) return;
    const time = performance.now();
    const b = room(stage);
    next = draw(b);
    drawn = name(b);
    if (start !== began) { began = start; now = null; }   // begun again from the button
    if (!now) {
      if (start && !reducedMotion()) {
        const r = host.getBoundingClientRect(), points = new Float64Array(N * 2);
        for (let i = 0; i < N; i++) { points[i * 2] = start.x - r.left; points[i * 2 + 1] = start.y - r.top; }
        now = { points, at: 0, thick: 4, dot: 8 };
      } else { now = copy(next); jump = true; }
    }
    from = copy(now);
    to = copy(next);
    // the dot going round a ring it is on already is a line like any other
    if ((from.round || to.round) && !(from.round && to.round && from.ink === undefined)) {
      // the ring opens out of a line, or shuts into one: both as rings, so each point has its place in the other
      for (const [one, other] of [[from, to], [to, from]]) {
        one.ink ??= one.at;
        if (!one.round) Object.assign(one, { points: shut(one.points, other.points), at: lid(one.at), round: true });
      }
      to.at += Math.round(from.at - to.at);   // the short way round
      now = copy(from);   // the same picture, in the ring's order: a second call may come before the first frame
    }
    // a finger on the ruler is followed closely; an answer takes its time; a new page a little more
    ms = jump || reducedMotion() ? 0 : time - last < 160 ? 220 : stage !== on ? 950 : 800;
    last = time;
    on = stage;
    t0 = time;
    cancelAnimationFrame(frame);
    if (ms) frame = requestAnimationFrame(step); else step(time);
  }

  $effect(() => { void draw; void stage; untrack(() => go()); });
  $effect(() => {
    // the page changed size: at rest it is simply there, on its way it heads for the new place. What stands around it did: it goes along
    if (!host || !stage) return;
    const el = stage, page = host;
    let w = page.offsetWidth, h = page.offsetHeight;
    const size = new ResizeObserver(() => {
      const b = room(el), all = page.offsetWidth !== w || page.offsetHeight !== h;
      [w, h] = [page.offsetWidth, page.offsetHeight];
      if (name(b) !== drawn) go(all && !frame);
    });
    size.observe(page);
    size.observe(el);
    return () => size.disconnect();
  });
  onMount(() => () => cancelAnimationFrame(frame));
</script>

<div bind:this={host} class="pointer-events-none absolute inset-0 z-10 {hidden || !stage ? 'opacity-0' : ''}" style:transform={pull ? `translateX(${pull}px)` : ''} style:transition={pull ? 'none' : `transform var(--d-move) var(--ease-out)${stage ? '' : ', opacity var(--d-leave)'}`} aria-hidden="true" data-testid="line" data-done={done}>
  <svg class="absolute inset-0 size-full overflow-visible" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path bind:this={way} stroke="var(--track)" />
    <path bind:this={ink} class="transition-[stroke] duration-[var(--d-move)]" stroke={done ? 'var(--done)' : 'var(--ink)'} data-ink />
    <g bind:this={dot} data-dot><circle bind:this={halo} fill="var(--canvas)" /><circle bind:this={core} class="transition-[fill] duration-[var(--d-move)]" fill={done ? 'var(--done)' : 'var(--ink)'} /></g>
  </svg>
  <span bind:this={label} bind:offsetWidth={wide} class="text-callout num absolute top-0 left-0 font-medium whitespace-nowrap transition-opacity duration-[var(--d-settle)] {tag ? '' : 'opacity-0'}">{tag}</span>
</div>
