<!-- What a box is about, why it matters, and at most one thing to do. -->
<script lang="ts">
  import type { Snippet } from 'svelte';

  let { eyebrow, title, line, action, level = 2, class: cls = '' }: { eyebrow?: string; title: string; line?: string; action?: Snippet; level?: 2 | 3; class?: string } = $props();
</script>

<div class={cls}>
  <svelte:element this={`h${level}`}>
    {#if eyebrow}<span class="text-callout text-ink-2 mb-0.5 block">{eyebrow}<span class="sr-only">{', '}</span></span>{/if}
    <span class="text-subhead num block text-balance">{title}</span>
  </svelte:element>
  {#if line}<p class="text-callout text-ink-2 mt-1">{line}</p>{/if}
  {#if action}<div class="mt-4">{@render action()}</div>{/if}
</div>
