<!-- Eating, against the target: one number over a stretch of days, each day over or under, and what it comes to against what
     this person burns. A finger along the chart reads a day in the same place as the average. -->
<script lang="ts">
  import Button from '$ui/Button.svelte';
  import Count from '$ui/Count.svelte';
  import DayChart from '$ui/DayChart.svelte';
  import Floating from '$ui/Floating.svelte';
  import Row from '$ui/Row.svelte';
  import Segmented from '$ui/Segmented.svelte';
  import { cards } from '$ui/cards.svelte';
  import { view } from '$ui/view.svelte';
  import { NEAR } from '$core/day';
  import { proteinBand, dayCounts, roundTarget, U, V } from '$core/engine';
  import { dayTitle, daysBetween, shortDate } from '$core/dates';
  import { num } from '$core/format';
  import type { Account, DayStats } from '$core/progress';
  import type { Plan, Profile } from '$core/records';
  import * as t from '$words';
  import Range from './Range.svelte';

  let { open = $bindable(false), range = $bindable(), ranges, from, acct, plan, profile }: {
    open?: boolean; range: number; ranges: number[]; /** the first day looked at */ from: string; acct: Account; plan: Plan; profile: Profile;
  } = $props();

  let what = $state<'kcal' | 'protein'>('kcal');
  const kcal = $derived(what === 'kcal');
  const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  const today = $derived(view.today);
  const weeks = $derived(acct.weeks(today, Math.ceil((daysBetween(from, today) + 1) / U.daysPerWeek) + 1).filter((w) => w.days.some((d) => d.date >= from)));
  const days = $derived(weeks.flatMap((w) => w.days).filter((d) => d.date >= from));
  const full = $derived(days.filter((d) => d.complete));
  const daily = $derived(days.length <= 5 * U.daysPerWeek);

  const band = $derived(proteinBand(plan.proteinG));
  const inBand = (g: number) => g >= band[0] && g <= band[1];
  const eaten = (d: DayStats) => (kcal ? d.intake : d.protein);
  const items = $derived(daily
    ? days.map((d) => ({ value: d.items ? eaten(d) : null, target: kcal ? d.target : plan.proteinG, part: !d.complete, reached: kcal ? d.onTrack : inBand(d.protein), over: kcal && d.intake - d.target >= NEAR }))
    : weeks.map((w) => { const v = kcal ? w.meanIntake : w.meanProtein, target = kcal ? w.meanTarget : plan.proteinG; return { value: v, target, reached: v != null && (kcal ? dayCounts(plan.goal, v, target, profile.sex) : inBand(v)), over: kcal && v != null && v - target >= NEAR }; }));

  const avg = $derived.by(() => { const v = mean(full.map(eaten)); return v == null ? null : Math.round(v); });
  const target = $derived(kcal ? Math.round(mean(full.map((d) => d.target)) ?? 0) : plan.proteinG);
  const say = (v: number, of: number) => t.progress.vsTarget(Math.round(v - of), num(Math.abs(Math.round(v - of))));
  const burn = $derived(acct.maintenance(today));
  const balance = $derived(avg == null || !burn ? null : roundTarget(avg - roundTarget(burn.kcal)));

  let at = $state<number | null>(null);
  // the day under the finger; before there is an average, the last day with anything on it
  const day = $derived.by(() => { if (at != null || avg != null) return at; const i = items.map((x) => !!x.value).lastIndexOf(true); return i < 0 ? null : i; });
  const shown = $derived.by(() => {
    const one = day == null ? null : items[day];
    if (!one) return { label: kcal ? t.progress.eaten : t.progress.proteinAvg, value: avg, line: avg == null ? t.progress.intakeNone : kcal ? say(avg, target) : t.progress.inRange(num(full.filter((d) => inBand(d.protein)).length), num(full.length)) };
    const label = daily ? dayTitle(days[day!].date) : t.progress.weekOf(shortDate(weeks[day!].start));
    return { label, value: one.value == null ? null : Math.round(one.value), line: one.value == null ? '' : 'part' in one && one.part ? t.progress.partDay : say(one.value, one.target) };
  });
</script>

<Floating bind:open title={t.progress.food} testid="food-card">
  <Segmented bind:value={() => what, (v) => { what = v; at = null; }} options={[{ value: 'kcal', label: t.progress.calories }, { value: 'protein', label: t.today.protein }]} label={t.progress.metricLabel} />
  {#if shown.value != null || at != null}<p class="text-caption text-ink-2 mt-3" data-testid="food-label">{shown.label}</p>
  <p class="text-display num min-h-[1.05em]" data-testid="food-value">{#if shown.value != null}<!-- the average stays counted while a finger reads a day in its place -->{#if avg != null}<span class={at != null ? 'hidden' : ''}>{#key what}<Count value={avg} from={0} />{/key}</span>{/if}{#if day != null}{num(shown.value)}{/if}<span class="text-callout text-ink-3 font-normal tracking-normal">{' '}{kcal ? t.after.kcal : t.after.g}</span>{/if}</p>{/if}
  <p class="text-callout text-ink-2 num {shown.value == null && at == null ? 'mt-4' : ''}" data-testid="food-line">{shown.line}</p>
  <div class="mt-2">
    {#key `${what}${range}`}<DayChart {items} least={kcal ? target * (1 - V.onTrackBand.loseMin) : plan.proteinG * (1 - V.proteinOnTrack)} target={t.progress.targetLine} from={shortDate(daily ? from : weeks[0].start)} to={shortDate(today)} label={kcal ? t.progress.kcalChart : t.progress.proteinChart} onscrub={(i) => (at = i)} />{/key}
  </div>
  <Range bind:value={range} options={ranges} />
  {#if avg == null}
    <Button full class="mt-3" onclick={() => { open = false; cards.add = true; }} data-testid="food-add">{t.shell.add}</Button>
  {:else}
    <div class="border-line mt-2 border-t pt-1">
      {#if !kcal}<Row title={t.progress.protein} value={num(plan.proteinG)} unit={t.after.gADay} testid="food-target" />
      {:else if burn}
        <Row title={t.progress.burn} caption={t.progress.burnFrom[burn.from]} value={num(roundTarget(burn.kcal))} unit={t.after.kcalDay} testid="food-burn" />
        {#if balance != null}<Row title={t.progress.balance} caption={t.progress.balanceLine} value={`${balance > 0 ? '+' : balance < 0 ? '-' : ''}${num(Math.abs(balance))}`} unit={t.after.kcalDay} testid="food-balance" />{/if}
      {/if}
    </div>
  {/if}
</Floating>
