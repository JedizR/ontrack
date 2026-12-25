<!-- The place of a photo that was never taken: a plain round plate with what lay on it. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  let { children }: { /** what lies on it */ children?: Snippet } = $props();
</script>

<span class="bg-surface-2 text-ink-2 grid size-full place-items-center rounded-full" aria-hidden="true">{@render children?.()}</span>
