<!-- What the day has to say, as cards tucked behind the dock: their edges show, a little askew, and nothing is asked. A tap
     deals them onto the table, one on another; each has one thing to do, and a swipe clears it for the day. -->
<script lang="ts" module>
  export type Thing = { id: string; kind: 'back' | 'checkin' | 'badge' | 'requests' | 'easy' | 'protein' | 'guide'; title: string };
</script>

<script lang="ts">
  import { fly } from 'svelte/transition';
  import Button from '$ui/Button.svelte';
  import Facts from '$ui/Facts.svelte';
  import Floating from '$ui/Floating.svelte';
  import Medal from '$ui/Medal.svelte';
  import { cards } from '$ui/cards.svelte';
  import { dur, haptic } from '$ui/haptics';
  import { spring, stack } from '$ui/stage.svelte';
  import { prefs } from '$data/prefs.svelte';
  import { view } from '$ui/view.svelte';
  import { num } from '$core/format';
  import type { MealItem } from '$core/records';
  import * as t from '$words';

  let { things, picks, written, line, part, badge, onpick, onaway }: {
    things: Thing[];
    /** foods offered, with what each adds */
    picks: { item: MealItem; why: string; adds: string }[];
    /** the words are the coach's */
    written: boolean;
    /** the first week, in words, and how much of it is done, 0 to 1 */
    line: string;
    part: number;
    badge: 'photo' | number | null;
    onpick: (item: MealItem, from: Element) => void;
    onaway: (thing: Thing) => void;
  } = $props();

  let open = $state(false);
  // what is on the table stays as it was dealt while it leaves
  let top = $state.raw<Thing | null>(null);
  $effect.pre(() => { if (things[0]) top = things[0]; });
  function next() {
    const more = things.length > 1;
    if (things[0]) onaway(things[0]);
    return more;
  }
  const done = () => { if (!next()) open = false; };
  /** on to a card of its own; this one has been answered */
  const go = (to: () => void) => { open = false; if (things[0]) onaway(things[0]); to(); };

  let y = 0;
  const lift = (e: TouchEvent) => { if (y - e.changedTouches[0].clientY > 16) open = true; };
  // it comes up, says its line and settles lower, the line still in sight; once the list moves it is behind the dock
  let rests = $state(false), up = $state(false), scrollY = $state(0);
  $effect(() => { void things[0]?.id; rests = false; if (!up) return; const at = setTimeout(() => (rests = true), 4000); return () => clearTimeout(at); });
</script>

<svelte:window bind:scrollY />

{#if things.length && !stack.open && prefs.tab === 0}
  <!-- on the body: inside the page it would move with it, from place to place -->
  <button type="button" {@attach (el) => { up = false; document.body.append(el); }} class="fixed inset-x-0 bottom-[calc(max(env(safe-area-inset-bottom),8px)+var(--dock-h)-28px)] z-20 mx-auto h-18 w-[min(72%,300px)] transition-[translate] duration-[var(--d-move)] ease-[var(--ease-out)] {scrollY > 24 ? 'translate-y-36' : rests ? 'translate-y-3' : ''} {up ? '' : 'pointer-events-none'}" aria-haspopup="dialog" aria-label="{t.pile.label(num(things.length))}. {things[0].title}" onclick={() => { haptic(); open = true; }} ontouchstart={(e) => (y = e.touches[0].clientY)} ontouchend={lift} in:fly|global={{ y: 90, delay: 900, duration: dur('--d-move'), easing: spring }} out:fly={{ y: 90, duration: up ? dur('--d-leave') : 0 }} onintroend={() => (up = true)} data-testid="pile">
    {#if things.length > 2}<i class="edge" style="translate: -10px -11px; rotate: -4deg"></i>{/if}
    {#if things.length > 1}<i class="edge" style="translate: 9px -7px; rotate: 3deg"></i>{/if}
    <span class="edge text-callout num flex justify-center px-5 pt-2.5 font-medium" style="rotate: -1.2deg">{#key things[0].id}<span class="truncate" in:fly={{ y: 12, duration: dur('--d-settle') }}>{things[0].title}</span>{/key}</span>
  </button>
{/if}

<Floating bind:open title={top?.title ?? ''} bare testid="pile-card" pile={{ id: top?.id ?? '', more: things.length - 1, next }}>
  {#if top}
    <div class="flex flex-col p-6" data-testid="say-{top.kind}">
      {#if top.kind === 'badge' && badge !== null}
        <div class="grid justify-items-center pt-3 pb-5"><Medal id={badge} earned size={128} land /></div>
        {@render words(badge === 'photo' ? t.badges.photo : t.badges.days(num(badge)), badge === 'photo' ? t.badges.photoLine : t.badges.line, true)}
        <Button variant="primary" size="lg" full class="mt-6" onclick={done} data-testid="moment-done">{t.badges.done}</Button>
      {:else if top.kind === 'checkin'}
        {@render words(top.title, t.pile.weekLine)}
        <Button variant="primary" size="lg" full class="mt-6" onclick={() => go(() => (cards.checkin = view.today))} data-testid="checkin-open">{t.pile.checkin}</Button>
      {:else if top.kind === 'back'}
        {@render words(top.title, line)}
        <Button variant="primary" size="lg" full class="mt-6" onclick={() => go(() => (cards.add = true))} data-testid="back-add">{t.today.nothingAction}</Button>
      {:else if top.kind === 'requests'}
        {@render words(top.title, t.pile.requestsLine)}
        <Button variant="primary" size="lg" full class="mt-6" onclick={() => go(() => (cards.friends = true))} data-testid="requests-open">{t.pile.requestsGo}</Button>
      {:else if top.kind === 'guide'}
        {@render words(top.title, line)}
        <div class="relative mt-5 h-3" aria-hidden="true" data-testid="guide-track">
          <span class="bg-track absolute inset-x-0 top-1 h-1 rounded-full"></span>
          <span class="bg-ink absolute inset-x-0 top-1 h-1 origin-left rounded-full" style:scale="{part} 1"></span>
          <i class="absolute top-0 size-3 rounded-full {part === 1 ? 'bg-done' : 'bg-ink'}" style:left="calc({part * 100}% - {part * 12}px)"></i>
        </div>
        <Button size="lg" full class="mt-6" onclick={done} data-testid="guide-done">{t.badges.done}</Button>
        <Button variant="plain" size="lg" full class="mt-1" onclick={() => { prefs.guideHidden = true; done(); }} data-testid="guide-hide">{t.guide.hide}</Button>
      {:else}
        {@render words(top.title, top.kind === 'easy' ? t.today.easyLine : t.today.gapLine)}
        <div class="mt-3 flex flex-col">
          {#each picks as p (p.item.foodId)}
            <div class="flex min-h-16 items-center gap-3" data-testid="pick">
              <div class="min-w-0 flex-1"><p class="text-body truncate font-medium">{p.item.name}</p><p class="text-callout text-ink-2 truncate"><Facts facts={[`${num(p.item.grams ?? 0)} ${t.after.g}`, p.why]} /></p></div>
              <Button size="sm" onclick={(e) => { const { item } = p; done(); onpick(item, e.currentTarget); }} data-testid="pick-add">{p.adds}</Button>
            </div>
          {/each}
        </div>
        {#if written && top.kind === 'protein'}<p class="text-caption text-ink-3 mt-2">{t.pile.written}</p>{/if}
      {/if}
    </div>
  {/if}
</Floating>

{#snippet words(title: string, line: string, mid = false)}
  <div class={mid ? 'text-center' : ''}><h2 class="text-title num text-balance">{title}</h2><p class="text-body text-ink-2 mt-2 text-pretty">{line}</p></div>
{/snippet}

<style>
  .edge { position: absolute; inset: 0; border-radius: 22px; background: var(--surface); box-shadow: 0 0 0 1px var(--line), 0 -4px 18px -6px rgba(13, 14, 16, 0.14); }
</style>
