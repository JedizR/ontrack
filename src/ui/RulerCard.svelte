<!-- One number on a ruler, on a card of its own. Mounted once; opened with picker.ask(). -->
<script lang="ts">
  import { untrack } from 'svelte';
  import Floating from './Floating.svelte';
  import Button from './Button.svelte';
  import Ruler, { taken } from './Ruler.svelte';
  import { picker } from './picker.svelte';
  import { haptic } from './haptics';
  import * as t from '$words';

  const o = $derived(picker.opts);
  let value = $state(0);
  let clamped = $state<number | null>(null); // a typed value brought inside the range, while its message shows
  $effect(() => { const op = picker.opts; untrack(() => { value = op?.value ?? 0; clamped = null; }); });
</script>

<Floating bind:open={() => picker.open, (v) => { if (!v) picker.finish(null); }} title={o?.title ?? ''} testid="picker">
  {#if o}
    <p class="text-callout text-ink-2 min-h-[1lh]" role={clamped !== null ? 'alert' : undefined} data-testid="picker-hint">{clamped !== null && o.range ? o.range(clamped) : (typeof o.hint === 'function' ? o.hint(value) : (o.hint ?? ''))}</p>
    <div class="mt-2"><Ruler bind:value min={o.min} max={o.max} step={o.step} decimals={o.decimals} unit={o.unit} label={o.title} testid="picker-ruler" onchange={() => (clamped = null)} onclamp={(v) => (clamped = v)} {...o.ruler} /></div>
  {/if}
  {#snippet footer()}
    <Button variant="primary" size="lg" full onclick={() => { if (!taken()) return; haptic(); picker.finish(value); }} data-testid="picker-save">{o?.saveLabel ? o.saveLabel(value) : t.picker.save}</Button>
    {#if o?.clearable}<Button variant="plain" full class="mt-1" onclick={() => picker.finish(0)} data-testid="picker-clear">{t.picker.clear}</Button>{/if}
  {/snippet}
</Floating>
