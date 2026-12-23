<!-- The plus opens straight into the camera. One tap takes the plate; the photo flies to the day and is read there, so
     nobody waits. A barcode is read as it passes. What you eat again and again is one tap, over the shutter. -->
<script lang="ts">
  import { tick } from 'svelte';
  import X from '@lucide/svelte/icons/x';
  import Images from '@lucide/svelte/icons/images';
  import PenLine from '@lucide/svelte/icons/pen-line';
  import History from '@lucide/svelte/icons/history';
  import Zap from '@lucide/svelte/icons/zap';
  import ZapOff from '@lucide/svelte/icons/zap-off';
  import Flower from '@lucide/svelte/icons/flower-2';
  import Footprints from '@lucide/svelte/icons/footprints';
  import Scale from '@lucide/svelte/icons/scale';
  import Floating from '$ui/Floating.svelte';
  import ShakerIcon from '$ui/ShakerIcon.svelte';
  import { cards } from '$ui/cards.svelte';
  import { dot } from '$ui/dot';
  import { view } from '$ui/view.svelte';
  import { fly } from '$ui/fly';
  import { haptic } from '$ui/haptics';
  import { undoToast } from '$ui/toast.svelte';
  import { prefs } from '$data/prefs.svelte';
  import { db } from '$data/store.svelte';
  import { reads } from '$data/reads.svelte';
  import { deleteMeal, logAgain } from '$data/actions';
  import { titleOf, totals, usualMeals } from '$core/day';
  import { stampOn } from '$core/dates';
  import { num } from '$core/format';
  import * as t from '$words';
  import type { Meal } from '$core/records';
  import Viewfinder from './Viewfinder.svelte';
  import { Lens } from './lens.svelte';
  import { weighIn } from './weigh';

  let label = $state(false); // the two things a photo can be of
  $effect(() => { if (cards.add) label = false; }); // it always opens on a meal
  let input = $state<HTMLInputElement>();
  let box = $state<HTMLElement>();
  const lens = new Lens((code) => { cards.add = false; cards.product = { code }; }, true);

  const usual = $derived(cards.add ? usualMeals(db.live('meal'), view.time).slice(0, 8) : []);
  const supplements = $derived([...db.live('supplement')].sort((a, b) => a.data.name.localeCompare(b.data.name)));

  async function take(file: Blob, from?: DOMRect) {
    if (label) { cards.add = false; cards.product = { label: file }; return; }
    const id = crypto.randomUUID();
    if (prefs.tab !== 0) prefs.tab = 0;
    void reads.photo(file, view.date, stampOn(view.date), id);
    await tick();
    const row = () => [...document.querySelectorAll<HTMLElement>(`[data-pic="${id}"]`)].at(-1) ?? null;
    const at = row()?.getBoundingClientRect();
    if (at && !cards.friends) scrollTo({ top: scrollY + at.top - innerHeight / 2 });
    cards.add = false;
    if (from) void fly(reads.pics[id], from, row);
  }
  async function shoot() {
    const from = box?.getBoundingClientRect();
    const frame = await lens.snap();
    if (frame) void take(frame, from);
  }
  function picked() {
    const file = input?.files?.[0];
    if (input) input.value = '';
    if (file) void take(file, box?.getBoundingClientRect());
  }
  function again(m: Meal) {
    haptic();
    const id = logAgain(m, view.date, stampOn(view.date));
    reads.fresh = id;
    cards.add = false;
    undoToast(t.add.logged(titleOf(m)), () => { deleteMeal(id); });
  }
  const go = (open: () => void) => { cards.add = false; open(); };
  const pill = 'press bg-surface-2 active:bg-surface-3 text-callout flex h-11 max-w-60 flex-none items-center gap-2 rounded-full px-4 font-medium';
  const side = 'press group text-caption text-ink-2 grid w-20 justify-items-center gap-1.5';
  const round = 'bg-surface-2 text-ink group-active:bg-surface-3 grid size-13 place-items-center rounded-full';
</script>

<!-- outside the camera, so it is still here when the phone hands the photo back -->
<input bind:this={input} type="file" accept="image/*" hidden onchange={picked} data-testid="photo-input" />

<Floating bind:open={cards.add} title={t.add.title} full bare dark testid="add-card">
  <div class="flex h-full flex-col pb-3">
    <div class="flex h-14 flex-none items-center px-2">
      <button type="button" class="press grid size-11 place-items-center rounded-full" aria-label={t.sheet.close} onclick={() => (cards.add = false)} data-testid="card-close"><X size={24} strokeWidth={2} /></button>
      <div class="flex flex-1 justify-center" role="radiogroup" aria-label={t.scan.modes} {@attach dot()}>
        {#each [false, true] as l (l)}
          <button type="button" role="radio" aria-checked={label === l} class="text-callout relative h-11 px-3.5 pb-2 font-medium transition-colors duration-[var(--d-settle)] {label === l ? 'text-ink' : 'text-ink-3'}" onclick={() => { haptic(); label = l; }} data-testid={l ? 'mode-label' : 'mode-meal'}>{l ? t.scan.modeLabel : t.scan.modeMeal}<i class="absolute bottom-1.5 left-1/2 -ml-[3px] size-1.5" data-dot aria-hidden="true"></i></button>
        {/each}
      </div>
      {#if lens.torch !== null}
        <button type="button" class="press grid size-11 place-items-center rounded-full" aria-label={lens.torch ? t.scan.lightOff : t.scan.lightOn} aria-pressed={lens.torch} onclick={() => lens.light()} data-testid="scanner-light">{#if lens.torch}<Zap size={22} strokeWidth={2} fill="currentColor" />{:else}<ZapOff size={22} strokeWidth={2} />{/if}</button>
      {:else}<span class="size-11"></span>{/if}
    </div>

    <div class="relative mx-2.5 min-h-0 flex-1" bind:this={box}>
      <Viewfinder {lens} zoom class="size-full rounded-lg" />
      {#if lens.live}
        <p class="text-caption text-snow pointer-events-none absolute inset-x-0 top-3 text-center font-medium [text-shadow:0_1px_6px_rgb(0_0_0/0.6)]" data-testid="scanner-hint">{label ? t.scan.holdLabel : reads.left !== null && reads.left <= 2 ? t.review.freeLeft(num(reads.left)) : t.scan.readsCodes}</p>
        {#if lens.macroId}<button type="button" class="press text-snow absolute bottom-3 left-3 grid size-11 place-items-center rounded-full {lens.macro ? 'bg-black/60' : 'bg-black/30'}" aria-label={lens.macro ? t.scan.macroOff : t.scan.macroOn} aria-pressed={lens.macro} onclick={() => lens.toggleMacro()} data-testid="scanner-macro"><Flower size={20} strokeWidth={2} /></button>{/if}
      {:else if lens.problem}
        <div class="absolute inset-x-0 bottom-5 flex justify-center">{#if lens.problem === 'busy'}<button type="button" class={pill} onclick={() => lens.start()} data-testid="scanner-retry">{t.scan.retry}</button>{/if}</div>
      {/if}
    </div>

    <div class="no-scrollbar mt-3 flex flex-none gap-2 overflow-x-auto px-2.5" data-testid="again-row">
      <button type="button" class="{pill} px-3.5!" aria-label={t.meals.title} onclick={() => go(() => (cards.again = true))} data-testid="again-all"><History size={20} strokeWidth={2} aria-hidden="true" />{#if !usual.length}{t.add.again0}{/if}</button>
      {#each usual as { id, data: m } (id)}
        <button type="button" class={pill} aria-label={t.add.again(titleOf(m))} onclick={() => again(m)} data-testid="again"><span class="truncate">{titleOf(m)}</span><span class="text-ink-3 num flex-none font-normal">{num(Math.round(totals(m.items).kcal))}</span></button>
      {/each}
      {#each supplements as r (r.id)}
        <button type="button" class={pill} onclick={() => go(() => { cards.supplement = { id: r.id }; })} data-testid="supplement"><ShakerIcon size={18} /><span class="truncate">{r.data.name}</span></button>
      {/each}
      <button type="button" class={pill} onclick={() => go(() => { cards.supplement = supplements.length ? { id: null } : { id: null, kind: 'whey' }; })} data-testid="supplement-entry"><ShakerIcon size={18} />{supplements.length ? t.add.supplementAnother : t.add.supplement}</button>
      <button type="button" class={pill} onclick={() => go(() => (cards.activity = view.date))} data-testid="add-activity"><Footprints size={18} strokeWidth={2} aria-hidden="true" />{t.activity.title}</button>
      <button type="button" class={pill} onclick={() => go(() => void weighIn(view.date))} data-testid="add-weigh"><Scale size={18} strokeWidth={2} aria-hidden="true" />{t.weigh.action}</button>
    </div>

    <div class="mt-3 flex flex-none items-center justify-between px-4">
      <button type="button" class={side} onclick={() => input?.click()} data-testid="add-photo"><span class={round}><Images size={22} strokeWidth={1.9} /></span>{t.add.library}</button>
      <button type="button" class="press border-snow grid size-[76px] place-items-center rounded-full border-[3px] p-1 disabled:opacity-40" aria-label={t.scan.shutter} disabled={!lens.live} onclick={shoot} data-testid="scanner-shutter"><span class="bg-snow size-full rounded-full"></span></button>
      <button type="button" class={side} onclick={() => go(() => { cards.write = {}; })} data-testid="add-write"><span class={round}><PenLine size={22} strokeWidth={1.9} /></span>{t.add.write}</button>
    </div>
  </div>
</Floating>
