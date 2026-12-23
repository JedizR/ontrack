<!-- A title that opens what is behind it. Closed until asked. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import { collapse } from './haptics';

  let { title, line, open = $bindable(false), testid, class: cls = '', children }: { title: string; line?: string; open?: boolean; testid?: string; class?: string; children: Snippet } = $props();
  const id = $props.id();
</script>

<div class={cls} data-testid={testid} data-open={open}>
  <button type="button" class="active:bg-surface-2 -mx-3 flex min-h-[var(--tap)] w-[calc(100%+1.5rem)] items-center gap-3 rounded-md px-3 py-3 text-left transition-colors duration-[var(--d-press)]" aria-expanded={open} aria-controls={id} onclick={() => (open = !open)}>
    <span class="min-w-0 flex-1"><span class="text-subhead block">{title}</span>{#if line}<span class="text-callout text-ink-2 mt-0.5 block">{line}</span>{/if}</span>
    <ChevronDown class="text-ink-3 flex-none transition-transform duration-[var(--d-settle)] {open ? 'rotate-180' : ''}" size={20} strokeWidth={2} aria-hidden="true" />
  </button>
  {#if open}<div {id} in:collapse out:collapse={{ leave: true }}><div class="pt-2 pb-1">{@render children()}</div></div>{/if}
</div>
