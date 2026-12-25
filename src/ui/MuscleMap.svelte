<!-- The body, front and back, each muscle shaded by how much it was worked: greys up to ink. With `reached`, the top step
     (in the range) is green. The fills step up one after another when the map arrives. -->
<script lang="ts">
  import { loadBody, muscleOf, type Body } from '$core/tables/body';
  import { MUSCLES, type Muscle } from '$core/engine';

  let { level, sex, label, reached = false, class: cls = '' }: {
    /** 1 a little, 2 well, 3 in the range; a muscle left out is not worked */
    level: Partial<Record<Muscle, 1 | 2 | 3>>;
    sex?: string;
    label: string;
    /** the levels are work done, not planned */
    reached?: boolean;
    class?: string;
  } = $props();

  let body = $state<Body | null>(null);
  let shown = $state(false);
  // grey first, the fills on the frame after the map is drawn, so the transition plays
  $effect(() => { void loadBody(sex).then((b) => { body = b; requestAnimationFrame(() => requestAnimationFrame(() => (shown = true))); }); });

  const fill = $derived(['var(--track)', 'color-mix(in srgb, var(--ink) 30%, var(--track))', 'color-mix(in srgb, var(--ink) 60%, var(--track))', reached ? 'var(--done)' : 'var(--ink)']);
</script>

<div class="grid grid-cols-2 gap-2 {cls}" role="img" aria-label={label} data-testid="muscle-map">
  {#if body}
    {#each [body.front, body.back] as side, s (s)}
      <svg viewBox={side.viewBox} class="h-full min-h-0 w-full" aria-hidden="true">
        {#each Object.entries(side.parts) as [part, paths] (part)}
          {@const m = muscleOf[part]}
          {#each paths as d, k (k)}
            <path {d} class="muscle" style="fill: {fill[shown && m ? (level[m] ?? 0) : 0]}; --i: {m ? MUSCLES.indexOf(m) : 0}" />
          {/each}
        {/each}
        <path d={side.outline} fill="none" stroke="var(--line-strong)" stroke-width="1.5" vector-effect="non-scaling-stroke" />
      </svg>
    {/each}
  {/if}
</div>

<style>
  .muscle { transition: fill var(--d-move) var(--ease-out); transition-delay: calc(var(--i) * 45ms); }
</style>
