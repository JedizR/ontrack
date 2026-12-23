<!-- Every badge: the earned ones solid, the next one filling, the later ones faint. -->
<script lang="ts">
  import Floating from '$ui/Floating.svelte';
  import Medal from '$ui/Medal.svelte';
  import type { badges } from '$core/badges';
  import * as t from '$words';

  let { open = $bindable(false), kept }: { open?: boolean; kept: ReturnType<typeof badges> } = $props();
</script>

<Floating bind:open title={t.progress.kept(kept.days)} testid="badges-sheet">
  <p class="text-callout text-ink-2">{t.progress.keptLine}</p>
  <ul class="mt-5 grid grid-cols-3 gap-x-2 gap-y-5">
    {#each kept.all as b (b.id)}
      <li class="flex flex-col items-center gap-2" data-testid="badge" data-earned={b.earned || undefined}>
        <Medal id={b.id} earned={b.earned} part={b.id === kept.next ? kept.days / b.need : 0} />
        <span class="text-caption {b.earned ? '' : 'text-ink-3'}">{t.progress.badge(b.id)}<span class="sr-only">{', '}{b.earned ? t.progress.earned : t.progress.notYet}</span></span>
      </li>
    {/each}
  </ul>
</Floating>
