<!-- Done, in one tap: an open circle fills green and its check draws itself. Tapped again, it opens. -->
<script lang="ts">
  import { haptic } from './haptics';

  let { done, label, onclick, disabled = false, testid }: { done: boolean; label: string; onclick: () => void; disabled?: boolean; testid?: string } = $props();
  let here = $state(false); // only a tap here celebrates, never a day already done
</script>

<button type="button" class="press relative grid size-11 flex-none place-items-center disabled:pointer-events-none" aria-pressed={done} aria-label={label} {disabled} onclick={() => { here = !done; if (!done) haptic('done'); onclick(); }} data-testid={testid}>
  <svg viewBox="0 0 28 28" class="size-7 overflow-visible" fill="none" aria-hidden="true">
    <circle cx="14" cy="14" r="13" stroke="var(--edge)" stroke-width="1.75" />
    <circle cx="14" cy="14" r="14" fill="var(--done)" class="fill" class:done />
    {#if done}
      <path d="M8.2 14.4l4 4 7.6-8" stroke="var(--on-done)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" pathLength="1" class:draw={here} />
      {#if here}<circle cx="14" cy="14" r="14" stroke="var(--done)" stroke-width="2" class="ring" />{/if}
    {/if}
  </svg>
</button>

<style>
  .fill { transform-origin: center; scale: 0; transition: scale var(--d-settle) var(--ease-out); }
  .fill.done { scale: 1; transition: scale var(--d-pop) var(--spring-pop); }
  .draw { stroke-dasharray: 1; animation: draw 260ms 140ms var(--ease-out) backwards; }
  .ring { transform-origin: center; animation: ring 620ms var(--ease-out) forwards; }
  @keyframes draw { from { stroke-dashoffset: 1; } }
  @keyframes ring { from { scale: 1; opacity: 0.8; } to { scale: 1.9; opacity: 0; } }
</style>
