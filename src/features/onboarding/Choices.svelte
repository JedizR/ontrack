<!-- Big quiet tiles, one after another. A tap selects and never moves on. `many` ticks any of them; `grid` sets short ones four across. -->
<script lang="ts" module>
  import type { Component } from 'svelte';
  export type Icon = Component<{ size?: number; strokeWidth?: number }>;
  export type Option = { id: string; title: string; line?: string; icon?: Icon; on: boolean; pick: () => void };
</script>

<script lang="ts">
  import Check from '@lucide/svelte/icons/check';
  import { haptic } from '$ui/haptics';

  let { options, label, many = false, grid = false }: { options: Option[]; label: string; many?: boolean; grid?: boolean } = $props();
</script>

<div class="gap-2 {grid ? 'grid grid-cols-4' : 'flex flex-col'}" role={many ? 'group' : 'radiogroup'} aria-label={label}>
  {#each options as o, i (o.id)}
    <button
      type="button"
      role={many ? 'checkbox' : 'radio'}
      aria-checked={o.on}
      class="slide flex min-h-16 items-center gap-4 rounded-md px-5 py-2.5 text-left transition-[scale,background-color,color] duration-[var(--d-press)] active:scale-[0.97] short:min-h-14 short:py-1.5 {grid ? 'justify-center px-1! text-center' : ''} {o.on ? 'bg-ink text-canvas' : 'bg-surface-2 active:bg-surface-3'}"
      style="--i: {i + 2}"
      onclick={() => { haptic(); o.pick(); }}
      data-testid={o.id}
    >
      {#if o.icon}<o.icon size={22} strokeWidth={1.9} />{/if}
      <span class="min-w-0 {grid ? 'num' : 'flex-1'}">
        <span class="block font-medium {grid && o.title.length < 2 ? 'text-heading' : grid ? 'text-callout' : 'text-body'}">{o.title}</span>
        {#if o.line}<span class="text-callout block {o.on ? '' : 'text-ink-2'}">{o.line}</span>{/if}
      </span>
      {#if many}<span class="grid size-6 flex-none place-items-center rounded-xs {o.on ? 'bg-canvas text-ink' : 'border-edge border-[1.75px]'}" aria-hidden="true">{#if o.on}<Check size={16} strokeWidth={2.75} />{/if}</span>{/if}
    </button>
  {/each}
</div>
