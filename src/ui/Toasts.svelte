<!-- The toast: a pill just over the dock, near the thumb. It stays above every card and answers over them. -->
<script lang="ts">
  import { fly } from 'svelte/transition';
  import { dismiss, toasts } from './toast.svelte';
  import { dur } from './haptics';
  import { spring } from './stage.svelte';
</script>

<div class="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+8px)] z-[70] mx-auto grid max-w-[480px] justify-items-center px-4" role="status" aria-live="polite">
  {#key toasts.now?.id}
    {#if toasts.now}
      {@const now = toasts.now}
      <div class="bg-ink text-canvas shadow-float pointer-events-auto flex min-h-12 max-w-full items-center rounded-full pl-5 {now.action ? 'pr-1.5' : 'pr-5'}" style="grid-area: 1/1" in:fly|global={{ y: -24, duration: dur('--d-move'), easing: spring }} out:fly|global={{ y: -16, duration: dur('--d-leave') }} data-testid="toast">
        <p class="text-callout min-w-0 truncate font-medium">{now.text}</p>
        {#if now.action}<button type="button" class="press reach text-callout ml-3 min-h-9 flex-none rounded-full bg-[color-mix(in_srgb,var(--canvas)_18%,transparent)] px-4 font-medium" onclick={() => { now.action?.onClick(); dismiss(now.id); }} data-testid="toast-action">{now.action.label}</button>{/if}
      </div>
    {/if}
  {/key}
</div>
