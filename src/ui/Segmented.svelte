<!-- Two to four choices, one always picked: an ink pill slides to it. A radio group, with arrow keys. -->
<script lang="ts" generics="T extends string | number">
  import { haptic } from './haptics';

  let { value = $bindable(), options, label, onchange }: { value: T; options: { value: T; label: string; short?: string }[]; label: string; onchange?: (v: T) => void } = $props();
  const at = $derived(options.findIndex((o) => o.value === value));

  function pick(v: T) {
    if (v === value) return;
    haptic();
    value = v;
    onchange?.(v);
  }
  function key(e: KeyboardEvent, i: number) {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (i + d + options.length) % options.length;
    pick(options[n].value);
    ((e.currentTarget as HTMLElement).parentElement?.querySelectorAll('button')[n])?.focus();
  }
</script>

<div class="bg-surface-2 relative grid auto-cols-fr grid-flow-col rounded-full p-1" role="radiogroup" aria-label={label}>
  {#if at >= 0}<span class="bg-ink absolute inset-y-1 left-1 rounded-full transition-transform duration-[var(--d-move)] ease-[var(--spring)]" style="width: calc((100% - 8px) / {options.length}); transform: translateX({at * 100}%)" aria-hidden="true"></span>{/if}
  {#each options as o, i (o.value)}
    {@const on = value === o.value}
    <button type="button" role="radio" aria-checked={on} tabindex={on ? 0 : -1} class="text-callout relative min-h-[var(--tap)] min-w-0 truncate rounded-full px-2 font-medium transition-colors duration-[var(--d-press)] {on ? 'text-canvas' : 'text-ink-2'}" onclick={() => pick(o.value)} onkeydown={(e) => key(e, i)} aria-label={o.short ? o.label : undefined}>{o.short ?? o.label}</button>
  {/each}
</div>
