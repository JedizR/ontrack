<!-- The one line that runs through onboarding, with its dot. It is told what to be (shapes.ts) and where there is room for
     it, and becomes that from whatever it was, spreading out from the dot. It is drawn straight to the DOM, frame by frame,
     and only while it moves. -->
<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { cubicInOut } from 'svelte/easing';
  import { reducedMotion } from '$ui/haptics';
  import { spring } from '$ui/stage.svelte';
  import { bend, N, type Box, type Shape } from './shapes';

  let { draw, stage, start, tag = '', done = false, hidden = false, onrest }: {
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
    onrest?: () => void;
  } = $props();

  let host = $state<HTMLElement>(), way: SVGPathElement, ink: SVGPathElement, dot: SVGGElement, halo: SVGCircleElement, core: SVGCircleElement, label: HTMLElement;
  let now: Shape | null = null, from: Shape, to: Shape, t0 = 0, ms = 0, frame = 0, last = 0, on: HTMLElement | null = null, bent: ReturnType<typeof bend> | null = null;
  const LAG = 0.35;   // how much later the far end answers than the dot

  const copy = (s: Shape): Shape => ({ ...s, points: s.points.slice() });
  /** laid out, not drawn: nothing that is moving may throw the line off */
  function room(el: HTMLElement): Box {
    let x = 0, y = 0;
    for (let n: HTMLElement | null = el; n && n !== host?.offsetParent; n = n.offsetParent as HTMLElement | null) { x += n.offsetLeft; y += n.offsetTop; }
    return { x, y, w: el.offsetWidth, h: el.offsetHeight };
  }
  function paint(s: Shape) {
    const p = s.points, cut = Math.max(0, Math.min(1, s.at)) * (N - 1), k = Math.min(N - 2, Math.floor(cut)), f = cut - k;
    const x = p[k * 2] + (p[k * 2 + 2] - p[k * 2]) * f, y = p[k * 2 + 1] + (p[k * 2 + 3] - p[k * 2 + 1]) * f;
    let d = '', until = '';
    for (let i = 0; i < N; i++) { d += `${i ? 'L' : 'M'}${p[i * 2].toFixed(1)} ${p[i * 2 + 1].toFixed(1)}`; if (i === k) until = d; }
    way.setAttribute('d', d);
    ink.setAttribute('d', `${until}L${x.toFixed(1)} ${y.toFixed(1)}`);
    way.style.strokeWidth = ink.style.strokeWidth = `${s.thick}`;
    dot.style.transform = `translate(${x}px, ${y}px)`;
    core.setAttribute('r', s.dot.toFixed(2));
    halo.setAttribute('r', (s.dot + 4.5).toFixed(2));
    label.style.transform = `translate(${Math.max(64, Math.min((host?.clientWidth ?? 390) - 64, x))}px, ${y - s.dot - 34}px) translateX(-50%)`;
  }
  function step(time: number) {
    const k = ms ? Math.min(1, Math.max(0, (time - t0) / ms)) : 1, s = now!, e = spring(k), g = cubicInOut(k);
    if (bent) bent(s.points, g);
    else for (let i = 0; i < N; i++) {
      const u = spring(Math.max(0, Math.min(1, k * (1 + LAG) - Math.abs(i / (N - 1) - to.at) * LAG)));
      s.points[i * 2] = from.points[i * 2] + (to.points[i * 2] - from.points[i * 2]) * u;
      s.points[i * 2 + 1] = from.points[i * 2 + 1] + (to.points[i * 2 + 1] - from.points[i * 2 + 1]) * u;
    }
    s.at = from.at + (to.at - from.at) * g;
    s.thick = from.thick + (to.thick - from.thick) * g;
    s.dot = Math.max(0, from.dot + (to.dot - from.dot) * e);
    paint(s);
    if (k < 1) frame = requestAnimationFrame(step);
    else { frame = 0; s.round = to.round; onrest?.(); }
  }
  function go(jump = false) {
    if (!stage || !host) return;
    const next = draw(room(stage)), time = performance.now();
    if (!now) {
      if (start && !reducedMotion()) {
        const r = host.getBoundingClientRect(), points = new Float64Array(N * 2);
        for (let i = 0; i < N; i++) { points[i * 2] = start.x - r.left; points[i * 2 + 1] = start.y - r.top; }
        now = { points, at: 0, thick: 4, dot: 8 };
      } else { now = copy(next); jump = true; }
    }
    from = copy(now);
    to = next;
    bent = from.round || to.round ? bend(from.points, to.points) : null;
    if (bent) now.round = true;   // also while it is on its way
    // a finger on the ruler is followed closely; an answer takes its time; a new page a little more
    ms = jump || reducedMotion() ? 0 : time - last < 160 ? 220 : stage !== on ? 950 : 800;
    last = time;
    on = stage;
    t0 = time;
    cancelAnimationFrame(frame);
    if (ms) frame = requestAnimationFrame(step); else step(time);
  }

  $effect(() => { void draw; void stage; untrack(() => go()); });
  onMount(() => {
    // the page changed size: at rest it is simply there, on its way it heads for the new place
    let w = 0, h = 0;
    const size = new ResizeObserver(() => { const b = stage && room(stage); if (!b || (b.w === w && b.h === h)) return; const first = !w; w = b.w; h = b.h; if (!first) go(!frame); });
    if (host) size.observe(host);
    return () => { size.disconnect(); cancelAnimationFrame(frame); };
  });
</script>

<div bind:this={host} class="pointer-events-none absolute inset-0 z-10 {hidden || !stage ? 'opacity-0' : ''} {stage ? '' : 'transition-opacity duration-[var(--d-leave)]'}" aria-hidden="true" data-testid="line" data-done={done}>
  <svg class="absolute inset-0 size-full overflow-visible" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path bind:this={way} stroke="var(--track)" />
    <path bind:this={ink} class="transition-[stroke] duration-[var(--d-move)]" stroke={done ? 'var(--done)' : 'var(--ink)'} data-ink />
    <g bind:this={dot} data-dot><circle bind:this={halo} fill="var(--canvas)" /><circle bind:this={core} class="transition-[fill] duration-[var(--d-move)]" fill={done ? 'var(--done)' : 'var(--ink)'} /></g>
  </svg>
  <span bind:this={label} class="text-callout num absolute top-0 left-0 font-medium whitespace-nowrap transition-opacity duration-[var(--d-settle)] {tag ? '' : 'opacity-0'}">{tag}</span>
</div>
