<!-- A plate with nothing to show: food that was written, not photographed. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  let { children }: { /** what lies on it */ children?: Snippet } = $props();
</script>

<span class="border-line-strong text-ink-2 grid size-full place-items-center rounded-full border" aria-hidden="true"><i class="border-line-strong grid size-[66%] place-items-center rounded-full border">{@render children?.()}</i></span>
