<!-- A thin meter: ink on the way, green once in its zone. -->
<script lang="ts">
  let { value, target, zone, label }: { value: number; target: number; zone?: [number, number]; /** the same in words */ label: string } = $props();
  const reached = $derived(!!zone && value >= zone[0] && value <= zone[1]);
  const pct = $derived(target > 0 ? Math.min(100, Math.max(0, (value / target) * 100)) : 0);
</script>

<div class="bg-track h-1 overflow-hidden rounded-full" role="progressbar" aria-valuemin={0} aria-valuemax={Math.round(target)} aria-valuenow={Math.round(Math.min(value, target))} aria-label={label} aria-valuetext={label} data-reached={reached}>
  <div class="h-full origin-left rounded-full transition-[scale,background-color] duration-[var(--d-count)] ease-[var(--ease-out)] {reached ? 'bg-done' : 'bg-ink'}" style="scale: {pct / 100} 1"></div>
</div>
