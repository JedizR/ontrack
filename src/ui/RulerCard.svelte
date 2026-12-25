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
  let asked = $state<number | null>(null);   // the odd value that has been asked about
  let since = 0;                             // when: the second tap of a double one is not an answer
  const odd = $derived(asked === value ? o?.odd?.(value) : null);
  $effect(() => { const op = picker.opts; untrack(() => { value = op?.value ?? 0; clamped = asked = null; }); });
  function save() {
    if (!taken() || (odd && performance.now() - since < 500)) return;
    haptic();
    if (!odd && o?.odd?.(value)) [asked, since] = [value, performance.now()];
    else picker.finish(value);
  }
</script>

<Floating bind:open={() => picker.open, (v) => { if (!v) picker.finish(null); }} title={o?.title ?? ''} testid="picker">
  {#if o}
    <p class="text-callout text-ink-2 min-h-[1lh]" role={clamped !== null || odd ? 'alert' : undefined} data-testid="picker-hint">{clamped !== null && o.range ? o.range(clamped) : odd ? odd.ask : (typeof o.hint === 'function' ? o.hint(value) : (o.hint ?? ''))}</p>
    <div class="mt-2"><Ruler bind:value min={o.min} max={o.max} step={o.step} decimals={o.decimals} unit={o.unit} label={o.title} testid="picker-ruler" onchange={() => (clamped = null)} onclamp={(v) => (clamped = v)} {...o.ruler} /></div>
  {/if}
  {#snippet footer()}
    <Button variant="primary" size="lg" full onclick={save} data-testid="picker-save">{odd ? odd.yes : o?.saveLabel ? o.saveLabel(value) : t.picker.save}</Button>
    {#if o?.clearable}<Button variant="plain" full class="mt-1" onclick={() => picker.finish(0)} data-testid="picker-clear">{t.picker.clear}</Button>{/if}
  {/snippet}
</Floating>
