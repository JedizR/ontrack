<!-- On or off, at once: the dot crosses the track and fills it. -->
<script lang="ts">
  import { haptic } from './haptics';

  let { checked = $bindable(false), label, onchange, testid }: { checked: boolean; label: string; onchange?: (v: boolean) => void; testid?: string } = $props();
</script>

<button type="button" role="switch" aria-checked={checked} aria-label={label} class="press grid h-11 flex-none place-items-center" onclick={() => { haptic(); checked = !checked; onchange?.(checked); }} data-testid={testid}>
  <span class="border-edge relative block h-[30px] w-[50px] rounded-full border-2">
    <span class="bg-ink absolute -inset-0.5 rounded-full transition-opacity duration-[var(--d-settle)] {checked ? '' : 'opacity-0'}"></span>
    <span class="absolute top-[3px] left-[3px] size-5 rounded-full transition-[translate,scale,background-color] duration-[var(--d-move)] ease-[var(--spring)] {checked ? 'bg-canvas translate-x-5 scale-110' : 'bg-edge scale-75'}"></span>
  </span>
</button>
