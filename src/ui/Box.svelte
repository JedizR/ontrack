<!-- A box: the touch grey, holding one thing the page has to say. Never a box in a box: what sits inside is white.
     A `list` has no box at all, only its rows on the page. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  let { list = false, class: cls = '', children, ...rest }: HTMLAttributes<HTMLElement> & { list?: boolean; children: Snippet } = $props();
</script>

<section class="{list ? '' : 'bg-surface-2 rounded-lg p-5 [&_.bg-surface-2]:bg-canvas'} {cls}" {...rest}>{@render children()}</section>
