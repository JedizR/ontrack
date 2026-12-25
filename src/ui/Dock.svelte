<!-- Three places and one action, under the thumb. Words, and the dot that says where you are. While a card is up the places
     leave, and the plus has rolled to the middle to be its cross (Floating.svelte). -->
<script lang="ts">
  import Plus from '@lucide/svelte/icons/plus';
  import * as t from '$words';
  import type { Tab } from '$data/prefs.svelte';
  import { dot } from './dot';
  import EdgeBlur from './EdgeBlur.svelte';
  import { haptic } from './haptics';
  import { stack } from './stage.svelte';
  import { swipe, type SwipeOpts } from './swipe';

  let { tab, onselect, onadd, swipeOpts, pull = 0, pulling = false, dots = [], away = false }: { tab: Tab; onselect: (i: Tab) => void; onadd: () => void; swipeOpts: SwipeOpts; /** how far the finger has taken the page to the next place, -1 to 1: the dot goes along */ pull?: number; pulling?: boolean; /** a tab with something waiting */ dots?: boolean[]; away?: boolean } = $props();
  let width = $state(280);
  // a name stands in the middle until the dot comes under it, and makes room as it does, at the finger's pace
  const near = (i: number) => Math.max(0, 1 - Math.abs(tab + pull - i));
</script>

<div class="pointer-events-none fixed inset-x-0 bottom-0 z-[19] mx-auto h-[calc(max(env(safe-area-inset-bottom),8px)+var(--dock-h)+44px)] max-w-[480px]"><EdgeBlur edge="bottom" /></div>
<div class="fixed inset-x-0 bottom-[calc(max(env(safe-area-inset-bottom),8px)+4px)] z-30 mx-auto flex max-w-[480px] items-center justify-center gap-2.5 px-5" data-testid="dock">
  <nav class="bg-surface shadow-float grid h-[var(--dock-h)] flex-1 grid-cols-3 rounded-full px-2 transition-[translate] duration-[var(--d-move)] ease-[var(--ease-out)] {away ? 'translate-y-[180%]' : ''}" aria-label={t.tabs.label} bind:clientWidth={width} style:--pull="{(pull * (width - 16)) / 3}px" data-pulling={pulling || undefined} use:swipe={swipeOpts} {@attach dot()}>
    {#each [t.tabs.today, t.tabs.train, t.tabs.progress] as name, i (name)}
      {@const on = tab === i}
      <button type="button" class="relative grid min-w-0 text-[length:min(var(--text-body),calc(14.5px+0.6vw))] place-items-center font-medium transition-colors duration-[var(--d-settle)] active:opacity-60 {on ? 'text-ink' : 'text-ink-3'}" aria-current={on ? 'page' : undefined} data-testid="tab-{i}" onclick={() => { if (!on) haptic('tick'); onselect(i as Tab); }}>
        <span class="relative {pulling ? '' : 'transition-[translate] duration-[var(--d-move)] ease-[cubic-bezier(0.5,0,0.15,1)]'}" style:translate="0 {-6 * near(i)}px" data-name>{name}{#if dots[i]}<span class="bg-ink absolute -top-0.5 -right-1 size-2 rounded-full" data-testid="tab-dot-{i}"></span>{/if}</span>
        <i class="absolute bottom-3 left-1/2 -ml-[5px] size-2.5" data-dot aria-hidden="true"></i>
      </button>
    {/each}
  </nav>
  <button type="button" class="{stack.crosses ? 'invisible' : ''} press bg-action text-on-action active:bg-action-press shadow-float grid size-[var(--dock-h)] flex-none place-items-center rounded-full" aria-label={t.shell.add} data-testid="add" onclick={() => { haptic(); onadd(); }}><Plus size={26} strokeWidth={2.25} /></button>
</div>
