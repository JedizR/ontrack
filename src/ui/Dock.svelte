<!-- Three places and one action, under the thumb. The dock leaves while a card is up. -->
<script lang="ts">
  import type { Component } from 'svelte';
  import TrendingUp from '@lucide/svelte/icons/trending-up';
  import Plus from '@lucide/svelte/icons/plus';
  import TrackIcon from './TrackIcon.svelte';
  import TrainIcon from './TrainIcon.svelte';
  import * as t from '$words';
  import type { Tab } from '$data/prefs.svelte';
  import { swipe, type SwipeOpts } from './swipe';

  let { tab, onselect, onadd, swipeOpts, dots = [], away = false }: { tab: Tab; onselect: (i: Tab) => void; onadd: () => void; swipeOpts: SwipeOpts; /** a tab with something waiting */ dots?: boolean[]; away?: boolean } = $props();

  const TABS: { label: string; icon: Component<{ size?: number; strokeWidth?: number }> }[] = [
    { label: t.tabs.today, icon: TrackIcon }, { label: t.tabs.train, icon: TrainIcon }, { label: t.tabs.progress, icon: TrendingUp },
  ];
</script>

<div class="fixed inset-x-0 bottom-[calc(max(env(safe-area-inset-bottom),8px)+4px)] z-30 mx-auto flex max-w-[480px] items-center justify-center gap-2.5 px-5 transition-transform duration-[var(--d-move)] ease-[var(--spring)] {away ? 'translate-y-[160%]' : ''}" data-testid="dock">
  <nav class="bg-surface shadow-float relative grid h-[var(--dock-h)] flex-1 grid-cols-3 rounded-full p-1.5" aria-label={t.tabs.label} use:swipe={swipeOpts}>
    <span class="bg-surface-2 absolute inset-y-1.5 left-1.5 w-[calc((100%-12px)/3)] rounded-full transition-transform duration-[var(--d-move)] ease-[var(--spring)]" style="transform: translateX({tab * 100}%)" aria-hidden="true"></span>
    {#each TABS as item, i (item.label)}
      {@const Icon = item.icon}
      {@const on = tab === i}
      <button type="button" class="press relative grid min-w-0 content-center justify-items-center rounded-full {on ? 'text-ink' : 'text-ink-3'}" aria-current={on ? 'page' : undefined} data-testid="tab-{i}" onclick={() => onselect(i as Tab)}>
        <span class="relative"><Icon size={22} strokeWidth={on ? 2.25 : 1.9} />{#if dots[i]}<span class="bg-done ring-surface absolute -top-0.5 -right-1.5 size-2.5 rounded-full ring-2" data-testid="tab-dot-{i}"></span>{/if}</span>
        <span class="text-caption leading-tight font-medium">{item.label}</span>
      </button>
    {/each}
  </nav>
  <button type="button" class="press bg-action text-on-action active:bg-action-press shadow-float grid size-[var(--dock-h)] flex-none place-items-center rounded-full" aria-label={t.shell.add} data-testid="add" onclick={onadd}><Plus size={26} strokeWidth={2.25} /></button>
</div>
