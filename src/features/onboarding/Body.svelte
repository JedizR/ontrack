<!-- Height and weight on two wheels under one band, kept in cm and kg. They start at the answer, or at the median adult of the sex
     just answered. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import Segmented from '$ui/Segmented.svelte';
  import Wheel from '$ui/Wheel.svelte';
  import { cmToFtIn, ftInToCm, heightText, kgToLb, lbToKg, weightText, type Units } from '$core/units';
  import { LIMITS, START, weightWheel, type Draft } from '$core/draft';
  import * as t from '$words';

  let { d, set, note = $bindable() }: { d: Draft; set: (p: Partial<Draft>) => void; note: string } = $props();

  const round = (x: number, places: number) => Math.round(x * 10 ** places) / 10 ** places;
  const start = START.body[untrack(() => d.sex) ?? 'unspecified'];
  let cm = $state(untrack(() => d.heightCm ?? start.cm)), kg = $state(untrack(() => d.weightKg ?? start.kg));
  const metric = $derived(d.units === 'metric');
  const bounds = $derived(weightWheel(d.units));
  const ftIn = $derived(cmToFtIn(cm));
  const [lo, hi] = LIMITS.heightCm;
  const ok = () => { note = ''; };
  const badHeight = () => { note = t.body.heightRange(heightText(lo, d.units), heightText(hi, d.units)); };

  /** What the wheels show; null where feet and inches reach past what a height can be. */
  export function answer(): Partial<Draft> | null {
    if (cm >= lo && cm <= hi) return { heightCm: round(cm, 1), weightKg: round(kg, 2) };
    badHeight();
    return null;
  }
</script>

<Segmented label={t.body.units} value={d.units} options={[{ value: 'metric' as Units, label: t.body.metric }, { value: 'imperial' as Units, label: t.body.imperial }]} onchange={(units) => { ok(); set({ units }); }} />
<div class="group relative mt-4 grid grid-cols-2 short:mt-2">
  <div class="bg-surface-2 ring-ink absolute inset-x-0 top-[calc(2*var(--wheel-row))] h-[var(--wheel-row)] rounded-sm group-has-[[role=slider]:focus-visible]:ring-2" aria-hidden="true"></div>
  {#if metric}
    <Wheel bind:value={() => Math.round(cm), (v) => (cm = v)} min={lo} max={hi} unit={t.after.cm} band={false} label={t.body.height} testid="wheel-height" onchange={ok} onclamp={badHeight} />
  {:else}
    <div class="flex min-w-0">
      <Wheel bind:value={() => ftIn.ft, (ft) => (cm = ftInToCm(ft, ftIn.inches))} min={3} max={8} unit={t.after.ft} band={false} label={t.body.feet} testid="wheel-height-ft" onchange={ok} />
      <Wheel bind:value={() => ftIn.inches, (inches) => (cm = ftInToCm(ftIn.ft, inches))} min={0} max={11} unit={t.after.in} band={false} label={t.body.inches} testid="wheel-height-in" onchange={ok} />
    </div>
  {/if}
  <Wheel
    bind:value={() => round(metric ? kg : kgToLb(kg), 1), (v) => (kg = metric ? v : lbToKg(v))}
    min={bounds.min} max={bounds.max} decimals={1} unit={metric ? t.after.kg : t.after.lb} band={false} label={t.body.weight} testid="wheel-weight" onchange={ok}
    onclamp={() => { note = t.body.weightRange(weightText(LIMITS.weightKg[0], d.units, 0), weightText(LIMITS.weightKg[1], d.units, 0)); }}
  />
</div>
