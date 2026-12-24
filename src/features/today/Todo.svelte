<!-- One thing the day asks for besides food: its drawing in a circle, its name under it. One tap does it, the circle fills
     green and the check draws itself; the name opens the rest of it. -->
<script lang="ts">
  import type { Component } from 'svelte';
  import { haptic } from '$ui/haptics';

  let { name, icon: Icon, done = false, off = false, dashed = false, label = name, what = label, ontick, onmore = ontick, testid, more, land = false }: {
    name: string; icon: Component<{ size?: number; strokeWidth?: number }>;
    done?: boolean; /** put off for the day */ off?: boolean; /** something to add, not to do */ dashed?: boolean;
    /** the circle, read out */ label?: string; /** the name, read out */ what?: string;
    ontick: () => void; onmore?: () => void; testid?: string; /** the name's own test id */ more?: string; /** a number may fly in here */ land?: boolean;
  } = $props();
  let here = $state(false); // only a tap here celebrates, never a day already done
</script>

<div class="grid min-w-0 justify-items-center">
  <button type="button" class="press relative grid size-13 place-items-center rounded-full {dashed ? 'border-edge border-[1.5px] border-dashed' : 'bg-surface-2'} {done ? 'text-on-done' : off ? 'text-ink-3 opacity-60' : 'text-ink'}" aria-pressed={dashed ? undefined : done} aria-label={label} onclick={() => { here = !done; if (!done && !dashed) haptic('done'); ontick(); }} data-testid={testid}>
    <i class="fill bg-done absolute inset-0 rounded-full" class:done aria-hidden="true"></i>
    {#if done}
      <svg viewBox="0 0 28 28" class="relative size-9" fill="none" stroke="currentColor" aria-hidden="true"><path d="M8.2 14.4l4 4 7.6-8" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" pathLength="1" class:draw={here} /></svg>
      {#if here}<i class="ring border-done absolute inset-0 rounded-full border-2" aria-hidden="true"></i>{/if}
    {:else}<span class="relative"><Icon size={22} strokeWidth={1.9} /></span>{/if}
  </button>
  <button type="button" class="text-caption num -mt-0.5 -mb-3 min-h-11 max-w-full min-w-11 truncate px-0.5 pt-1.5 pb-5 active:opacity-60 {done ? 'text-ink font-medium' : 'text-ink-2'}" aria-label={what} onclick={onmore} data-testid={more}><span data-land={land || undefined} class="inline-block">{name}</span></button>
</div>

<style>
  .fill { scale: 0; transition: scale var(--d-settle) var(--ease-out); }
  .fill.done { scale: 1; transition: scale var(--d-pop) var(--spring-pop); }
  .draw { stroke-dasharray: 1; animation: draw 260ms 140ms var(--ease-out) backwards; }
  .ring { animation: ring 620ms var(--ease-out) forwards; }
  @keyframes draw { from { stroke-dashoffset: 1; } }
  @keyframes ring { from { scale: 1; opacity: 0.8; } to { scale: 1.6; opacity: 0; } }
</style>
