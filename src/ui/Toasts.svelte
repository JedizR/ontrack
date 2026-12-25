<!-- What just happened, in one line and near the thumb: a pill that comes out from behind the dock. While a card is up, where the
     cross stands, it speaks from the top. -->
<script lang="ts">
  import { fly } from 'svelte/transition';
  import { dismiss, toasts } from './toast.svelte';
  import { dur } from './haptics';
  import { spring, stack } from './stage.svelte';

  const low = $derived(!stack.open);
</script>

<div class="pointer-events-none fixed inset-x-0 z-[70] {low ? 'bottom-[calc(max(env(safe-area-inset-bottom),8px)+var(--dock-h)+14px)]' : 'top-[calc(env(safe-area-inset-top)+8px)]'} mx-auto grid max-w-[480px] grid-cols-[minmax(0,1fr)] justify-items-center px-4" role="status" aria-live="polite">
  {#key toasts.now?.id}
    {#if toasts.now}
      {@const now = toasts.now}
      <div class="bg-ink text-canvas shadow-float pointer-events-auto flex min-h-12 max-w-full items-center rounded-[24px] py-1.5 pl-5 {now.action ? 'pr-1.5' : 'pr-5'}" style="grid-area: 1/1" in:fly|global={{ y: low ? 40 : -40, duration: dur('--d-move'), easing: spring }} out:fly|global={{ y: low ? 24 : -24, duration: dur('--d-leave') }} data-testid="toast">
        <p class="text-callout min-w-0 text-balance font-medium">{now.text}</p>
        {#if now.action}<button type="button" class="press reach text-callout ml-3 min-h-9 flex-none rounded-full bg-[color-mix(in_srgb,var(--canvas)_18%,transparent)] px-4 font-medium" onclick={() => { now.action?.onClick(); dismiss(now.id); }} data-testid="toast-action">{now.action.label}</button>{/if}
      </div>
    {/if}
  {/key}
</div>
