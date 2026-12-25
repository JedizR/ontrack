<!-- A row: a picture or an icon, a name, one line about it, a number. Rows are apart by space, not by lines. What leads
     stands in 48 px, so its middle is on the axis and the words start on the text line (docs/DESIGN.md, Alignment).
     With onclick the whole row is the button. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';

  let { title, caption, value, unit, leading, trailing, onclick, testid, wrap = false, chevron = false }: {
    title: string;
    caption?: string | Snippet;
    /** the number, already formatted, and its unit set smaller */
    value?: string;
    unit?: string;
    leading?: Snippet;
    /** a control instead of a number */
    trailing?: Snippet;
    onclick?: () => void;
    testid?: string;
    /** the trailing control may drop under the words at large text */
    wrap?: boolean;
    chevron?: boolean;
  } = $props();
</script>

{#snippet body()}
  {#if leading}<div class="size-12 flex-none overflow-hidden rounded-full">{@render leading()}</div>{/if}
  <div class="flex min-h-15 min-w-0 flex-1 items-center gap-3 py-2 {wrap ? 'flex-wrap justify-end gap-y-1' : ''}">
    <div class="min-w-0 flex-1 text-left {wrap ? 'basis-[5.5em]' : ''}">
      <div class="text-body line-clamp-2 leading-[1.3] font-medium">{title}</div>
      {#if caption}<div class="text-callout text-ink-2 mt-0.5">{#if typeof caption === 'function'}{@render caption()}{:else}{caption}{/if}</div>{/if}
    </div>
    {#if value !== undefined}<div class="text-body num flex-none font-medium">{value}{#if unit}<span class="text-caption text-ink-3 font-normal">{' '}{unit}</span>{/if}</div>{/if}
    {@render trailing?.()}
    {#if chevron}<ChevronRight class="text-ink-3 -mr-1 flex-none" size={20} strokeWidth={2} aria-hidden="true" />{/if}
  </div>
{/snippet}

{#if onclick}
  <button type="button" class="active:bg-surface-2 -mx-3 flex w-[calc(100%+1.5rem)] items-center gap-3 rounded-md px-3 transition-colors duration-[var(--d-press)]" {onclick} data-testid={testid}>{@render body()}</button>
{:else}
  <div class="flex items-center gap-3" data-testid={testid}>{@render body()}</div>
{/if}
