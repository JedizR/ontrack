<!-- The camera's picture, its zoom, and why it is not there when it is not. The lens is the caller's. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import * as t from '$words';
  import type { Lens } from './lens.svelte';

  let { lens, zoom = false, frame = false, class: cls = '' }: { lens: Lens; /** pinch and the zoom chips */ zoom?: boolean; /** a guide for a barcode */ frame?: boolean; class?: string } = $props();
  const STOPS = [1, 2, 3];
  const text = (z: number) => `${Number.isInteger(z) ? z : z.toFixed(1)}×`;

  $effect(() => { const l = lens; untrack(() => void l.start()); return () => l.stop(); });
  const hold = (v: HTMLVideoElement) => { lens.video = v; };

  let pinch: { d: number; z: number } | null = null;
  const gap = (e: TouchEvent) => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
  // a drag along the chips zooms between them; a chip's width is one step
  let drag: { x: number; z: number; moved: boolean } | null = null;
  function slide(e: PointerEvent) {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < 6) return;
    if (!drag.moved) (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.moved = true;
    lens.setZoom(drag.z + dx / 40);
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="bg-night relative overflow-hidden {cls}" data-no-drag={zoom ? undefined : ''} ontouchstart={(e) => { if (zoom && e.touches.length === 2) pinch = { d: gap(e), z: lens.zoom }; }} ontouchmove={(e) => { if (pinch && e.touches.length === 2) lens.setZoom((pinch.z * gap(e)) / pinch.d); }} ontouchend={() => (pinch = null)} data-testid="viewfinder">
  {#if lens.seen}<img src={lens.seen} alt="" class="absolute inset-0 size-full scale-110 object-cover opacity-80 blur-lg" />{/if}
  <div class="relative size-full transition-opacity duration-[var(--d-settle)] {lens.shown ? '' : 'opacity-0'}" style:transform={lens.native || lens.zoom === 1 ? undefined : `scale(${lens.zoom})`}>
    <video {@attach hold} class="size-full object-cover" playsinline muted autoplay aria-label={t.scan.viewfinder} data-testid="scanner-video"></video>
    <canvas bind:this={lens.screen} class="pointer-events-none absolute inset-0 size-full {lens.drawn ? '' : 'invisible'}" aria-hidden="true"></canvas>
  </div>
  {#if frame}<div class="border-snow pointer-events-none absolute inset-x-[10%] top-1/2 h-[40%] -translate-y-1/2 rounded-md border-2 shadow-[0_0_0_999px_rgb(0_0_0/0.4)]" aria-hidden="true"></div>{/if}
  {#if lens.problem}
    <p class="text-callout text-snow absolute inset-0 grid place-content-center px-10 text-center text-balance" role="alert" data-testid="scanner-problem">{t.scan[lens.problem === 'none' ? 'noCamera' : lens.problem]}</p>
  {:else if zoom && lens.live && lens.shown}
    <div class="absolute bottom-3.5 left-1/2 flex -translate-x-1/2 touch-none gap-0.5" data-no-drag role="group" aria-label={t.scan.zoom} onpointerdown={(e) => (drag = { x: e.clientX, z: lens.zoom, moved: false })} onpointermove={slide} onpointerup={() => setTimeout(() => (drag = null))} onpointercancel={() => (drag = null)} data-testid="scanner-zoom">
      {#each STOPS.filter((z) => z <= lens.max) as z, i (z)}
        {@const on = lens.zoom >= z && (i === STOPS.length - 1 || lens.zoom < STOPS[i + 1] || STOPS[i + 1] > lens.max)}
        <button type="button" class="reach text-caption num text-snow grid size-9.5 place-items-center rounded-full font-medium transition-[scale,background-color] duration-[var(--d-settle)] {on ? 'bg-black/50' : 'scale-90 [text-shadow:0_1px_6px_rgb(0_0_0/0.7)]'}" aria-pressed={on} aria-label={t.scan.zoomTo(String(z))} onclick={() => { if (!drag?.moved) lens.setZoom(z); }}>{on ? text(lens.zoom) : z}</button>
      {/each}
    </div>
  {/if}
</div>
