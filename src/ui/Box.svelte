<!-- One thing the page has to say, set apart by a hairline and space. Grey is only ever for what can be touched, so this has none.
     A `list` has no hairline either, only its rows. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  let { list = false, class: cls = '', children, ...rest }: HTMLAttributes<HTMLElement> & { list?: boolean; children: Snippet } = $props();
</script>

<section class="{list ? '' : 'border-line border-t pt-5'} {cls}" {...rest}>{@render children()}</section>
