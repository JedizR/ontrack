<!-- A list row that goes when it is swiped to the left. A red dot comes out of the edge and grows with the finger into a round
     bin; let go there and it waits for a tap. Further, it leaps out into the word, with a knock, and letting go deletes: the row
     slides out, its plate shrinks to nothing, the rest close up, and ondelete offers Undo. A tap on an open row closes it.
     Only one row is open at a time. -->
<script lang="ts" module>
  let openRow = $state<symbol | null>(null);
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import Trash from '@lucide/svelte/icons/trash-2';
  import { fade } from 'svelte/transition';
  import { swipe } from './swipe';
  import { collapse, dur, haptic } from './haptics';
  import * as t from '$words';

  let { ondelete, testid, children, surface = false }: { ondelete: () => void; testid?: string; children: Snippet; /** on a floating card, not the page */ surface?: boolean } = $props();

  const me = Symbol();
  const OPEN = 68, SIZE = 44, LEAP = 148; // where an open row rests, the round bin, and how far the finger goes for the word
  let w = $state(0);
  let dx = $state(0);
  let base = 0; // where a drag starts from: 0, or -OPEN when open
  let dragging = $state(false);
  let gone = $state(false);
  // this far and letting go deletes
  const armed = $derived(gone || -dx > Math.min(LEAP, w * 0.44));
  $effect(() => { if (armed && dragging) haptic('firm'); });
  const size = $derived(Math.max(0, Math.min(1, (-dx - 10) / (OPEN - 14))));
  // another row opening closes this one
  $effect(() => { if (openRow !== me && !dragging && !gone && dx !== 0) dx = 0; });

  // let go: open or closed by where it is; past half the row, deleted. A cancelled gesture (a second finger, the system
  // taking the touch) only snaps, never deletes
  function snap() {
    dragging = false;
    dx = -dx > OPEN / 2 ? -OPEN : 0;
    openRow = dx ? me : openRow === me ? null : openRow;
  }
  const settle = () => (armed ? remove() : snap());
  // the haptic plays here, inside the touchend or the tap: iOS plays it only from a user's gesture
  function remove() {
    if (gone) return; // a second swipe or tap while it slides out must not delete twice and spoil Undo
    dragging = false;
    if (!armed) haptic('firm');
    gone = true;
    dx = -w;
    openRow = null;
    // the row slides out first; then the list collapses it
    setTimeout(ondelete, dur('--d-settle'));
  }
  const opts = {
    commit: 0,
    onDrag: (d: number) => {
      if (gone) return;
      if (!dragging) { base = dx; openRow = me; }
      dragging = true;
      // a little give past closed, as iOS has
      dx = Math.min(8, base + d);
    },
    onSwipe: settle,
    onCancel: () => { if (!gone) snap(); },
  };
  // an open row's tap closes it instead of opening the meal
  const close = (e: MouseEvent) => {
    if (dx === 0) return;
    e.stopPropagation();
    e.preventDefault();
    dx = 0;
    openRow = null;
  };
</script>

<div
  class="relative -mx-5 touch-pan-y overflow-clip"
  data-no-swipe
  data-testid={testid}
  data-open={dx < 0 || undefined}
  data-gone={gone || undefined}
  bind:clientWidth={w}
  use:swipe={opts}
  in:collapse
  out:collapse={{ leave: true }}
  onintrostart={() => { gone = false; dx = 0; }}
>
  <!-- capture: a tap on an open row closes it before the row's own button sees it -->
  <div
    class="relative {surface ? 'bg-surface' : 'bg-canvas'} px-5"
    style="transform: translateX({dx}px); transition: {dragging ? 'none' : 'transform var(--d-settle) var(--ease-out)'}"
    onclickcapture={close}
  >
    {@render children()}
  </div>
  <!-- after the row in the document, so the row's own button is the first one there -->
  {#if dx < 0}<button
    type="button"
    class="bin bg-alert text-canvas text-callout absolute top-1/2 right-4 flex h-11 items-center justify-center gap-1.5 overflow-hidden rounded-full font-medium"
    class:dragging
    style="width: {armed && !gone ? Math.max(SIZE, -dx - 22) : SIZE}px; scale: {gone ? 0 : 0.18 + 0.82 * size}; opacity: {Math.min(1, -dx / 12)}"
    inert={dx !== -OPEN}
    aria-hidden={dx !== -OPEN}
    aria-label={t.today.delete}
    onclick={remove}
    data-testid="swipe-delete"
  ><Trash size={20} strokeWidth={2} class="flex-none" aria-hidden="true" />{#if armed && !gone}<span in:fade={{ duration: 120 }}>{t.today.delete}</span>{/if}</button>{/if}
</div>

<style>
  .bin { translate: 0 -50%; transform-origin: 100% 50%; transition: scale var(--d-settle) var(--ease-out), width 200ms var(--ease-land), opacity var(--d-press); }
  .bin.dragging { transition: width 200ms var(--ease-land); }
  /* its plate goes down to nothing where it stands */
  [data-gone] :global([data-pic]) { scale: 0; transition: scale var(--d-settle) var(--ease-out); }
</style>
