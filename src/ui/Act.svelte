<!-- One of a few things to do beside the main one: a round grey button with its word under it. `pressed` when it is on.
     `over`: a picker of the phone's own (a select, a file) that lies on it and takes the tap. -->
<script lang="ts">
  import type { Snippet } from 'svelte';

  let { label, long = label, pressed, onclick, over, danger = false, disabled = false, testid, children }: {
    label: string;
    /** what is read out, when the word alone does not say it */
    long?: string;
    pressed?: boolean;
    onclick?: () => void;
    over?: Snippet;
    danger?: boolean;
    disabled?: boolean;
    testid?: string;
    /** the icon */
    children: Snippet;
  } = $props();
  const cls = 'group relative flex w-full min-w-0 flex-col items-center gap-1.5 disabled:opacity-40';
</script>

{#snippet face()}
  <span class="grid size-13 place-items-center rounded-full transition-[scale,background-color,color] duration-[var(--d-press)] group-active:scale-90 group-has-focus-visible:ring-2 group-has-focus-visible:ring-ink {pressed ? 'bg-ink text-canvas' : danger ? 'bg-surface-2 text-alert' : 'bg-surface-2 text-ink group-active:bg-surface-3'}">{@render children()}</span>
  <span class="text-caption max-w-full text-center font-medium break-words {danger ? 'text-alert' : 'text-ink-2'}" aria-hidden="true">{label}</span>
{/snippet}

{#if over}<label class={cls}>{@render face()}{@render over()}</label>
{:else}<button type="button" class={cls} {disabled} aria-label={long} aria-pressed={pressed} {onclick} data-testid={testid}>{@render face()}</button>{/if}
