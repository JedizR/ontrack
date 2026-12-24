<!-- Two to four answers on a line, one always picked: the dot runs to it. A radio group, with arrow keys. -->
<script lang="ts" generics="T extends string | number">
  import { dot } from './dot';
  import { haptic } from './haptics';

  let { value = $bindable(), options, label, onchange }: { value: T; options: { value: T; label: string; short?: string }[]; label: string; onchange?: (v: T) => void } = $props();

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

<div class="@container relative grid auto-cols-fr grid-flow-col" role="radiogroup" aria-label={label} {@attach dot()}>
  <span class="bg-track absolute bottom-2.5 h-0.5 rounded-full" style="inset-inline: {50 / options.length}%" aria-hidden="true"></span>
  {#each options as o, i (o.value)}
    {@const on = value === o.value}
    <button type="button" role="radio" aria-checked={on} tabindex={on ? 0 : -1} class="text-body relative min-h-13 min-w-0 px-1 pb-4 font-medium transition-colors duration-[var(--d-settle)] {on ? 'text-ink' : 'text-ink-3'}" onclick={() => pick(o.value)} onkeydown={(e) => key(e, i)} aria-label={o.short ? o.label : undefined}>
      <!-- with the largest text a word of eight letters still stands whole -->
      <span class="block truncate" style="font-size: min(var(--text-body), calc((100cqi / {options.length} - 8px) / 4.4))">{o.short ?? o.label}</span>
      <i class="bg-line-strong absolute bottom-2 left-1/2 -ml-[3px] size-1.5 rounded-full" data-dot aria-hidden="true"></i>
    </button>
  {/each}
</div>
