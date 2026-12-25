<!-- The plus opens straight into the camera, laid out as the phone's own: the picture edge to edge, the shutter where the thumb
     knows it, two helpers on either side of it, the modes under it. One tap takes the plate; the photo flies to the day and is
     read there, so nobody waits. A barcode is read as it passes. Round the shutter runs the day so far. -->
<script lang="ts">
  import { tick } from 'svelte';
  import { fade, fly as rise } from 'svelte/transition';
  import { backOut } from 'svelte/easing';
  import X from '@lucide/svelte/icons/x';
  import Images from '@lucide/svelte/icons/images';
  import PenLine from '@lucide/svelte/icons/pen-line';
  import Grip from '@lucide/svelte/icons/ellipsis';
  import History from '@lucide/svelte/icons/history';
  import Zap from '@lucide/svelte/icons/zap';
  import ZapOff from '@lucide/svelte/icons/zap-off';
  import Flower from '@lucide/svelte/icons/flower-2';
  import Footprints from '@lucide/svelte/icons/footprints';
  import Scale from '@lucide/svelte/icons/scale';
  import Floating from '$ui/Floating.svelte';
  import FoodMark from '$ui/FoodMark.svelte';
  import Plate from '$ui/Plate.svelte';
  import ShakerIcon from '$ui/ShakerIcon.svelte';
  import { cards } from '$ui/cards.svelte';
  import { dot } from '$ui/dot';
  import { view } from '$ui/view.svelte';
  import { fly } from '$ui/fly';
  import { toss } from '$ui/toss';
  import { dur, haptic } from '$ui/haptics';
  import { undoToast } from '$ui/toast.svelte';
  import { prefs } from '$data/prefs.svelte';
  import { dayOn } from '$data/day';
  import { db } from '$data/store.svelte';
  import { reads } from '$data/reads.svelte';
  import { deleteMeal, logAgain } from '$data/actions';
  import { photoOf, titleOf, totals, usualMeals } from '$core/day';
  import { dayTitleShort, stampOn } from '$core/dates';
  import { num } from '$core/format';
  import * as t from '$words';
  import type { Meal } from '$core/records';
  import Thumb from './Thumb.svelte';
  import Viewfinder from './Viewfinder.svelte';
  import { Lens } from './lens.svelte';
  import { weighIn } from './weigh';

  let label = $state(false); // the two things a photo can be of
  /** what lies over the picture: what is eaten again and again, or what is not food at all */
  let panel = $state<'again' | 'more' | null>(null);
  $effect(() => { if (cards.add) { label = false; panel = null; } }); // it always opens on a meal
  let input = $state<HTMLInputElement>();
  let box = $state<HTMLElement>();
  const lens = new Lens((code) => { cards.add = false; cards.product = { code }; }, true);

  const usual = $derived(cards.add ? usualMeals(db.live('meal'), view.time).slice(0, 5) : []);
  const supplements = $derived([...db.live('supplement')].sort((a, b) => a.data.name.localeCompare(b.data.name)));

  const day = $derived(cards.add ? dayOn(view.date) : null);
  const eaten = $derived(day?.target ? Math.min(1, day.eaten.kcal / day.target) : 0);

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
  /** the same meal once more: its chip flies to the row it makes */
  function again(from: Element, m: Meal, of: string) {
    haptic();
    if (prefs.tab !== 0) prefs.tab = 0;
    const id = logAgain(of, m, view.date, stampOn(view.date));
    reads.fresh = id;
    void toss(from, () => [...document.querySelectorAll<HTMLElement>(`[data-pic="${id}"]`)].at(-1) ?? null);
    cards.add = false;
    undoToast(t.add.logged(titleOf(m)), () => { deleteMeal(id); });
  }
  const go = (open: () => void) => { cards.add = false; open(); };
  function mode(l: boolean) { if (l === label && !panel) return; haptic('tick'); label = l; panel = null; }
  const show = (p: 'again' | 'more') => { haptic('tick'); panel = panel === p ? null : p; };
  // a finger across the picture changes the mode, as on the phone's own camera
  let from: { x: number; y: number } | null = null;
  function across(e: TouchEvent) {
    const p = e.changedTouches[0], dx = from ? p.clientX - from.x : 0, dy = from ? p.clientY - from.y : 0;
    from = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) mode(dx < 0);
  }
  const round = 'press grid size-12 place-items-center rounded-full transition-colors duration-[var(--d-settle)]';
  const row = 'flex h-15 w-full items-center gap-3 text-left active:opacity-60';
  const R = 38.5, LOOP = 2 * Math.PI * R;
</script>

<!-- outside the camera, so it is still here when the phone hands the photo back -->
<input bind:this={input} type="file" accept="image/*" hidden onchange={picked} data-testid="photo-input" />

{#snippet helper(is: 'again' | 'more', name: string, Icon: typeof X, testid: string)}
  <button type="button" class="{round} {panel === is ? 'bg-snow text-night' : 'bg-surface-2 text-ink'}" aria-label={name} aria-expanded={panel === is} onclick={() => show(is)} data-testid={testid}>{#if panel === is}<X size={22} strokeWidth={2} />{:else}<Icon size={22} strokeWidth={1.9} />{/if}</button>
{/snippet}

<Floating bind:open={cards.add} title={t.add.title} full bare dark testid="add-card">
  <!-- three columns the whole way down: the shutter's, and one under each thumb -->
  <div class="flex h-full flex-col pb-[max(env(safe-area-inset-bottom),12px)]">
    <div class="grid h-[59px] flex-none grid-cols-[48px_1fr_48px] items-center px-[34px] short:h-12">
      <button type="button" class="press grid size-12 place-items-center" aria-label={t.sheet.close} onclick={() => (cards.add = false)} data-testid="card-close"><X size={25} strokeWidth={2} /></button>
      <p class="text-callout text-ink-2 grid min-w-0 text-center" data-testid="scanner-hint">{#key label}<span class="truncate [grid-area:1/1]" in:fade={{ duration: dur('--d-settle') }} out:fade={{ duration: dur('--d-fade') }}>{label ? t.scan.holdLabel : view.past ? dayTitleShort(view.date) : reads.left !== null && reads.left <= 2 ? t.review.freeLeft(num(reads.left)) : t.scan.readsCodes}</span>{/key}</p>
      {#if lens.torch !== null}<button type="button" class="press grid size-12 place-items-center" aria-label={lens.torch ? t.scan.lightOff : t.scan.lightOn} aria-pressed={lens.torch} onclick={() => lens.light()} data-testid="scanner-light">{#if lens.torch}<Zap size={23} strokeWidth={2} fill="currentColor" />{:else}<ZapOff size={23} strokeWidth={2} />{/if}</button>{/if}
    </div>

    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="relative aspect-[3/4] min-h-0 w-full" bind:this={box} ontouchstart={(e) => (from = e.touches.length === 1 && !(e.target as Element).closest('[data-testid="scanner-zoom"]') ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null)} ontouchend={across}>
      <Viewfinder {lens} zoom={!panel} class="size-full rounded-xl" />
      <!-- out of focus and back: the camera has turned to something else -->
      {#key label}<i class="refocus pointer-events-none absolute inset-0 rounded-xl" aria-hidden="true"></i>{/key}
      {#if !panel && lens.live && lens.shown && lens.macroId}<button type="button" class="press text-snow absolute bottom-[11px] left-9 grid size-11 place-items-center rounded-full transition-colors duration-[var(--d-press)] {lens.macro ? 'bg-black/55' : ''}" aria-label={lens.macro ? t.scan.macroOff : t.scan.macroOn} aria-pressed={lens.macro} onclick={() => lens.toggleMacro()} data-testid="scanner-macro"><Flower size={20} strokeWidth={2} /></button>
      {:else if lens.problem === 'busy'}<button type="button" class="press bg-surface-2 text-callout absolute bottom-5 left-1/2 h-11 -translate-x-1/2 rounded-full px-4 font-medium" onclick={() => lens.start()} data-testid="scanner-retry">{t.scan.retry}</button>{/if}

      {#if panel}
        <!-- the picture goes out of focus, and what was asked for stands on it -->
        <div class="haze absolute inset-0 flex flex-col rounded-xl {lens.shown ? '' : 'bg-night!'}" transition:fade={{ duration: dur('--d-settle') }}>
          <button type="button" class="min-h-6 flex-1" aria-label={t.sheet.close} tabindex="-1" onclick={() => (panel = null)}></button>
          <div class="no-scrollbar text-snow max-h-full overflow-y-auto px-[34px] pb-3" role="group" aria-label={panel === 'again' ? t.add.listLabel : t.add.more} data-no-drag data-testid="add-panel">
            {#if panel === 'again'}
              {#each supplements as r, i (r.id)}
                <button type="button" class={row} onclick={() => go(() => { cards.supplement = { id: r.id }; })} in:rise|global={{ y: 26, delay: i * 26, duration: dur('--d-move'), easing: backOut }} data-testid="supplement"><span class="size-11 flex-none"><Plate><ShakerIcon size={20} /></Plate></span><span class="text-body min-w-0 flex-1 truncate font-medium">{r.data.name}</span></button>
              {/each}
              {#each usual as { id, data: m }, i (id)}
                {@const pic = photoOf(id, m)}
                <button type="button" class={row} aria-label={t.add.again(titleOf(m))} onclick={(e) => again(e.currentTarget.firstElementChild!, m, id)} in:rise|global={{ y: 26, delay: (supplements.length + i) * 26, duration: dur('--d-move'), easing: backOut }} data-testid="again">
                  <span class="relative size-11 flex-none rounded-full"><Plate><FoodMark items={m.items} title={m.title} mark={m.mark} size={20} /></Plate>{#if pic}<Thumb id={pic} class="absolute inset-0 size-full rounded-full" />{/if}</span>
                  <span class="text-body min-w-0 flex-1 truncate font-medium">{titleOf(m)}</span><span class="text-body num flex-none">{num(Math.round(totals(m.items).kcal))}</span>
                </button>
              {:else}{#if !supplements.length}<p class="text-callout py-4 text-center text-balance">{t.add.noRecent}</p>{/if}{/each}
              {#if usual.length}<button type="button" class={row} onclick={() => go(() => (cards.again = true))} in:rise|global={{ y: 26, delay: (usual.length + supplements.length) * 26, duration: dur('--d-move'), easing: backOut }} data-testid="again-all"><span class="grid size-11 flex-none place-items-center"><History size={21} strokeWidth={1.9} /></span><span class="text-body font-medium">{t.meals.title}</span></button>{/if}
            {:else}
              {#each [
                { name: supplements.length ? t.add.supplementAnother : t.add.supplement, Icon: ShakerIcon, id: 'supplement-entry', to: () => { cards.supplement = supplements.length ? { id: null } : { id: null, kind: 'whey' }; } },
                { name: t.activity.title, Icon: Footprints, id: 'add-activity', to: () => { cards.activity = view.date; } },
                { name: t.weigh.action, Icon: Scale, id: 'add-weigh', to: () => { void weighIn(view.date); } },
              ] as { name, Icon, id, to }, i (id)}
                <button type="button" class={row} onclick={() => go(to)} in:rise|global={{ y: 26, delay: i * 26, duration: dur('--d-move'), easing: backOut }} data-testid={id}><span class="size-11 flex-none"><Plate><Icon size={20} /></Plate></span><span class="text-body font-medium">{name}</span></button>
              {/each}
            {/if}
          </div>
        </div>
      {/if}
    </div>

    <!-- they come once the window is mostly open: in a small one the shutter would be cut -->
    <div class="flex min-h-max flex-1 flex-col justify-center gap-8 pt-4 short:gap-3 short:pt-3" in:fade|global={{ delay: 140, duration: dur('--d-settle') }}>
      <div class="grid grid-cols-[48px_1fr_48px] items-center px-[34px]">
        <div class="relative">{@render helper('again', t.add.again0, History, 'again-open')}<span class="text-caption text-ink-2 pointer-events-none absolute top-full left-1/2 mt-1 -translate-x-1/2 short:hidden" aria-hidden="true">{t.add.again0}</span></div>
        <button type="button" class="shutter relative grid size-20 place-items-center justify-self-center rounded-full disabled:opacity-40" aria-label={t.scan.shutter} disabled={!lens.live} onclick={shoot} data-testid="scanner-shutter">
          <svg class="absolute inset-0 -rotate-90" viewBox="0 0 80 80" fill="none" stroke-width="3" aria-hidden="true"><circle cx="40" cy="40" r={R} class="stroke-snow/25" /><circle cx="40" cy="40" r={R} class="stroke-snow" stroke-linecap="round" stroke-dasharray="{eaten * LOOP} {LOOP}" opacity={eaten ? 1 : 0} /></svg>
          <span class="bg-snow size-[66px] {label ? 'square' : 'rounded-[33px]'}"></span>
        </button>
        <div class="relative"><button type="button" class="{round} bg-surface-2 text-ink" aria-label={t.add.write} onclick={() => go(() => { cards.write = {}; })} data-testid="add-write"><PenLine size={21} strokeWidth={1.9} /></button><span class="text-caption text-ink-2 pointer-events-none absolute top-full left-1/2 mt-1 -translate-x-1/2 short:hidden" aria-hidden="true">{t.add.write}</span></div>
      </div>
      <div class="grid grid-cols-[48px_1fr_48px] items-center px-[34px]">
        <button type="button" class="{round} bg-surface-2 text-ink" aria-label={t.add.library} onclick={() => input?.click()} data-testid="add-photo"><Images size={21} strokeWidth={1.9} /></button>
        <!-- the dock, in the camera: two words and the dot -->
        <div class="bg-surface-2 mx-auto flex h-12 rounded-full px-2" role="radiogroup" aria-label={t.scan.modes} {@attach dot()}>
          {#each [false, true] as l (l)}
            <button type="button" role="radio" aria-checked={label === l} class="text-callout relative w-23 pb-2 font-medium transition-colors duration-[var(--d-settle)] {label === l ? 'text-ink' : 'text-ink-3'}" onclick={() => mode(l)} data-testid={l ? 'mode-label' : 'mode-meal'}>{l ? t.scan.modeLabel : t.scan.modeMeal}<i class="absolute bottom-2 left-1/2 -ml-[3px] size-1.5" data-dot aria-hidden="true"></i></button>
          {/each}
        </div>
        {@render helper('more', t.add.more, Grip, 'add-more')}
      </div>
    </div>
  </div>
</Floating>

<style>
  .haze { background: rgb(8 8 10 / 0.42); -webkit-backdrop-filter: blur(26px) saturate(1.3); backdrop-filter: blur(26px) saturate(1.3); }
  .refocus { opacity: 0; -webkit-backdrop-filter: blur(18px); backdrop-filter: blur(18px); animation: refocus 420ms var(--ease-out); }
  @keyframes refocus { from { opacity: 1; } }
  .shutter > span { transition: scale var(--d-press) var(--ease-out), border-radius var(--d-settle) var(--ease-out); }
  .shutter > .square { border-radius: 16px; scale: 0.8; }
  .shutter:active > span { scale: 0.88; }
  .shutter:active > .square { scale: 0.7; }
</style>
