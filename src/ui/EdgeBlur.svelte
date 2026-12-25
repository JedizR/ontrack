<!-- The page goes out of focus towards an edge, so what stands there is read without a bar, a line or a box: the title over
     the top, the dock over the bottom. Four thin blurs, each stronger and closer to the edge, so no line shows where it
     starts, and a breath of the page's own colour for the words. With nothing under it yet it is away: a page at rest is sharp. -->
<script lang="ts">
  let { edge, away = false, class: cls = '' }: { edge: 'top' | 'bottom'; /** nothing has gone under it */ away?: boolean; class?: string } = $props();
</script>

<div class="edge {cls}" class:bottom={edge === 'bottom'} class:away aria-hidden="true"><i></i><i></i><i></i><i></i><b></b></div>

<style>
  .edge { position: absolute; inset: 0; pointer-events: none; --to: bottom; }
  .bottom { --to: top; }
  i, b { position: absolute; inset: 0; transition: opacity var(--d-settle); }   /* each its own: under a see-through parent a blur sees nothing */
  i { -webkit-backdrop-filter: blur(var(--r)); backdrop-filter: blur(var(--r)); -webkit-mask-image: linear-gradient(to var(--to), black var(--a), transparent var(--b)); mask-image: linear-gradient(to var(--to), black var(--a), transparent var(--b)); }
  i:nth-child(1) { --r: 1px; --a: 78%; --b: 100%; }
  i:nth-child(2) { --r: 3px; --a: 64%; --b: 94%; }
  i:nth-child(3) { --r: 8px; --a: 50%; --b: 86%; }
  i:nth-child(4) { --r: 18px; --a: 30%; --b: 76%; }
  b { background: var(--canvas); opacity: 0.88; -webkit-mask-image: linear-gradient(to var(--to), black 48%, transparent 97%); mask-image: linear-gradient(to var(--to), black 48%, transparent 97%); }
  .away > * { opacity: 0; }
</style>
