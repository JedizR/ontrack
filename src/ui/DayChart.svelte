<!-- Bars for calories and protein, a day or a week each: ink, green once on track, faint when not fully logged, with its
     target as a hairline across its slot. Touch or drag to read one. -->
<script lang="ts">
  import Facts from './Facts.svelte';
  import * as t from '$words';

  type Item = { value: number | null; target: number; reached?: boolean; faint?: boolean; facts: string[] };
  let { bars, from, to, label }: { bars: Item[]; from: string; to: string; label: string } = $props();

  const H = 140;
  let w = $state(320);
  let at = $state<number | null>(null);
  const drawn = $derived(bars.some((b) => b.value));
  const top = $derived(Math.max(1, ...bars.flatMap((b) => [b.value ?? 0, b.target])) * 1.08);
  const y = (v: number) => H - (v / top) * (H - 4);
  const slot = $derived(w / Math.max(1, bars.length));
  const width = $derived(Math.max(2, Math.min(28, slot * 0.62)));
  const scrub = (e: PointerEvent) => {
    const i = Math.floor((e.clientX - (e.currentTarget as Element).getBoundingClientRect().left) / slot);
    at = Math.max(0, Math.min(bars.length - 1, i));
  };
</script>

<div bind:clientWidth={null, (v) => { if (v) w = v; }} data-testid="day-chart">
  <p class="text-caption text-ink-2 num h-5 truncate" aria-live="polite" data-testid="chart-read">{#if at != null && bars[at]}<Facts facts={bars[at].facts} />{/if}</p>
  <svg width={w} height={H} role="img" aria-label={label} class="block touch-pan-y select-none" data-no-swipe onpointerdown={scrub} onpointermove={scrub}>
    <line x1="0" x2={w} y1={H - 0.5} y2={H - 0.5} class="stroke-line" />
    {#if drawn}
      {#each bars as b, i (i)}
        {#if b.value}<rect x={(i + 0.5) * slot - width / 2} {width} y={y(b.value)} height={H - y(b.value)} rx={Math.min(6, width / 2)} class="grow-up {b.reached ? 'fill-done' : 'fill-ink'} {b.faint || (at != null && at !== i) ? 'opacity-30' : ''}" style="--i: {Math.min(i, 20)}" data-testid="bar" />{/if}
      {/each}
      <path d={bars.map((b, i) => `M${i * slot},${y(b.target)}h${slot}`).join('')} class="stroke-ink-3" data-testid="chart-target" />
    {:else}
      <text x={w / 2} y={H / 2} text-anchor="middle" class="fill-ink-3 text-callout" data-testid="chart-empty">{t.progress.noData}</text>
    {/if}
  </svg>
  <div class="text-caption text-ink-3 mt-1 flex justify-between"><span>{from}</span><span>{to}</span></div>
</div>
