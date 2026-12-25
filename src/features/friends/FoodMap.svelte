<!-- The food map: every shared meal where it was eaten, as photo pins, on a plain grey map. MapLibre and its tiles load only
     when this opens. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import type { Map as MapLibre } from 'maplibre-gl';
  import LocateFixed from '@lucide/svelte/icons/locate-fixed';
  import Maximize from '@lucide/svelte/icons/maximize';
  import Floating from '$ui/Floating.svelte';
  import Button from '$ui/Button.svelte';
  import { cards } from '$ui/cards.svelte';
  import { friends, refreshMeals, shared, whoOf } from '$data/friends.svelte';
  import { prefs } from '$data/prefs.svelte';
  import { clusterPins, currentPosition, type Position } from '$data/geo';
  import type { SharedMeal } from '$data/backend/types';
  import { num } from '$core/format';
  import * as t from '$words';
  import Avatar from './Avatar.svelte';
  import Photo from './Photo.svelte';

  let { open = $bindable(), onopen }: { open: boolean; onopen: (meals: SharedMeal[]) => void } = $props();

  let status = $state<'loading' | 'ready' | 'offline' | 'nogl' | 'failed'>('loading');
  let map = $state.raw<MapLibre | null>(null);
  let frame = $state(0);   // moves with the map, so the pins follow it
  let zoom = $state(1.5), tries = $state(0);
  let here = $state<Position | null>(null);
  let note = $state<'ask' | 'off' | null>(null);
  const pins = $derived(shared());
  const clusters = $derived(clusterPins(pins, zoom).reverse()); // the newest drawn last, on top

  function webgl() {
    try {
      const gl = document.createElement('canvas').getContext('webgl2') ?? document.createElement('canvas').getContext('webgl');
      gl?.getExtension('WEBGL_lose_context')?.loseContext(); // Safari allows only a few live contexts
      return !!gl;
    } catch { return false; }
  }

  // drawn when its box is on screen, gone with it; `tries` makes a new box
  const draw = (container: HTMLElement) => untrack(() => {
    let gone = false, styled = false, m: MapLibre | undefined;
    status = !navigator.onLine ? 'offline' : webgl() ? 'loading' : 'nogl';
    note = here = null;
    if (status === 'loading') void Promise.all([import('maplibre-gl'), import('maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'), import('maplibre-gl/dist/maplibre-gl.css')]).then(([lib, worker]) => {
      if (gone) return;
      lib.setWorkerUrl(worker.default);
      m = map = new lib.Map({
        container,
        style: `https://tiles.openfreemap.org/styles/${document.documentElement.dataset.theme === 'dark' ? 'dark' : 'positron'}`, // free, no key
        center: [-new Date().getTimezoneOffset() / 4, 20], // nothing shared yet: the phone's part of the world, 15 degrees an hour
        zoom: 1.5, attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false,
      });
      m.addControl(new lib.AttributionControl({ compact: false }), 'top-left'); // the cross stands at the foot
      m.touchZoomRotate.disableRotation();
      m.on('move', () => frame++);
      m.on('moveend', () => (zoom = m!.getZoom()));
      // a style that never loads is a failed map; a tile that fails later is not
      m.once('style.load', () => (styled = true));
      m.once('load', () => (status = 'ready'));
      m.on('error', () => { if (!styled) status = navigator.onLine ? 'failed' : 'offline'; });
    }).catch(() => { if (!gone) status = navigator.onLine ? 'failed' : 'offline'; });
    return () => { gone = true; map = null; m?.remove(); };
  });

  function fit(duration = 600) {
    if (!map || !pins.length) return;
    const lng = pins.map((p) => p.lng), lat = pins.map((p) => p.lat);
    map.fitBounds([[Math.min(...lng), Math.min(...lat)], [Math.max(...lng), Math.max(...lat)]], { padding: { top: 150, bottom: 72, left: 56, right: 56 }, maxZoom: 14, duration });
  }
  let fitted: MapLibre | null = null; // each new map starts on what is shared, once that has arrived
  $effect(() => { if (map && pins.length && fitted !== map) { fitted = map; untrack(() => fit(0)); } });
  async function locate(asked = false) {
    if (!prefs.locationOk && !asked) return void (note = 'ask');
    prefs.locationOk = true;
    note = null;
    const r = await currentPosition();
    if (r === 'denied') note = 'off';
    if (typeof r !== 'object' || !map) return;
    here = r;
    map.flyTo({ center: [r.lng, r.lat], zoom: Math.max(zoom, 13) });
  }
  /** Where a place is on screen, or null when it is well outside. `_`: runs again as the map moves. */
  function at(p: Position, _: number) {
    const { x, y } = map!.project([p.lng, p.lat]), box = map!.getContainer();
    return x < -64 || y < -16 || x > box.clientWidth + 64 || y > box.clientHeight + 100 ? null : `transform: translate3d(${x}px, ${y}px, 0)`;
  }

  const message = $derived.by((): { text: string; action?: string; run?: () => void } | null => {
    if (status === 'offline') return { text: t.social.mapOffline };
    if (status === 'nogl') return { text: t.social.noGl };
    if (status === 'failed') return { text: t.social.mapFailed, action: t.social.retry, run: () => tries++ };
    if (status !== 'ready') return null;
    if (friends.status === 'auth') return { text: t.social.signedOut, action: t.social.signIn, run: () => (cards.signin = true) };
    if (note === 'ask') return { text: t.social.locateNote, action: t.social.continue, run: () => void locate(true) };
    if (note === 'off') return { text: t.social.locateOff };
    return pins.length ? null : { text: t.social.mapEmpty };
  });
</script>

<svelte:window ononline={() => { if (status === 'offline') tries++; }} />

{#snippet round(label: string, testid: string, onclick: () => void, Icon: typeof LocateFixed)}
  <button type="button" class="press bg-surface shadow-float grid size-12 place-items-center rounded-full" aria-label={label} {onclick} data-testid={testid}><Icon size={22} strokeWidth={2} aria-hidden="true" /></button>
{/snippet}

<Floating bind:open title={t.social.map} full bare testid="food-map">
  <div class="map relative h-full overflow-hidden" data-no-drag>
    {#key tries}<div class="absolute inset-0"><div class="size-full" {@attach draw} data-testid="map-canvas"></div></div>{/key}
    {#if map && status === 'ready'}
      <div class="pointer-events-none absolute inset-0 overflow-hidden" data-testid="pins">
        {#each clusters as { lead, more } (lead.owner + lead.mealId)}
          {@const place = at(lead, frame)}
          {#if place}
            {@const who = whoOf(lead.owner)}
            <div class="absolute top-0 left-0" style={place}>
              <button type="button" class="press shadow-float bg-snow pointer-events-auto absolute size-16 -translate-x-1/2 -translate-y-full rounded-full p-1" aria-label={t.social.pin(who.name, lead.title || t.social.sharedMeal, num(more.length))} onclick={() => onopen([lead, ...more])} data-testid="pin">
                <Photo meal={lead} class="size-full rounded-full" />
                <Avatar name={who.initial} path={who.path} local={who.local} size="sm" class="ring-snow absolute -right-1 -bottom-1 ring-2" />
                {#if more.length}<span class="bg-ink text-canvas text-caption num absolute -top-2 -right-2 rounded-full px-1.5 font-medium" data-testid="pin-more">{t.social.more(num(more.length))}</span>{/if}
              </button>
            </div>
          {/if}
        {/each}
        {#if here}{@const place = at(here, frame)}{#if place}<div class="absolute top-0 left-0" style={place}><span class="bg-ink ring-canvas absolute size-4 -translate-1/2 rounded-full ring-4" role="img" aria-label={t.social.here} data-testid="map-here"></span></div>{/if}{/if}
      </div>
    {/if}
    <div class="pointer-events-none absolute inset-x-0 top-0 flex justify-end p-3 *:pointer-events-auto">
      {#if status === 'ready'}<div class="flex flex-col gap-2.5">{@render round(t.social.locate, 'map-locate', () => void locate(), LocateFixed)}{@render round(t.social.fit, 'map-fit', () => void refreshMeals().then(() => fit()), Maximize)}</div>{/if}
    </div>
    {#if message}
      <div class="bg-surface shadow-float rise absolute inset-x-3.5 bottom-[calc(var(--dock-h)+max(env(safe-area-inset-bottom),8px)+24px)] rounded-xl p-5" role="status" data-testid="map-message">
        <p class="text-body">{message.text}</p>
        {#if message.action}<div class="mt-3 flex gap-2"><Button variant="primary" onclick={message.run}>{message.action}</Button>{#if note === 'ask'}<Button onclick={() => (note = null)}>{t.social.notNow}</Button>{/if}</div>{/if}
      </div>
    {/if}
  </div>
</Floating>

<style>
  /* the credit line, in the theme's colours, clear of the clock and the two buttons */
  .map :global(.maplibregl-ctrl-top-left) { right: 72px; }
  .map :global(.maplibregl-ctrl-attrib) { background: var(--canvas); color: var(--ink-2); }
  .map :global(.maplibregl-ctrl-attrib a) { color: var(--ink-2); }
</style>
