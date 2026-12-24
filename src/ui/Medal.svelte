<!-- A badge, struck like a coin: the mark's track, closed, with a rim inside it and its number. Earned it is ink with its
     dot in green; not yet, an outline, and the one being worked toward fills round its edge. -->
<script lang="ts">
  import Camera from '@lucide/svelte/icons/camera';
  import type { Snippet } from 'svelte';

  let { id, earned, size = 72, part = 0, land = false, back }: { id: 'photo' | number; earned: boolean; size?: number; /** how far along the next one is, 0 to 1 */ part?: number; land?: boolean; /** the other side: words instead of the number */ back?: Snippet } = $props();
</script>

<div class="relative grid place-items-center {land ? 'land' : ''}" style="width: {size}px; height: {size}px" aria-hidden="true">
  <svg viewBox="0 0 100 100" class="absolute inset-0 size-full -rotate-90 overflow-visible" fill="none">
    <circle cx="50" cy="50" r="44" fill={earned ? 'var(--ink)' : 'none'} stroke={earned ? 'var(--ink)' : 'var(--track)'} stroke-width="6" />
    <circle cx="50" cy="50" r="38.5" stroke={earned ? 'var(--canvas)' : 'var(--track)'} stroke-width="1.5" opacity={earned ? 0.32 : 1} stroke-dasharray={earned ? undefined : '1.5 4.5'} />
    {#if !earned && part > 0}<circle cx="50" cy="50" r="44" stroke="var(--ink)" stroke-width="6" stroke-linecap="round" pathLength="1" stroke-dasharray="{part} 2" />{/if}
    {#if earned && !back}<g transform="rotate(45 50 50)"><circle cx="97" cy="50" r="13" fill="var(--surface)" /><circle cx="97" cy="50" r="8.5" fill="var(--done)" class={land ? 'dot' : ''} /></g>{/if}
  </svg>
  {#if back}<span class="text-caption relative max-w-[74%] text-center leading-tight {earned ? 'text-canvas' : 'text-ink-2'}">{@render back()}</span>
  {:else}<span class="num relative font-medium {earned ? 'text-canvas' : 'text-ink-3'}" style="font-size: {size * (typeof id === 'number' && id > 99 ? 0.3 : 0.36)}px; letter-spacing: -0.04em">{#if id === 'photo'}<Camera size={size * 0.34} strokeWidth={1.75} />{:else}{id}{/if}</span>{/if}
</div>

<style>
  .land { animation: land 900ms var(--spring-pop) backwards 120ms; }
  .dot { transform-origin: 97px 50px; animation: dot 600ms var(--spring-pop) backwards 620ms; }
  @keyframes land { from { scale: 0.3; rotate: -40deg; opacity: 0; } }
  @keyframes dot { from { scale: 0; } }
</style>
