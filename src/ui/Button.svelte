<!-- A button says what it does with a verb. One ink pill a view; grey for a second thing; words alone for a third.
     `lg` is the main action, `md` beside it, `sm` inside a row (36 on screen, 44 to the finger). -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  let { variant = 'neutral', size = 'md', full = false, type = 'button', class: cls = '', children, ...rest }: HTMLButtonAttributes & {
    variant?: 'primary' | 'neutral' | 'plain' | 'danger';
    size?: 'lg' | 'md' | 'sm';
    full?: boolean;
    children: Snippet;
  } = $props();

  // aria-disabled still answers a tap (it says what is missing); disabled does not
  const LOOK = {
    primary: 'bg-action text-on-action group-active:bg-action-press group-disabled:bg-surface-3 group-disabled:text-ink-3 group-aria-disabled:bg-surface-3 group-aria-disabled:text-ink-3',
    neutral: 'bg-surface-2 text-ink group-active:bg-surface-3 group-disabled:opacity-40',
    plain: 'text-ink-2 group-active:bg-surface-2 group-disabled:opacity-40',
    danger: 'text-alert group-active:bg-alert-soft group-disabled:opacity-40',
  };
  const SIZE = { lg: 'min-h-14 px-7 text-body', md: 'min-h-12 px-5 text-callout', sm: 'min-h-9 px-4 text-callout' };
</script>

<button {type} class="group inline-grid min-h-[var(--tap)] flex-none place-items-center disabled:pointer-events-none {full ? 'w-full' : ''} {cls}" {...rest}>
  <span class="inline-flex items-center justify-center gap-2 rounded-full py-1.5 font-medium transition-[scale,background-color,color] duration-[var(--d-press)] group-active:scale-[0.97] {full ? 'w-full text-center text-balance' : 'whitespace-nowrap'} {LOOK[variant]} {SIZE[size]}">{@render children()}</span>
</button>
