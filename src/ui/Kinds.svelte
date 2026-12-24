<!-- Six kinds of movement, one picked: a drawing each, with the dot behind the picked one. -->
<script lang="ts" generics="T extends string">
  import type { Component } from 'svelte';
  import { dot } from './dot';
  import { haptic } from './haptics';

  let { value, options, label, onpick, testid, prefix }: { value: T; options: { value: T; label: string; icon: Component<{ size?: number; strokeWidth?: number }> }[]; label: string; onpick: (v: T) => void; testid?: string; /** each one's test id */ prefix: string } = $props();
</script>

<div class="short:gap-y-1.5 grid grid-cols-3 gap-y-3" role="radiogroup" aria-label={label} data-testid={testid} {@attach dot('behind')}>
  {#each options as { value: v, label: name, icon: Icon } (v)}
    {@const on = v === value}
    <button type="button" role="radio" aria-checked={on} class="relative grid min-w-0 justify-items-center gap-1 active:opacity-60" onclick={() => { if (!on) { haptic(); onpick(v); } }} data-testid="{prefix}-{v}">
      <span class="grid size-14 place-items-center rounded-full transition-colors duration-[var(--d-settle)] {on ? 'text-canvas' : ''}" data-dot><Icon size={24} strokeWidth={1.9} /></span>
      <span class="text-callout transition-colors duration-[var(--d-settle)] {on ? 'font-medium' : 'text-ink-2'}">{name}</span>
    </button>
  {/each}
</div>
