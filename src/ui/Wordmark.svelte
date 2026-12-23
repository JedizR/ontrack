<!-- The name, with the mark as its O. As large as the words around it, in their colour. -->
<script lang="ts">
  import mark from '../../design/brand/mark.svg?raw';
  import * as t from '$words';

  let { class: cls = '' }: { class?: string } = $props();
</script>

<span class="inline-flex items-center font-medium tracking-tight {cls}" role="img" aria-label={t.app.name}>
  <span class="[&>svg]:-mx-[0.3em] [&>svg]:size-[1.8em]" aria-hidden="true">{@html mark}</span><span aria-hidden="true">{t.app.name.slice(1)}</span>
</span>
