<!-- The weekly check-in: weigh in if today has none, then the old target, the new one counting to its value and why in one
     line; the numbers behind it are a step in. A stored check-in opens on what was decided. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import Floating from '$ui/Floating.svelte';
  import Button from '$ui/Button.svelte';
  import Count from '$ui/Count.svelte';
  import Row from '$ui/Row.svelte';
  import CoachCard from '$ui/CoachCard.svelte';
  import { cards } from '$ui/cards.svelte';
  import { view } from '$ui/view.svelte';
  import { toast } from '$ui/toast.svelte';
  import { haptic } from '$ui/haptics';
  import { db } from '$data/store.svelte';
  import { decideCheckin } from '$data/actions';
  import { accountOf } from '$core/progress';
  import { effectiveRate, roundTarget, type CheckinResult, type PlanNumbers } from '$core/engine';
  import { evenEee, planFor, targetWith, trainingDayEee } from '$core/day';
  import { addDays } from '$core/dates';
  import { num } from '$core/format';
  import { ids, type Checkin } from '$core/records';
  import { checkinFacts } from '$core/coach-facts';
  import type { CoachRequest } from '$core/coach-api';
  import * as t from '$words';

  // read once as it opens (and after a weigh-in), so a sync arriving mid-way cannot change the numbers under the user
  let shown = $state.raw<{ date: string; result: CheckinResult; stored?: Checkin } | null>(null);
  let step = $state<'weigh' | 'result' | 'why'>('result');
  // one decision per opening: a second tap while the card leaves must not write a second plan
  let decided = false;

  function read(date: string) {
    const stored = db.get('checkin', ids.checkin(date));
    const result = stored ? { stats: stored.stats, proposal: stored.proposal } : accountOf(db)?.checkinOn(date);
    if (!result) return void (cards.checkin = null);
    shown = { date, result, stored: stored ? $state.snapshot(stored) : undefined };
  }
  $effect(() => {
    const date = cards.checkin;
    if (!date) return;
    untrack(() => {
      read(date);
      step = date === view.today && !db.get('checkin', ids.checkin(date)) && !db.get('weight', ids.weight(date)) ? 'weigh' : 'result';
      decided = false;
    });
  });
  async function weigh() {
    const date = shown!.date;
    await (await import('$features/log/weigh')).weighIn(date);
    if (db.get('weight', ids.weight(date))) { read(date); step = 'result'; }
  }

  const profile = $derived(db.get('profile', 'profile'));
  // the plan the check-in would replace: the one in effect the next day, other than a plan it made itself
  const current = $derived(shown ? planFor(db.live('plan').filter((p) => p.id !== shown?.stored?.planId), addDays(shown.date, 1)) : null);
  const goal = $derived(current?.goal ?? 'gain');
  const s = $derived(shown?.result.stats);
  const reason = $derived(shown?.result.proposal.reason);
  const change = $derived(shown?.result.proposal.kcalChange ?? 0);
  const deciding = $derived(!!shown && !shown.stored && (reason === 'raise' || reason === 'lower'));
  const targetRate = $derived(current && profile && goal !== 'maintain' ? effectiveRate(current, profile.sex) * (goal === 'lose' ? -1 : 1) : 0);

  const why = $derived.by(() => {
    if (!s || !reason) return '';
    if (reason === 'need_data') return t.checkin.needData;
    if (reason === 'on_track') return t.checkin.onTrack[goal];
    if (reason === 'adherence') {
      const gap = num(roundTarget(Math.abs(s.meanTarget - (s.meanIntake ?? 0))));
      return goal === 'lose' ? t.checkin.adherenceOver(gap) : t.checkin.adherenceUnder(gap);
    }
    const pace = t.checkin.pace[goal][reason];
    return s.tdeeObserved == null ? t.checkin.rateOnly(pace) : t.checkin.cause[reason](pace);
  });

  /** A plan's targets as Your plan shows them: training and rest days in matched mode with training, else one. */
  function figures(p: PlanNumbers) {
    const sex = profile?.sex ?? 'unspecified', train = trainingDayEee(p);
    return profile?.calorieMode !== 'even' && train > 0
      ? { main: targetWith(p, sex, train), caption: t.after.kcalTraining, rest: targetWith(p, sex, 0) }
      : { main: targetWith(p, sex, evenEee(p)), caption: t.after.kcalDay, rest: null };
  }
  const shownPlan = $derived(shown?.stored?.decision === 'kept' ? current : (shown?.result.plan ?? (shown?.stored?.planId ? db.get('plan', shown.stored.planId) : undefined) ?? current));
  const f = $derived(shownPlan ? figures(shownPlan) : null);
  const was = $derived(current ? figures(current).main : 0);
  const lead = $derived(
    shown?.stored?.decision === 'accepted' ? t.checkin.tookIt
    : shown?.stored?.decision === 'kept' ? t.checkin.keptIt
    : reason === 'raise' ? t.checkin.raiseTo
    : reason === 'lower' ? t.checkin.lowerTo
    : t.checkin.stays,
  );
  const coachReq = $derived.by((): CoachRequest | null =>
    shown && s && step === 'why' ? { kind: 'checkin', facts: checkinFacts({ stats: s, proposal: shown.result.proposal, goal, targetRate }), localDate: shown.date } : null,
  );

  const close = () => { cards.checkin = null; };
  function decide(decision?: 'accepted' | 'kept') {
    if (shown && !shown.stored && !decided) {
      decided = true;
      haptic();
      decideCheckin(shown.date, shown.result, decision);
      if (decision === 'accepted') toast(t.checkin.accepted);
    }
    close();
  }
</script>

{#snippet actions()}
  {#if step === 'weigh'}
    <Button variant="primary" size="lg" full onclick={weigh} data-testid="checkin-weigh">{t.weigh.action}</Button>
    <Button variant="plain" full class="mt-1" onclick={() => (step = 'result')} data-testid="checkin-skip">{t.checkin.skip}</Button>
  {:else if deciding && f}
    <Button variant="primary" size="lg" full onclick={() => decide('accepted')} data-testid="checkin-use">{t.checkin.use(num(f.main))}</Button>
    <Button variant="plain" full class="mt-1" onclick={() => decide('kept')} data-testid="checkin-keep">{t.checkin.keep(num(was))}</Button>
  {:else}
    <Button variant="primary" size="lg" full onclick={() => decide()} data-testid="checkin-done">{t.checkin.done}</Button>
  {/if}
{/snippet}

<Floating
  bind:open={() => !!cards.checkin && !!shown, (v) => { if (!v) close(); }}
  title={step === 'why' ? t.checkin.steps[0] : t.checkin.title}
  {step}
  testid="checkin-sheet"
  onback={step === 'why' ? () => (step = 'result') : undefined}
  backLabel={t.checkin.title}
  footer={step === 'why' ? undefined : actions}
>
  {#if !shown || !s}
    <!-- nothing to show -->
  {:else if step === 'weigh'}
    <p class="text-body">{t.checkin.weighFirst}</p>
  {:else if step === 'result' && f}
    <p class="text-callout text-ink-2">{lead}</p>
    {#if was !== f.main}<p class="text-callout text-ink-3 num mt-3" data-testid="checkin-was">{t.checkin.now(num(was))}</p>{/if}
    <p class="text-hero num mt-1" data-testid="checkin-proposal"><Count value={f.main} from={was} /></p>
    <p class="text-callout text-ink-2">{f.caption}</p>
    {#if f.rest != null}<p class="text-callout text-ink-2 num" data-testid="checkin-rest">{t.plan.onRest(num(f.rest))}</p>{/if}
    <p class="text-body mt-4" data-testid="checkin-sentence">{why}</p>
    {#if deciding}<p class="text-callout text-ink-2 mt-1" data-testid="checkin-change">{change > 0 ? t.checkin.up(num(change)) : t.checkin.down(num(-change))}</p>{/if}
    <div class="border-line mt-4 border-t pt-1"><Row title={t.checkin.numbers} chevron onclick={() => (step = 'why')} testid="checkin-numbers" /></div>
  {:else if step === 'why'}
    <Row title={t.checkin.rate} caption={t.checkin.target(num(targetRate, 1))} value={s.ratePctPerWeek == null ? t.plan.noneYet : num(s.ratePctPerWeek, 1)} unit={s.ratePctPerWeek == null ? undefined : t.after.percent} testid="checkin-rate" />
    <Row title={t.checkin.intake} caption={t.checkin.target(num(Math.round(s.meanTarget)))} value={s.meanIntake == null ? t.plan.noneYet : num(Math.round(s.meanIntake))} unit={s.meanIntake == null ? undefined : t.after.kcal} testid="checkin-intake" />
    <Row title={t.checkin.days} value={t.checkin.of(num(s.completeDays), num(s.days))} testid="checkin-days" />
    <Row title={t.checkin.weighIns} value={num(s.weighIns)} testid="checkin-weighins" />
    {#if s.tdeeObserved != null}<Row title={t.checkin.maintenance} caption={t.after.measured} value={num(roundTarget(s.tdeeObserved))} unit={t.after.kcal} testid="checkin-maintenance" />{/if}
    <div class="border-line mt-3 border-t pt-4"><CoachCard req={coachReq} plain testid="checkin-coach" /></div>
  {/if}
</Floating>
