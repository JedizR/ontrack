<!-- A floating card: how everything over the page appears. It grows out of what was tapped, stands clear of every edge,
     changes height as its content does, and drags away. The page behind recedes; a card behind a card does too.
     `full` fills the screen (the camera, a profile): the same card with no edge. -->
<script lang="ts">
  import { onMount, tick, untrack, type Snippet } from 'svelte';
  import X from '@lucide/svelte/icons/x';
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import { fade, fly } from 'svelte/transition';
  import { innerHeight as screen } from 'svelte/reactivity/window';
  import * as t from '$words';
  import { dur } from './haptics';
  import { float, grow, stack } from './stage.svelte';

  let {
    open = $bindable(false), title, full = false, bare = false, dark = false, testid, onclose, onback, backLabel, step, children, footer, trailing,
  }: {
    open?: boolean;
    title: string;
    /** the whole screen, for a place rather than a question */
    full?: boolean;
    /** no head: the content draws its own (its title is still read out) */
    bare?: boolean;
    /** dark in either theme: the camera */
    dark?: boolean;
    testid?: string;
    onclose?: () => void;
    /** a step back inside the card */
    onback?: () => void;
    backLabel?: string;
    /** the card's step: a new one slides in, from the left after Back */
    step?: unknown;
    children: Snippet;
    /** the one main action, always in reach */
    footer?: Snippet;
    /** beside the close button */
    trailing?: Snippet;
  } = $props();

  const id = Symbol();
  let card = $state<HTMLElement>();
  let scroller = $state<HTMLElement>();
  let scrolled = $state(false);
  let head = $state(0), body = $state(0), foot = $state(0);
  let settled = $state(false);   // the first height is where it opens; later ones move
  let drag = $state(0), dragging = $state(false);
  let back = $state(false);      // Back's step comes from the left
  const above = $derived(open ? stack.above(id) : 0);
  // more in it than fits: a hairline says the content goes on behind the button
  const tall = $derived(!full && head + body + foot > (screen.current ?? 0) - 40);

  const close = () => { open = false; onclose?.(); };
  // a new step starts at its top
  $effect(() => { void step; untrack(() => scroller?.scrollTo(0, 0)); });

  $effect(() => {
    if (!open) return;
    const was = document.activeElement as HTMLElement | null;
    untrack(() => { stack.add(id); drag = 0; settled = false; });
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
      watcher?.destroy();
      stack.drop(id);
      void tick().then(() => { if (was?.isConnected) was.focus({ preventScroll: true }); }); // the page answers again only after this
    };
  });
  onMount(() => () => stack.drop(id));

  // drag it down to put it away: from its head at any time, from its content only when that is at its top
  let from: { x: number; y: number; t: number } | null = null;
  function start(e: TouchEvent) {
    const el = e.target as Element;
    if (full || e.touches.length !== 1 || el.closest('input, textarea, [role="slider"], [data-no-drag]')) return void (from = null);
    from = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: e.timeStamp };
  }
  function move(e: TouchEvent) {
    if (!from) return;
    const dy = e.touches[0].clientY - from.y, dx = e.touches[0].clientX - from.x;
    if (!dragging) {
      if (Math.abs(dy) < 8 && Math.abs(dx) < 8) return;
      const inside = scroller?.contains(e.target as Node);
      if (Math.abs(dx) > Math.abs(dy) || (inside && (dy < 0 || scroller!.scrollTop > 0))) return void (from = null);
      dragging = true;
    }
    e.preventDefault();
    drag = dy > 0 ? dy : dy * 0.15;
  }
  function end(e: TouchEvent) {
    if (dragging && from && (drag > 110 || (drag > 24 && drag / (e.timeStamp - from.t) > 0.5))) close();
    else drag = 0;
    dragging = false;
    from = null;
  }
  // touchmove has to be able to stop the page's own scroll, so it cannot be passive
  const draggable = (node: HTMLElement) => {
    node.addEventListener('touchmove', move, { passive: false });
    return () => node.removeEventListener('touchmove', move);
  };
  // a field under the keyboard: scroll this card, never the page (iOS would pan the whole screen)
  function reveal(e: FocusEvent) {
    const el = e.target as HTMLElement;
    if (!el.matches('input, textarea')) return;
    setTimeout(() => {
      const vv = window.visualViewport;
      const bottom = vv ? vv.offsetTop + vv.height : innerHeight;
      const over = el.getBoundingClientRect().bottom - bottom + 24;
      if (over > 0) scroller?.scrollBy({ top: over + (vv?.height ?? innerHeight) / 3, behavior: 'smooth' });
    }, 350);
  }
  const icon = 'press active:bg-surface-2 grid size-11 flex-none place-items-center rounded-full';
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape' && open && above === 0 && !e.defaultPrevented && !('CloseWatcher' in window)) { e.preventDefault(); close(); } }} />

{#if open}
  <div class="host" class:full {@attach float} inert={above > 0} data-testid={testid ? `${testid}-host` : undefined}>
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div class="bg-scrim absolute inset-0 touch-none" style:opacity={Math.max(0, 1 - drag / 400)} onclick={close} transition:fade={{ duration: 200 }} data-testid="scrim"></div>
    <div
      bind:this={card}
      class="card {full ? 'bg-canvas' : 'bg-surface'} text-ink"
      class:settled
      role="dialog"
      data-theme={dark ? 'dark' : undefined}
      aria-modal="true"
      aria-label={title}
      tabindex="-1"
      style:height={full || !body ? undefined : `${Math.ceil((bare ? 0 : head) + body + (footer ? foot : 0))}px`}
      style:--drag="{drag}px"
      style:--back={full ? 0 : above}
      style:transition={dragging ? 'none' : undefined}
      in:grow
      out:grow={{ out: true }}
      ontouchstart={start}
      ontouchend={end}
      ontouchcancel={() => { drag = 0; dragging = false; from = null; }}
      {@attach draggable}
      data-testid={testid}
    >
      {#if !bare}
        <div class="flex flex-none items-start gap-1 border-b px-3 pt-3 pb-1 transition-colors duration-[var(--d-settle)] {scrolled ? 'border-line' : 'border-transparent'}" bind:offsetHeight={head}>
          {#if onback}
            <button type="button" class={icon} aria-label={backLabel} onclick={() => { back = true; onback(); void tick().then(() => (back = false)); }} data-testid="card-back"><ChevronLeft size={24} strokeWidth={2} /></button>
          {/if}
          <h2 class="text-heading line-clamp-3 min-w-0 flex-1 self-center break-words {onback ? '' : 'pl-2'}">{title}</h2>
          {@render trailing?.()}
          <button type="button" class="{icon} text-ink-2" aria-label={t.sheet.close} onclick={close} data-testid="card-close"><X size={22} strokeWidth={2} /></button>
        </div>
      {/if}
      <div bind:this={scroller} class="min-h-0 flex-1 overflow-y-auto overscroll-contain" onfocusin={reveal} onscroll={() => (scrolled = scroller!.scrollTop > 4)}>
        <div class={full && bare ? 'h-full' : bare ? '' : 'px-5 pt-2 pb-5'} bind:offsetHeight={body}>
          {#key step}<div class={full && bare ? 'h-full' : ''} in:fly={{ x: back ? -28 : 28, duration: settled ? dur('--d-settle') : 0 }}>{@render children()}</div>{/key}
        </div>
      </div>
      {#if footer}<div class="flex-none px-5 pb-5 {tall ? 'border-line border-t pt-3' : ''}" bind:offsetHeight={foot}>{@render footer()}</div>{/if}
    </div>
  </div>
{/if}

<style>
  :global(html:has(#float > *)) { overflow: hidden; }   /* the page behind stays where it is */
  .host { position: fixed; inset: 0; z-index: 50; }
  .card {
    position: absolute;
    inset-inline: 10px;
    bottom: calc(max(10px, var(--kb-safe, env(safe-area-inset-bottom))) + var(--kb, 0px));
    max-width: 440px;
    max-height: calc(var(--vvh, 100svh) - env(safe-area-inset-top) - 28px);
    margin-inline: auto;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border-radius: var(--r-xl);
    box-shadow: var(--float);
    outline: none;
    /* a card behind another steps back and up, as a deck does */
    translate: 0 calc(var(--drag) - var(--back) * 14px);
    scale: calc(1 - var(--back) * 0.05);
    transition: translate var(--d-settle) var(--ease-out), scale var(--d-move) var(--spring), bottom var(--d-settle) var(--ease-out);
  }
  .settled { transition: translate var(--d-settle) var(--ease-out), scale var(--d-move) var(--spring), bottom var(--d-settle) var(--ease-out), height var(--d-move) var(--spring); }
  .full .card { inset: 0; max-width: 480px; max-height: none; border-radius: 0; padding-top: env(safe-area-inset-top); padding-bottom: calc(max(0px, var(--kb-safe, env(safe-area-inset-bottom))) + var(--kb, 0px)); translate: none; }
  @media (min-width: 481px) and (min-height: 700px) {
    .host:not(.full) .card { bottom: max(10px, 8svh); }
  }
</style>
