<!-- A dot beside you, only when there is something to say about saving: breathing while it saves, hollow offline, the
     alert when it needs you. A tap says it in words. -->
<script lang="ts" module>
  export type SyncState = 'idle' | 'syncing' | 'offline' | 'attention';
</script>
<script lang="ts">
  import { toast } from './toast.svelte';
  import * as t from '$words';

  let { state }: { state: SyncState } = $props();
  const DOT = { syncing: 'bg-ink-3 animate-breathe', offline: 'border-ink-2 border-[1.5px]', attention: 'bg-alert' };
</script>

{#if state !== 'idle'}
  <button type="button" class="-mr-2 grid size-11 flex-none place-items-center rounded-full" aria-label={t.sync[state]} data-testid="sync-mark" data-state={state} onclick={() => toast(t.sync[state])}><span class="size-2 rounded-full {DOT[state]}"></span></button>
{/if}
