<!-- A floating card: how everything over the page appears. It springs out of what was touched, stands a little above the
     middle on a grey table, changes height as its content does, and goes back into what was touched: with the cross under
     it, the plus itself, rolled there. Or it is thrown away in any direction. A card on a card turns the one below and lets
     it show. `full` is a place (a profile, the camera): a window that opens out of its button, and is swiped back into it. -->
<script lang="ts">
  import { onMount, tick, untrack, type Snippet } from 'svelte';
  import Plus from '@lucide/svelte/icons/plus';
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import { cubicOut } from 'svelte/easing';
  import { fade, fly } from 'svelte/transition';
  import * as t from '$words';
  import { prefs } from '$data/prefs.svelte';
  import EdgeBlur from './EdgeBlur.svelte';
  import { dur, haptic, reducedMotion } from './haptics';
  import { deal, enter, float, origin, roll, stack, type Origin } from './stage.svelte';
  import { throwable, type Flung } from './throw';

  let {
    open = $bindable(false), title, full = false, bare = false, dark = false, testid, onback, backLabel, step, level, pile, children, footer, trailing,
  }: {
    open?: boolean;
    title: string;
    /** the whole screen, for a place rather than a question */
    full?: boolean;
    /** no head: the content draws its own (its title is still read out) */
    bare?: boolean;
    /** the camera: dark in either theme, and it has its own cross */
    dark?: boolean;
    testid?: string;
    /** a step back inside the card */
    onback?: () => void;
    backLabel?: string;
    /** the card's step: a new one slides in, from the left after Back */
    step?: unknown;
    /** in a place, one level in: it opens over the page out of the row that was touched, and Back takes it into that row */
    level?: { title: string; body: Snippet; footer?: Snippet };
    /** one card of several: `more` lie under it, and one thrown away brings up the next (a new `id`). `next` answers false when it was the last */
    pile?: { id: string; more: number; next: () => boolean };
    children: Snippet;
    /** the one main action, always in reach */
    footer?: Snippet;
    /** at the end of the title's line */
    trailing?: Snippet;
  } = $props();

  const CLEAR = 'pb-[calc(var(--dock-h)+max(env(safe-area-inset-bottom),8px)+28px)]';   // of the cross that floats over a place
  const HEAD = 'absolute inset-x-0 top-[env(safe-area-inset-top)] z-20 min-h-[var(--header-h)] px-5', BODY = 'px-5 pt-[calc(env(safe-area-inset-top)+var(--header-h)+8px)]';
  const id = Symbol();
  let card = $state<HTMLElement>();
  let scroller = $state<HTMLElement>();
  let scrolled = $state(false), under = $state(false);   // the page, and the one over it
  let head = $state(0), body = $state(0), foot = $state(0);
  let settled = $state(false);   // the first height is where it opens; later ones move
  let over = $state(false);      // on a place, which the page's own table lies under
  let back = $state(false);      // Back's step comes from the left
  let thrown = $state.raw<Flung | null>(null);
  const above = $derived(open ? stack.above(id) : 0);
  // more in it than fits: a hairline says the content goes on behind the button
  let room = $state(0);
  const tall = $derived(!full && head + body + foot > room);

  const close = () => { thrown = null; open = false; };
  function goBack() { back = true; onback?.(); void tick().then(() => { back = false; (row?.el as HTMLElement | null)?.focus({ preventScroll: true }); }); }
  // beside a card, a finger first puts the keyboard away
  function outside() {
    const el = document.activeElement as HTMLElement | null;
    if (el?.matches('input, textarea') && card?.contains(el) && document.documentElement.style.getPropertyValue('--kb')) el.blur();
    else close();
  }
  // a new step starts at its top
  $effect(() => { void step; untrack(() => scroller?.scrollTo(0, 0)); });

  // svelte-ignore non_reactive_update
  let from: Origin | null = null;   // what was touched to open it
  $effect.pre(() => { if (open) { from = origin(); over = !full && !!document.querySelector('#float > .full'); } });
  $effect(() => {
    if (!open) return;
    const was = document.activeElement as HTMLElement | null;
    untrack(() => { stack.add(id); thrown = null; settled = false; });
    const lands = full || reducedMotion() ? undefined : setTimeout(() => haptic('soft'), 230);
    void tick().then(() => {
      // only now: a card just moved to the top layer has dropped any focus it was given
      if (card && !card.contains(document.activeElement)) (card.querySelector<HTMLElement>('[data-focus]') ?? card).focus({ preventScroll: true });
      requestAnimationFrame(() => (settled = true));
    });
    // Android's back gesture closes the top card, where the browser offers it (Escape comes the same way)
    const Watcher = (window as unknown as { CloseWatcher?: new () => { onclose: (() => void) | null; destroy(): void } }).CloseWatcher;
    const watcher = Watcher ? new Watcher() : null;
    if (watcher) watcher.onclose = close;
    return () => {
      clearTimeout(lands);
      watcher?.destroy();
      stack.drop(id);
      void tick().then(() => { if (was?.isConnected) was.focus({ preventScroll: true }); }); // the page answers again only after this
    };
  });
  onMount(() => () => stack.drop(id));

  // its head at any time; its content up and down only when that is at its top
  const hand = throwable({
    only: () => (dark ? 'down' : full ? 'right' : undefined),
    may: (on, dx, dy) => !level && !(scroller?.contains(on) && !full && Math.abs(dy) >= Math.abs(dx) && scroller.scrollHeight > scroller.clientHeight + 1 && (dy < 0 || scroller.scrollTop > 0)),
    onthrow: (f) => { if (full && onback) { goBack(); return false; } prefs.threw = true; thrown = f; if (!pile?.next()) open = false; },
  });
  const arrive = (node: HTMLElement) => (full ? enter(node, { from, late: dark ? 90 : 20 }) : deal(node, { from, next: settled && !!pile }));
  // one level in opens and closes as a place does, over the page it came from, which has stayed as it was
  let row: Origin | null = null, loose = $state.raw<Flung | null>(null);
  const deeper = (node: HTMLElement) => { under = false; row = origin(); loose = null; node.style.translate = node.style.scale = node.style.borderRadius = node.style.transition = ''; return enter(node, { from: row, late: 20 }); };
  const shallower = (node: HTMLElement) => enter(node, { out: true, from: row, thrown: loose });
  const levelHand = throwable({ only: () => 'right', onthrow: (f) => { if (!onback) return false; loose = f; goBack(); } });
  const leave = (node: HTMLElement) => (full ? enter(node, { out: true, from, thrown }) : deal(node, { out: true, from, thrown }));
  // it is the plus, in its own colours, until it is halfway
  const ink = (_: HTMLElement, { out = false } = {}) => () => (reducedMotion() || (out ? stack.open : stack.crosses > 1) ? { duration: 0 } : { duration: out ? 300 : 360, css: (_: number, u: number) => `opacity: ${u}` });
  // the first pile somebody meets shows how it is done: the top card leans aside once, and back
  const showHow = (node: HTMLElement) => {
    if (!pile || prefs.threw || reducedMotion()) return;
    const at = setTimeout(() => node.animate([{ translate: '0 0', rotate: '0deg' }, { translate: '34px 0', rotate: '2.5deg', easing: 'ease-in-out' }, { translate: '0 0', rotate: '0deg' }], { duration: 900, easing: 'ease-in-out' }), 1300);
    return () => clearTimeout(at);
  };
  const cross = () => { untrack(() => stack.crosses++); return () => { stack.crosses--; }; };
  // a field under the keyboard: scroll this card, never the page (iOS would pan the whole screen)
  function reveal(e: FocusEvent) {
    const el = e.target as HTMLElement, scroller = e.currentTarget as HTMLElement;
    if (!el.matches('input, textarea')) return;
    setTimeout(() => {
      const vv = window.visualViewport;
      const bottom = vv ? vv.offsetTop + vv.height : innerHeight;
      const over = el.getBoundingClientRect().bottom - bottom + 24;
      if (over > 0) scroller.scrollBy({ top: over + (vv?.height ?? innerHeight) / 3, behavior: 'smooth' });
    }, 350);
  }
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape' && open && above === 0 && !e.defaultPrevented && !('CloseWatcher' in window)) { e.preventDefault(); close(); } }} />

{#snippet edges(away: boolean)}<EdgeBlur edge="top" {away} class="bottom-auto! z-10 h-[calc(env(safe-area-inset-top)+var(--header-h)+22px)]" /><EdgeBlur edge="bottom" class="top-auto! z-10 h-[calc(max(env(safe-area-inset-bottom),8px)+var(--dock-h)+44px)]" />{/snippet}

{#if open}
  <div class="host" class:full {@attach float} role="dialog" aria-modal="true" aria-label={level?.title ?? title} inert={above > 0} data-testid={testid ? `${testid}-host` : undefined}>
    {#if over}<div class="veil absolute inset-0" transition:fade|global={{ duration: dur('--d-settle') }}></div>{/if}
    {#if !full}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <div class="absolute inset-0 touch-none" onclick={outside} data-scrim data-testid="scrim"></div>
    {/if}
    <div class="seat" bind:clientHeight={room}>
      {#each { length: Math.min(pile?.more ?? 0, 2) } as _, i (i)}<i class="card bg-surface" data-pile={i + 1} style:height="{Math.ceil(body)}px" in:deal|global={{ from, late: 70 * (i + 1) }} out:deal|global={{ out: true, from }}></i>{/each}
      {#key pile?.id}
      <div
        bind:this={card}
        class="card {full ? 'bg-canvas' : 'bg-surface'} text-ink"
        class:settled
        class:bare
        data-theme={dark ? 'dark' : undefined}
        data-under={full || !above ? undefined : Math.min(above, 2)}
        tabindex="-1"
        style:height={full || !body ? undefined : `${Math.ceil((bare ? 0 : head) + body + (footer ? foot : 0))}px`}
        in:arrive|global
        out:leave|global
        {@attach hand}
        {@attach showHow}
        data-testid={testid}
      >
        {#if !bare}
          {#if full}{@render edges(!scrolled)}{/if}
          <div inert={!!level} class="flex flex-none items-center gap-2 {full ? HEAD : `border-b px-6 pt-5 pb-2 transition-colors duration-[var(--d-settle)] ${scrolled ? 'border-line' : 'border-transparent'}`}" bind:offsetHeight={head}>
            <h2 class="{full ? 'text-title' : 'text-heading'} line-clamp-3 min-w-0 flex-1 break-words">{title}</h2>
            {@render trailing?.()}
          </div>
        {/if}
        <div bind:this={scroller} inert={!!level} class="min-h-0 flex-1 overflow-y-auto overscroll-contain" onfocusin={reveal} onscroll={() => (scrolled = scroller!.scrollTop > 4)}>
          <div class={full && bare ? 'h-full' : bare ? '' : full ? `${BODY} ${footer ? 'pb-6' : CLEAR}` : 'px-6 pt-1 pb-6'} bind:offsetHeight={body}>
            {#key step}<div class={full && bare ? 'h-full' : ''} in:fly={{ x: back ? -36 : 36, duration: settled ? dur('--d-settle') : 0, easing: cubicOut }}>{@render children()}</div>{/key}
          </div>
        </div>
        {#if footer}<div class="flex-none px-5 {full ? CLEAR : 'pb-5'} {tall ? 'border-line border-t pt-3' : ''}" bind:offsetHeight={foot}>{@render footer()}</div>{/if}
        {#if level}
          <div class="absolute inset-0 z-30 bg-[var(--scrim)]" in:fade={{ duration: dur('--d-settle') }} out:fade={{ duration: dur('--d-move') }}></div>
          <div class="bg-canvas shadow-float absolute inset-0 z-30 flex flex-col overflow-hidden outline-none" tabindex="-1" {@attach (el) => el.focus({ preventScroll: true })} in:deeper out:shallower {@attach levelHand} data-testid="level">
            {@render edges(!under)}
            <div class="flex items-center {HEAD}"><h2 class="text-title line-clamp-3 min-w-0 flex-1 break-words">{level.title}</h2></div>
            <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain" onfocusin={reveal} onscroll={(e) => (under = e.currentTarget.scrollTop > 4)}><div class="{BODY} {level.footer ? 'pb-6' : CLEAR}">{@render level.body()}</div></div>
            {#if level.footer}<div class="flex-none px-5 {CLEAR}">{@render level.footer()}</div>{/if}
          </div>
        {/if}
      </div>
      {/key}
    </div>
    {#if !dark}
      <!-- the dock's plus, come to the middle: always here, under every card and over every place -->
      <div class="under" style:visibility={above ? 'hidden' : undefined}>
        {#if pile && !prefs.threw}<p class="text-callout text-ink-2 absolute bottom-[calc(100%+12px)] left-1/2 -translate-x-1/2 whitespace-nowrap" in:fade|global={{ delay: 900, duration: dur('--d-settle') }} out:fade|global={{ duration: dur('--d-fade') }}>{t.sheet.throw}</p>{/if}
        {#if onback}<button type="button" class="press bg-surface shadow-float absolute right-[calc(50%+42px)] bottom-1 grid size-13 place-items-center rounded-full" aria-label={backLabel} onclick={goBack} in:fly={{ x: 40, duration: dur('--d-settle') }} out:fly|global={{ x: 40, duration: dur('--d-fade') }} data-testid="card-back"><ChevronLeft size={24} strokeWidth={2} /></button>{/if}
        <button type="button" class="press bg-surface shadow-float relative grid size-[var(--dock-h)] place-items-center rounded-full" aria-label={t.sheet.close} onclick={close} in:roll|global out:roll|global={{ out: true }} {@attach cross} data-testid="card-close">
          <Plus class="rotate-45" size={26} strokeWidth={2.25} />
          <span class="bg-action text-on-action absolute inset-0 grid place-items-center rounded-full opacity-0" in:ink|global out:ink|global={{ out: true }}><Plus class="rotate-45" size={26} strokeWidth={2.25} /></span>
        </button>
      </div>
    {/if}
  </div>
{/if}

<style>
  :global(html:has(#float > *)) { overflow: hidden; }   /* the page behind stays where it is */
  .host { position: fixed; inset: 0; z-index: 50; }
  .seat {
    position: absolute;
    inset: calc(env(safe-area-inset-top) + 12px) 14px calc(var(--kb, calc(max(env(safe-area-inset-bottom), 8px) + var(--dock-h) + 8px)) + 12px);
    display: grid;
    grid-template: minmax(0, 1fr) / minmax(0, 1fr);
    place-items: center;
    pointer-events: none;
    transition: bottom var(--d-settle) var(--ease-out);
  }
  .card {
    grid-area: 1 / 1;
    pointer-events: auto;
    width: 100%;
    max-width: 420px;
    max-height: min(100%, calc(var(--vvh, 100svh) - env(safe-area-inset-top) - 24px));
    display: flex;
    flex-direction: column;
    overflow: hidden;
    contain: layout paint;
    border-radius: var(--r-xl);
    box-shadow: var(--float);
    outline: none;
    transition: translate var(--d-move) var(--ease-land), rotate var(--d-move) var(--ease-land), scale var(--d-move) var(--ease-out);
  }
  /* a card under another turns a little and shows its shoulder */
  .card[data-under='1'] { translate: -8px -16px; rotate: -3deg; scale: 0.95; }
  .card[data-under='2'] { translate: 10px -22px; rotate: 4deg; scale: 0.92; }
  .card[data-pile='1'] { translate: 7px -13px; rotate: 3deg; scale: 0.96; }
  .card[data-pile='2'] { translate: -8px -24px; rotate: -4deg; scale: 0.92; }
  .settled { transition: translate var(--d-move) var(--ease-land), rotate var(--d-move) var(--ease-land), scale var(--d-move) var(--ease-out), height var(--d-settle) var(--ease-out); }
  .full .seat { inset: 0; transition: none; }
  .full .card { height: 100%; max-width: 480px; max-height: none; border-radius: 0; padding-bottom: var(--kb, 0px); }
  .full .bare { padding-top: env(safe-area-inset-top); }
  .under { position: absolute; left: 50%; translate: -50% 0; bottom: calc(max(env(safe-area-inset-bottom), 8px) + 4px); }
</style>
