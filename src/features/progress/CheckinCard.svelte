<!-- The weekly check-in, open any day. Before it is due: when it comes and what it still needs. When it is due: a story,
     a tap a page. Your three weeks, your weight, what you burn, then the target it asks for, and Use or Keep. The answer is
     one tap from any page. A new target taken draws your weight on to where it should go (Ahead). One already made opens on
     what was decided and can be walked through again. -->
<script lang="ts">
  import { tick, untrack } from 'svelte';
  import Bar from '$ui/Bar.svelte';
  import Button from '$ui/Button.svelte';
  import Count from '$ui/Count.svelte';
  import Floating from '$ui/Floating.svelte';
  import Row from '$ui/Row.svelte';
  import TrendChart from '$ui/TrendChart.svelte';
  import { cards } from '$ui/cards.svelte';
  import { dot } from '$ui/dot';
  import { view } from '$ui/view.svelte';
  import { toast } from '$ui/toast.svelte';
  import { dur, haptic } from '$ui/haptics';
  import { db } from '$data/store.svelte';
  import { decideCheckin } from '$data/actions';
  import { dayOn } from '$data/day';
  import { accountOf, type Account } from '$core/progress';
  import { checkinWhen } from '$core/checkin-when';
  import { roundTarget, tdeeAvg, U, V, type CheckinResult, type PlanNumbers } from '$core/engine';
  import { dayPhotos, evenEee, kgPerWeek, planFor, targetWith, trainingDayEee } from '$core/day';
  import { addDays, dayTitle, dayTitleShort, daysBetween, shortDate } from '$core/dates';
  import { num } from '$core/format';
  import { ids, type Checkin } from '$core/records';
  import { kgToLb, weightText } from '$core/units';
  import * as t from '$words';
  import Ahead from './Ahead.svelte';
  import DayPlate from './DayPlate.svelte';
  import PlateKey from './PlateKey.svelte';
  import WaitLine from './WaitLine.svelte';
  import { outcomeOf, waitText } from './say';

  type Page = 'days' | 'weight' | 'burn' | 'target';
  // read once as it opens (and after a weigh-in), so a sync arriving mid-way cannot change the numbers under the user
  let shown = $state.raw<{ date: string; result: CheckinResult; stored?: Checkin; acct: Account; photos: Map<string, string> } | null>(null);
  let step = $state<'soon' | 'weigh' | Page>('soon');
  let trail = $state<(typeof step)[]>([]); // the pages gone through, for Back
  let set = $state(false); // the new target was taken, just now
  // one decision per opening: a second tap while the card leaves must not write a second plan
  let decided = false;

  const today = $derived(view.today);
  const profile = $derived(db.get('profile', 'profile'));
  const checkins = $derived(db.live('checkin').map((r) => r.data).sort((a, b) => b.date.localeCompare(a.date)));
  const when = $derived(profile ? checkinWhen(db.live('plan'), profile.checkinWeekday, today, checkins.map((c) => c.date)) : null);

  function read(date: string) {
    const stored = db.get('checkin', ids.checkin(date)), acct = accountOf(db);
    const result = stored ? { stats: stored.stats, proposal: stored.proposal } : acct?.checkinOn(date);
    if (!acct || !result) return void (cards.checkin = null);
    shown = { date, result, acct, stored: stored ? $state.snapshot(stored) : undefined, photos: dayPhotos(db.live('meal')) };
    [set, decided, trail] = [false, false, []];
  }
  $effect(() => {
    if (!cards.checkin) return;
    const date = cards.checkin;
    untrack(() => {
      read(date);
      step = date !== today ? 'target' : !when?.due ? 'soon' : db.get('weight', ids.weight(date)) ? 'days' : 'weigh';
    });
  });
  async function weigh() {
    const date = shown!.date;
    await (await import('$features/log/weigh')).weighIn(date);
    if (!cards.checkin || !db.get('weight', ids.weight(date))) return;
    read(date);
    if (step === 'weigh') step = 'days';
  }

  // ----- what it has to say -----
  const s = $derived(shown?.result.stats);
  const reason = $derived(shown?.result.proposal.reason);
  // the plan the check-in would replace: the one in effect the next day, other than a plan it made itself
  const current = $derived(shown ? planFor(db.live('plan').filter((p) => p.id !== shown?.stored?.planId), addDays(shown.date, 1)) : null);
  const goal = $derived(current?.goal ?? 'gain');
  const deciding = $derived(!!shown && !shown.stored && !set && (reason === 'raise' || reason === 'lower'));
  const pages = $derived<Page[]>(['days', ...(s?.ratePctPerWeek != null ? ['weight' as const] : []), ...(s?.tdeeObserved != null ? ['burn' as const] : []), 'target']);
  const at = $derived(pages.indexOf(step as Page));
  function go(p: typeof step) {
    haptic('soft');
    if (step !== 'weigh') trail.push(step); // asked once
    step = p;
  }
  function back() {
    const p = trail.pop()!;
    if (p === 'soon') read(today);
    step = p;
  }

  // the three weeks it read, a week a line
  const window = $derived(shown ? Array.from({ length: V.rateWindowDays }, (_, i) => addDays(shown!.date, i + 1 - V.rateWindowDays)) : []);

  const metric = $derived(profile?.units !== 'imperial');
  const unit = $derived(metric ? t.after.kg : t.after.lb);
  const inUnit = (kg: number) => (metric ? kg : kgToLb(kg));
  const signed = (v: number) => `${v > 0 ? '+' : v < 0 ? '-' : ''}${num(Math.abs(v), 1)}`;
  const trendKg = $derived(shown?.acct.trendOn(shown.date) ?? current?.weightKg ?? 0);
  const tenth = (v: number) => Math.round(v * 10) / 10 || 0;
  /** what a plan's targets do to the weight in a week, down as less than nothing */
  const pace = (p: PlanNumbers) => (p.goal === 'lose' ? -1 : 1) * kgPerWeek(p, profile?.sex ?? 'unspecified', profile?.calorieMode ?? 'matched');
  const AHEAD = 4 * U.daysPerWeek; // how far the new target is drawn on
  const points = $derived((shown?.acct.points ?? []).filter((p) => window.includes(p.date)).map((p) => ({ day: daysBetween(window[0], p.date), value: inUnit(p.kg), trend: inUnit(p.trend) })));

  // eaten, less what the weight took, is what was burned: rounded so the lines add up on the page
  const sum = $derived.by(() => {
    if (s?.tdeeObserved == null || s.meanIntake == null) return null;
    const ate = roundTarget(s.meanIntake), burned = roundTarget(s.tdeeObserved);
    return { ate, burned, kept: ate - burned };
  });

  /** A plan's targets as Your plan shows them: training and rest days in matched mode with training, else one. */
  function figures(p: PlanNumbers) {
    const sex = profile?.sex ?? 'unspecified', train = trainingDayEee(p);
    return profile?.calorieMode !== 'even' && train > 0
      ? { main: targetWith(p, sex, train), rest: targetWith(p, sex, 0) }
      : { main: targetWith(p, sex, evenEee(p)), rest: null };
  }
  const shownPlan = $derived(shown?.stored?.decision === 'kept' ? current : (shown?.result.plan ?? (shown?.stored?.planId ? db.get('plan', shown.stored.planId) : undefined) ?? current));
  const now = $derived(shownPlan ? figures(shownPlan) : null);
  const was = $derived(current ? figures(current) : null);
  const moves = $derived(!!now && !!was && now.main !== was.main);
  const label = $derived(shown?.stored?.decision === 'accepted' ? t.checkin.tookIt : shown?.stored?.decision === 'kept' ? t.checkin.keptIt : moves ? (now?.rest != null ? t.checkin.onTraining : t.checkin.everyDay) : t.checkin.stays);

  const why = $derived.by(() => {
    if (!s || !reason) return '';
    if (reason === 'need_data') return t.checkin.needData(num(s.weighIns), num(V.minWeighIns), num(V.minSpanDays));
    if (reason === 'on_track') return t.checkin.onTrack[goal];
    if (reason === 'adherence') {
      const gap = num(roundTarget(Math.abs(s.meanTarget - (s.meanIntake ?? 0))));
      return goal === 'lose' ? t.checkin.adherenceOver(gap) : t.checkin.adherenceUnder(gap);
    }
    const pace = t.checkin.pace[goal][reason];
    return s.tdeeObserved == null ? t.checkin.rateOnly(pace) : t.checkin.cause[reason](pace);
  });

  // ----- before it is due -----
  const needs = $derived(shown && when ? shown.acct.checkinNeeds(when.next, today) : null);
  const weighed = $derived(!!db.get('weight', ids.weight(today)));

  // ----- deciding -----
  const close = () => { cards.checkin = null; };
  let figure = $state<HTMLElement>();
  async function use() {
    if (!shown || decided) return;
    decided = true;
    decideCheckin(shown.date, shown.result, 'accepted');
    haptic('done');
    // the number leaves the sum it was in and stands alone
    const a = figure?.getBoundingClientRect();
    set = true;
    await tick();
    const b = figure?.getBoundingClientRect();
    if (a && b?.width) figure!.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width})` }, { transform: 'none' }], { duration: dur('--d-count'), easing: 'cubic-bezier(0.3, 1.3, 0.5, 1)' });
  }
  function leave(decision?: 'kept') {
    if (shown && !shown.stored && !decided) {
      decided = true;
      haptic();
      decideCheckin(shown.date, shown.result, decision);
      if (decision) toast(t.checkin.keptIt);
    }
    close();
  }
</script>

{#snippet way()}
  {#if at >= 0 && !set}
    <!-- how far the story is: a stop a page, the dot on this one -->
    <span class="relative mr-1 flex self-center" aria-hidden="true" {@attach dot()} data-testid="checkin-way">
      <span class="bg-track absolute inset-x-2 top-1/2 -mt-px h-0.5 rounded-full"></span>
      {#each pages as p (p)}<i class="relative grid size-4.5 place-items-center" aria-current={p === step ? 'page' : undefined}><i class="bg-line-strong size-1.5 rounded-full"></i></i>{/each}
    </span>
  {/if}
{/snippet}

{#snippet footer()}
  {#if step === 'weigh'}
    <Button variant="primary" size="lg" full onclick={weigh} data-testid="checkin-weigh">{t.weigh.action}</Button>
    <Button variant="plain" full class="mt-1" onclick={() => go('days')} data-testid="checkin-skip">{t.checkin.skip}</Button>
  {:else if step === 'soon'}
    <Button variant="primary" size="lg" full onclick={weigh} data-testid="checkin-weigh">{t.weigh.action}</Button>
  {:else if step !== 'target'}
    <Button variant="primary" size="lg" full onclick={() => go(pages[at + 1])} data-testid="checkin-next">{t.checkin.next}</Button>
    <Button variant="plain" full class="mt-1" onclick={() => go('target')} data-testid="checkin-end">{t.checkin.toEnd}</Button>
  {:else if deciding && now && was}
    <Button variant="primary" size="lg" full onclick={use} data-testid="checkin-use">{t.checkin.use(num(now.main))}</Button>
    <Button variant="plain" full class="mt-1" onclick={() => leave('kept')} data-testid="checkin-keep">{t.checkin.keep(num(was.main))}</Button>
  {:else}
    <Button variant="primary" size="lg" full onclick={() => leave()} data-testid="checkin-done">{t.checkin.done}</Button>
    {#if shown?.stored}<Button variant="plain" full class="mt-1" onclick={() => go('days')} data-testid="checkin-again">{t.checkin.again}</Button>{/if}
  {/if}
{/snippet}

{#snippet caption(text: string)}<p class="text-caption text-ink-2">{text}</p>{/snippet}

<Floating
  bind:open={() => !!cards.checkin && !!shown, (v) => { if (!v) close(); }}
  title={set ? t.checkin.set : at >= 0 ? (shown?.stored && step === 'target' ? dayTitleShort(shown.date) : t.checkin.steps[step as Page]) : t.checkin.title}
  {step}
  testid="checkin-sheet"
  onback={trail.length && !set ? back : undefined}
  backLabel={t.checkin.title}
  trailing={way}
  footer={step === 'soon' && weighed ? undefined : footer}
>
  {#if !shown || !s}
    <!-- nothing to show -->
  {:else if step === 'weigh'}
    <p class="text-body">{t.checkin.weighFirst}</p>

  {:else if step === 'soon' && when && needs}
    <p class="text-body num font-medium" data-testid="checkin-when">{waitText(when.next, today)}</p>
    <WaitLine from={when.from} {today} next={when.next} />
    <div data-testid="checkin-need"><Row title={t.checkin.weighIns} value={t.checkin.of(num(Math.min(needs.weighIns, V.minWeighIns)), num(V.minWeighIns))} /><Bar value={needs.weighIns} target={V.minWeighIns} zone={[V.minWeighIns, Infinity]} label={t.checkin.weighIns} /></div>
    <div class="mt-1"><Row title={t.checkin.fullDays} caption={t.checkin.fullLine} value={t.checkin.of(num(Math.min(needs.days, V.minCompleteDays)), num(V.minCompleteDays))} /><Bar value={needs.days} target={V.minCompleteDays} zone={[V.minCompleteDays, Infinity]} label={t.checkin.fullDays} /></div>
    <p class="text-callout text-ink-2 mt-4" data-testid="checkin-rule">{t.checkin.rule(num(V.minWeighIns), num(V.minSpanDays))}</p>
    {#if checkins.length}
      <h3 class="text-subhead border-line mt-5 border-t pt-4">{t.progress.checkinsPast}</h3>
      {#each checkins as c (c.date)}<Row title={dayTitle(c.date)} caption={outcomeOf(c)} chevron onclick={() => { read(c.date); go('target'); }} testid="checkin-row" />{/each}
    {/if}

  {:else if step === 'days'}
    {@render caption(t.checkin.fullDays)}
    <p class="text-display num"><Count value={s.completeDays} from={0} /><span class="text-callout text-ink-3 font-normal tracking-normal">{' '}{t.after.of(num(s.days))}</span></p>
    <div class="short:mt-1.5 short:gap-y-0.5 mt-3 grid grid-cols-7 gap-y-1.5" data-testid="checkin-days">{#each window as d, i (d)}{@const day = d < (shown.acct.first ?? d) ? null : shown.acct.day(d)}<span class="rise" style="--i: {i * 0.7}">{#if day?.items}<DayPlate {day} photo={shown.photos.get(d)} />{:else}<i class="bg-line-strong mx-auto mt-5 block size-1 rounded-full"></i>{/if}</span>{/each}</div>
    <p class="text-body short:mt-2 mt-4" data-testid="checkin-ate">{s.meanIntake == null ? t.checkin.ateNone : t.checkin.ate(num(roundTarget(s.meanIntake)))}</p>
    <div class="short:hidden"><PlateKey /></div>
    {#if s.tdeeObserved == null && s.ratePctPerWeek != null && s.meanIntake != null}<p class="text-callout text-ink-2 mt-1">{t.checkin.tooFew(num(V.minCompleteDays))}</p>{/if}

  {:else if step === 'weight' && s.ratePctPerWeek != null}
    {@render caption(t.checkin.weightWeek)}
    <p class="text-display num" data-testid="checkin-rate"><Count value={tenth((s.ratePctPerWeek / U.percent) * inUnit(trendKg))} from={0} format={signed} /><span class="text-callout text-ink-3 font-normal tracking-normal">{' '}{unit}</span></p>
    {#if current}<p class="text-callout text-ink-2 num">{t.checkin.plan(`${signed(tenth(inUnit(pace(current))))} ${unit}`)}</p>{/if}
    <div class="mt-2"><TrendChart {points} span={V.rateWindowDays - 1} from={shortDate(window[0])} to={shortDate(shown.date)} label={t.progress.chart(shortDate(window[0]), shortDate(shown.date), num(inUnit(trendKg), 1))} /></div>

  {:else if step === 'burn' && sum && current}
    <div class="rise" style="--i: 1"><Row title={t.checkin.eaten} value={num(sum.ate)} unit={t.after.kcal} testid="checkin-intake" /></div>
    <div class="rise" style="--i: 6"><Row title={sum.kept > 0 ? t.checkin.kept : sum.kept < 0 ? t.checkin.gave : t.checkin.held} value={`${sum.kept > 0 ? '-' : sum.kept < 0 ? '+' : ''}${num(Math.abs(sum.kept))}`} unit={t.after.kcal} testid="checkin-stored" /></div>
    <div class="rise border-line mt-1 border-t pt-4" style="--i: 11">
      {@render caption(t.checkin.burned)}
      <p class="text-hero short:text-display num" data-testid="checkin-maintenance"><Count value={sum.burned} from={roundTarget(tdeeAvg(current))} /><span class="text-callout text-ink-3 font-normal tracking-normal">{' '}{t.after.kcal}</span></p>
      <p class="text-callout text-ink-2 num mt-2">{sum.burned === roundTarget(tdeeAvg(current)) ? t.checkin.burnedSame : t.checkin.burnedWas(num(roundTarget(tdeeAvg(current))))}</p>
    </div>

  {:else if step === 'target' && now && was}
    {#if !set}{@render caption(label)}{/if}
    <p class="num flex flex-wrap items-baseline gap-x-2 {set ? 'text-hero short:text-display' : moves ? 'text-display' : 'text-hero'}" data-testid="checkin-proposal">
      {#if moves && !set}<span class="text-ink-3">{num(was.main)}</span><span class="text-body text-ink-3 tracking-normal">{t.after.to}</span>{/if}
      <span bind:this={figure} class="inline-block origin-top-left"><Count value={now.main} from={shown.stored || set ? now.main : was.main} /></span>
      {#if set}<!-- once the number has flown over its place --><span class="rise text-callout text-ink-3 font-normal tracking-normal" style="--i: 6">{now.rest != null ? t.after.kcalTraining : t.after.kcalDay}</span>{/if}
    </p>
    {#if now.rest != null && !set}<p class="text-callout text-ink-2 num mt-1" data-testid="checkin-rest">{moves && was.rest != null ? t.checkin.restMove(num(was.rest), num(now.rest)) : t.plan.onRest(num(now.rest))}</p>{/if}
    {#if set && shown.result.plan && profile && when}
      {@const end = shown.result.plan.goal === 'maintain' ? trendKg : trendKg + (AHEAD / U.daysPerWeek) * pace(shown.result.plan)}
      <p class="rise text-body text-done-ink num mt-1 font-medium" style="--i: 6" data-testid="checkin-from">{t.checkin.starts(num(dayOn(addDays(shown.date, 1))!.target))}</p>
      <div class="rise mt-3" style="--i: 8"><Ahead {points} today={V.rateWindowDays - 1} span={V.rateWindowDays - 1 + AHEAD} end={inUnit(end)} goal={current?.goalWeightKg ? { value: inUnit(current.goalWeightKg), text: t.progress.goalAt(weightText(current.goalWeightKg, profile.units, 1)) } : undefined} from={shortDate(window[0])} to={shortDate(addDays(shown.date, AHEAD))} {unit} /></div>
      <p class="rise text-callout text-ink-2 num mt-2" style="--i: 10" data-testid="checkin-after">{t.checkin.nextAfter(dayTitleShort(when.next))}</p>
    {:else}
      <p class="text-body mt-4" data-testid="checkin-sentence">{why}</p>
    {/if}
  {/if}
</Floating>
