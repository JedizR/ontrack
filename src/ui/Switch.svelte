<!-- On or off, at once. On is ink. -->
<script lang="ts">
  import { haptic } from './haptics';

  let { checked = $bindable(false), label, onchange, testid }: { checked: boolean; label: string; onchange?: (v: boolean) => void; testid?: string } = $props();
</script>

<button type="button" role="switch" aria-checked={checked} aria-label={label} class="press grid h-11 flex-none place-items-center" onclick={() => { haptic(); checked = !checked; onchange?.(checked); }} data-testid={testid}>
  <span class="relative block h-[30px] w-[50px] rounded-full transition-colors duration-[var(--d-settle)] {checked ? 'bg-ink' : 'bg-edge'}">
    <span class="bg-canvas absolute top-[3px] left-[3px] size-6 rounded-full transition-transform duration-[var(--d-settle)] ease-[var(--spring)] {checked ? 'translate-x-5' : ''}"></span>
  </span>
</button>
