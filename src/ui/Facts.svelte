<!-- Two or more facts on one line, apart by a hairline. Heard with a comma between them. -->
<script lang="ts">
  import type { Snippet } from 'svelte';

  let { facts, class: cls = '' }: { /** empty and false ones are skipped */ facts: (string | Snippet | false | null | undefined)[]; class?: string } = $props();
  const shown = $derived(facts.filter((f): f is string | Snippet => !!f));
</script>

<!-- each fact carries its hairline on its left, pulled past a clipped edge: a wrapped line never starts or ends with one -->
<span class="{cls} inline-flex overflow-clip"><span class="-ml-4 inline-flex flex-wrap items-center">
  {#each shown as f, i (i)}<span class="before:bg-line-strong relative ml-2 pl-2 before:absolute before:top-1/2 before:left-0 before:h-[0.9em] before:w-px before:-translate-y-1/2">{#if i}<span class="sr-only">{', '}</span>{/if}{#if typeof f === 'string'}{f}{:else}{@render f()}{/if}</span>{/each}
</span></span>
