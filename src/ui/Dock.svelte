<!-- Three places and one action, under the thumb. Words, and the dot that says where you are. The dock leaves while a card is up. -->
<script lang="ts">
  import Plus from '@lucide/svelte/icons/plus';
  import * as t from '$words';
  import type { Tab } from '$data/prefs.svelte';
  import { dot } from './dot';
  import { swipe, type SwipeOpts } from './swipe';

  let { tab, onselect, onadd, swipeOpts, dots = [], away = false }: { tab: Tab; onselect: (i: Tab) => void; onadd: () => void; swipeOpts: SwipeOpts; /** a tab with something waiting */ dots?: boolean[]; away?: boolean } = $props();
</script>

<div class="fixed inset-x-0 bottom-[calc(max(env(safe-area-inset-bottom),8px)+4px)] z-30 mx-auto flex max-w-[480px] items-center justify-center gap-2.5 px-5 transition-[translate] duration-[var(--d-move)] ease-[var(--spring)] {away ? 'translate-y-[160%]' : ''}" data-testid="dock">
  <nav class="bg-surface shadow-float grid h-[var(--dock-h)] flex-1 grid-cols-3 rounded-full px-2" aria-label={t.tabs.label} use:swipe={swipeOpts} {@attach dot()}>
    {#each [t.tabs.today, t.tabs.train, t.tabs.progress] as name, i (name)}
      {@const on = tab === i}
      <button type="button" class="text-body relative grid min-w-0 place-items-center pb-2.5 font-medium transition-colors duration-[var(--d-settle)] active:opacity-60 {on ? 'text-ink' : 'text-ink-3'}" aria-current={on ? 'page' : undefined} data-testid="tab-{i}" onclick={() => onselect(i as Tab)}>
        <span class="relative">{name}{#if dots[i]}<span class="bg-done absolute top-0.5 -right-3 size-2 rounded-full" data-testid="tab-dot-{i}"></span>{/if}</span>
        <i class="absolute bottom-3 left-1/2 -ml-[5px] size-2.5" data-dot aria-hidden="true"></i>
      </button>
    {/each}
  </nav>
  <button type="button" class="press bg-action text-on-action active:bg-action-press shadow-float grid size-[var(--dock-h)] flex-none place-items-center rounded-full" aria-label={t.shell.add} data-testid="add" onclick={onadd}><Plus size={26} strokeWidth={2.25} /></button>
</div>
