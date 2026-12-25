<!-- A camera inside a card, for a pack: its nutrition label by the shutter or from the phone's photos and, with `oncode`,
     its barcode by itself or typed. -->
<script lang="ts">
  import Zap from '@lucide/svelte/icons/zap';
  import ZapOff from '@lucide/svelte/icons/zap-off';
  import Flower from '@lucide/svelte/icons/flower-2';
  import Button from '$ui/Button.svelte';
  import { productCode } from '$data/barcode';
  import * as t from '$words';
  import Viewfinder from './Viewfinder.svelte';
  import { Lens } from './lens.svelte';

  let { oncode, onphoto }: { oncode?: (code: string) => void; onphoto: (file: Blob) => void } = $props();

  // svelte-ignore state_referenced_locally
  const lens = new Lens(oncode ?? null, true);
  let input = $state<HTMLInputElement>();
  let typing = $state(false), typed = $state(''), wrong = $state(false);
  const round = 'press absolute grid size-11 place-items-center rounded-full bg-black/35 text-snow';

  async function shoot() {
    const frame = await lens.snap();
    if (frame) onphoto(frame);
  }
  function picked() {
    const file = input?.files?.[0];
    if (input) input.value = '';
    if (file) onphoto(file);
  }
  function find(e: SubmitEvent) {
    e.preventDefault();
    const code = productCode(typed.replace(/\s/g, ''));
    wrong = !code;
    if (code) oncode?.(code);
  }
</script>

<input bind:this={input} type="file" accept="image/*" hidden onchange={picked} data-testid="capture-input" />

<div class="flex flex-col gap-3" data-testid="capture">
  <div class="relative">
    <Viewfinder {lens} zoom class="w-full rounded-lg {lens.problem ? 'h-36' : 'h-[min(360px,42svh)]'}" />
    {#if lens.live && lens.torch !== null}<button type="button" class="{round} top-2 right-2" aria-label={lens.torch ? t.scan.lightOff : t.scan.lightOn} aria-pressed={lens.torch} onclick={() => lens.light()} data-testid="scanner-light">{#if lens.torch}<Zap size={20} fill="currentColor" />{:else}<ZapOff size={20} />{/if}</button>{/if}
    {#if lens.live && lens.macroId}<button type="button" class="{round} top-2 left-2" aria-label={lens.macro ? t.scan.macroOff : t.scan.macroOn} aria-pressed={lens.macro} onclick={() => lens.toggleMacro()} data-testid="scanner-macro"><Flower size={20} /></button>{/if}
  </div>
  {#if !lens.problem}<p class="text-callout text-ink-2 text-center">{oncode ? t.scan.holdEither : t.scan.holdLabel}</p>{/if}

  {#if lens.problem}
    <Button variant="primary" size="lg" full onclick={() => input?.click()} data-testid="capture-photos">{t.scan.photo}</Button>
    {#if lens.problem === 'busy'}<Button full onclick={() => lens.start()} data-testid="scanner-retry">{t.scan.retry}</Button>{/if}
  {:else}
    <Button variant="primary" size="lg" full disabled={!lens.live} onclick={shoot} data-testid="scanner-shutter">{t.scan.shutter}</Button>
    <Button variant="plain" size="sm" class="self-center" onclick={() => input?.click()} data-testid="capture-photos">{t.add.library}</Button>
  {/if}

  {#if oncode}
    {#if typing || lens.problem}
      <form class="flex items-center gap-2" onsubmit={find}>
        <input type="text" inputmode="numeric" maxlength="20" autocomplete="off" aria-label={t.scan.field} placeholder={t.scan.field} bind:value={typed} class="field num" data-testid="barcode-field" />
        <Button type="submit" disabled={!typed.trim()} data-testid="barcode-find">{t.scan.find}</Button>
      </form>
      <p class="text-callout text-alert empty:hidden" role="alert" data-testid="barcode-wrong">{wrong ? t.scan.badCode : ''}</p>
    {:else}
      <Button variant="plain" size="sm" class="self-center" onclick={() => (typing = true)} data-testid="scanner-type">{t.scan.typeIt}</Button>
    {/if}
  {/if}
</div>
