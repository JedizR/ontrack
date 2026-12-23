<!-- A few choices as rows, a check on the picked one: a radio group. A tap picks; nothing moves on by itself. -->
<script lang="ts" generics="T extends string | number">
  import Check from '@lucide/svelte/icons/check';
  import { haptic } from '$ui/haptics';

  let { value, options, label, onchange, testid }: { value: T; options: readonly { value: T; label: string; caption?: string }[]; label: string; onchange: (v: T) => void; testid?: string } = $props();
</script>

<div role="radiogroup" aria-label={label} data-testid={testid}>
  {#each options as o (o.value)}
    {@const on = o.value === value}
    <button type="button" role="radio" aria-checked={on} class="active:bg-surface-2 -mx-3 flex min-h-13 w-[calc(100%+1.5rem)] items-center gap-3 rounded-md px-3 py-2 text-left" onclick={() => { if (!on) { haptic(); onchange(o.value); } }}>
      <span class="min-w-0 flex-1">
        <span class="text-body block font-medium">{o.label}</span>
        {#if o.caption}<span class="text-callout text-ink-2 block">{o.caption}</span>{/if}
      </span>
      <Check class="flex-none {on ? '' : 'invisible'}" size={22} strokeWidth={2} aria-hidden="true" />
    </button>
  {/each}
</div>
