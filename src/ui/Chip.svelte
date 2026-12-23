<!-- One word in a row of them. With `selected` it is a choice: words only, and the group's dot sits under the picked one
     (`{@attach dot()}` on the group). Without it, it does something, so it is a grey button. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { haptic } from './haptics';

  let { selected, onclick, children, testid }: { selected?: boolean; onclick: () => void; children: Snippet; testid?: string } = $props();
  const pick = $derived(selected !== undefined);
</script>

<button type="button" class="press inline-flex min-h-11 flex-none items-center font-medium whitespace-nowrap {pick ? `text-body relative px-3 pb-2 transition-colors duration-[var(--d-settle)] ${selected ? 'text-ink' : 'text-ink-3'}` : 'bg-surface-2 active:bg-surface-3 text-callout rounded-full px-4'}" aria-pressed={selected} onclick={() => { if (pick) haptic(); onclick(); }} data-testid={testid}>{@render children()}{#if pick}<i class="absolute bottom-1 left-1/2 -ml-[3px] size-1.5" data-dot aria-hidden="true"></i>{/if}</button>
