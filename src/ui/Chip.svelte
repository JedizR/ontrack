<!-- A chip: a small choice. Picked is ink. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { haptic } from './haptics';

  let { selected, onclick, children, testid }: { selected?: boolean; onclick: () => void; children: Snippet; testid?: string } = $props();
</script>

<button type="button" class="press text-callout inline-flex min-h-11 flex-none items-center rounded-full px-4 font-medium whitespace-nowrap {selected ? 'bg-ink text-canvas' : 'bg-surface-2 active:bg-surface-3'}" aria-pressed={selected} onclick={() => { if (selected !== undefined) haptic(); onclick(); }} data-testid={testid}>{@render children()}</button>
