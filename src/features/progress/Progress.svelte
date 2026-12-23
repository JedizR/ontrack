<!-- Progress: is it working, in one look. One number and its chart, then the days kept, then quiet rows: the check-in,
     the goal, the target, the week's recap, Ask and everything past. -->
<script lang="ts">
  import Sparkles from '@lucide/svelte/icons/sparkles';
  import Bar from '$ui/Bar.svelte';
  import Box from '$ui/Box.svelte';
  import BoxHead from '$ui/BoxHead.svelte';
  import Button from '$ui/Button.svelte';
  import Count from '$ui/Count.svelte';
  import CoachCard from '$ui/CoachCard.svelte';
  import DayChart from '$ui/DayChart.svelte';
  import Disclosure from '$ui/Disclosure.svelte';
  import Medal from '$ui/Medal.svelte';
  import Row from '$ui/Row.svelte';
  import Segmented from '$ui/Segmented.svelte';
  import TrainDots from '$ui/TrainDots.svelte';
  import TrendChart from '$ui/TrendChart.svelte';
  import AskCard from './AskCard.svelte';
  import BadgesCard from './BadgesCard.svelte';
  import HistoryCard from './HistoryCard.svelte';
  import { cards } from '$ui/cards.svelte';
  import { dot } from '$ui/dot';
  import { view } from '$ui/view.svelte';
  import { haptic } from '$ui/haptics';
  import { db } from '$data/store.svelte';
  import { prefs } from '$data/prefs.svelte';
  import { badges } from '$core/badges';
  import { accountOf, checkinDueOn } from '$core/progress';
  import { baseline, dayCounts, effectiveRate, proteinBand, roundTarget, weeklyEee, U, V } from '$core/engine';
  import { dayView, planFor } from '$core/day';
  import { addDays, dayTitle, daysBetween, shortDate, yearOf } from '$core/dates';
  import { kgToLb, weightText } from '$core/units';
  import { num } from '$core/format';
  import { askFacts, weekFacts } from '$core/coach-facts';
  import type { CoachRequest } from '$core/coach-api';
  import type { Checkin } from '$core/records';
  import * as t from '$words';

  // the weigh-in loads on first use, as on Today
  const weighIn = () => import('$features/log/weigh').then((m) => m.weighIn(view.today));
  const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  const round = (v: number | null) => (v == null ? null : Math.round(v));

  const acct = $derived(accountOf(db));
  const profile = $derived(db.get('profile', 'profile'));
  const plans = $derived(db.live('plan'));
  const today = $derived(view.today);
  const plan = $derived(planFor(plans, today));
  const program = $derived(db.get('program', 'program'));

  // ----- what the hero shows, and over how long: whole weeks, a longer range once the account is older than the one before -----
  type Show = 'weight' | 'calories' | 'protein' | 'training';
  const SHOWS: { value: Show; label: string; short?: string }[] = [
    { value: 'weight', label: t.progress.weight },
    { value: 'calories', label: t.progress.calories, short: t.progress.caloriesShort },
    { value: 'protein', label: t.today.protein },
    { value: 'training', label: t.progress.training, short: t.progress.trainingShort },
  ];
  let show = $state<Show>('weight');
  let range = $state(4 * U.daysPerWeek);
  const age = $derived(acct?.first ? daysBetween(acct.first, today) + 1 : 1);
  const ranges = $derived([1, 4, 13, 26, 52].map((w) => w * U.daysPerWeek).filter((d, i, all) => i < 2 || age > all[i - 1]).concat(0));
  const from = $derived.by(() => {
    const first = acct?.first ?? today;
    const start = range ? addDays(today, 1 - range) : first;
    return start > first ? start : first;
  });
  const span = $derived(daysBetween(from, today));
  const daily = $derived(span < 4 * U.daysPerWeek);
  const weeks = $derived(acct ? acct.weeks(today, Math.ceil((span + 1) / U.daysPerWeek)) : []);
  const days = $derived(weeks.flatMap((w) => w.days).filter((d) => d.date >= from && d.date <= today));
  const complete = $derived(days.filter((d) => d.complete));

  // ----- weight -----
  const result = $derived(acct?.checkinOn(today) ?? null);
  const metric = $derived(profile?.units !== 'imperial');
  const unit = $derived(metric ? t.after.kg : t.after.lb);
  const inUnit = (kg: number) => (metric ? kg : kgToLb(kg));
  const one = (v: number) => v.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const signed = (v: number) => `${v > 0 ? '+' : v < 0 ? '-' : ''}${num(Math.abs(v), 1)}`;
  const trendNow = $derived(acct?.trendOn(today));
  const lastKg = $derived(acct?.points.at(-1)?.kg);
  const points = $derived(
    (acct?.points ?? []).filter((p) => p.date >= from && p.date <= today).map((p) => ({
      day: daysBetween(from, p.date), value: inUnit(p.kg), trend: inUnit(p.trend),
      facts: [dayTitle(p.date), `${one(inUnit(p.kg))} ${unit}`, t.progress.trendRead(one(inUnit(p.trend)))],
    })),
  );
  /** how much the trend moved since `date`, in the user's unit */
  const since = (date: string) => {
    const was = acct?.trendOn(date);
    return trendNow == null || was == null ? null : Math.round((inUnit(trendNow) - inUnit(was)) * 10) / 10 || 0;
  };
  const rate = $derived(result?.stats.ratePctPerWeek ?? null);
  const targetRate = $derived(plan && profile && plan.goal !== 'maintain' ? effectiveRate(plan, profile.sex) * (plan.goal === 'lose' ? -1 : 1) : 0);
  const weightLine = $derived.by(() => {
    if (lastKg == null) return t.progress.noWeighIns;
    if (trendNow == null || (acct?.points.length ?? 0) < 2) return t.progress.oneWeighIn;
    if (rate != null) {
      const perWeek = Math.round((rate / U.percent) * inUnit(trendNow) * 10) / 10;
      return t.progress.weekly(perWeek, `${num(Math.abs(perWeek), 1)} ${unit}`, result?.proposal.reason === 'on_track');
    }
    const moved = since(from) ?? 0;
    return t.progress.moved(moved, `${num(Math.abs(moved), 1)} ${unit}`, t.progress.rangeName[range]);
  });
  const week = $derived(since(addDays(today, -7)));
  // how far the weigh-ins are from the two things the first check-in needs
  const needs = $derived.by(() => {
    const p = (acct?.points ?? []).filter((w) => daysBetween(w.date, today) < V.rateWindowDays);
    if (p.length < V.minWeighIns) return t.progress.ofWeighIns(num(p.length), num(V.minWeighIns));
    return t.progress.ofDays(num(Math.min(V.minSpanDays, daysBetween(p[0].date, p.at(-1)!.date) + 1)), num(V.minSpanDays));
  });

  // ----- the goal: how far from the first weigh-in to the goal weight -----
  const goalKg = $derived(plan?.goalWeightKg);
  const goalFrac = $derived.by(() => {
    const start = acct?.points[0]?.kg;
    if (!goalKg || start == null || trendNow == null) return null;
    const total = Math.abs(goalKg - start);
    if (total < 0.2) return null;
    return { total, done: Math.min(total, Math.max(0, goalKg > start ? trendNow - start : start - trendNow)) };
  });
  const goalLine = $derived.by(() => {
    if (!goalKg || trendNow == null || !plan || !profile || plan.goal === 'maintain') return '';
    const left = plan.goal === 'lose' ? trendNow - goalKg : goalKg - trendNow;
    return left <= 0 ? t.progress.goalReached : t.plan.toGo(weightText(left, profile.units));
  });

  // ----- calories and protein -----
  const avgKcal = $derived(round(mean(complete.map((d) => d.intake))));
  const gap = $derived(avgKcal == null ? 0 : avgKcal - Math.round(mean(complete.map((d) => d.target))!));
  // calories out: what living takes (the plan's baseline) plus the sessions done
  const outOf = (d: (typeof days)[number]) => (d.living ?? 0) + (d.exercise ?? 0);
  const avgOut = $derived(round(mean(days.map(outOf))));
  const avgExercise = $derived(round(mean(days.map((d) => d.exercise ?? 0))));
  const measured = $derived(result?.stats.tdeeObserved ?? null);
  const formula = $derived(plan && profile ? baseline(plan.bmr, profile.neat) + weeklyEee(plan) / U.daysPerWeek : 0);
  const avgProtein = $derived(round(mean(complete.map((d) => d.protein))));
  const band = $derived(plan ? proteinBand(plan.proteinG) : ([0, 0] as const));
  const inBand = (g: number) => g >= band[0] && g <= band[1];
  const bars = $derived.by(() => {
    if (!plan || !profile) return [];
    const kcal = show === 'calories', unitOf = kcal ? t.after.kcal : t.after.g;
    const facts = (date: string, v: number | null, more: string | false) => [shortDate(date), v == null ? t.progress.notLogged : `${num(Math.round(v))} ${unitOf}`, ...(more ? [more] : [])];
    if (daily) return days.map((d) => {
      const v = d.items ? (kcal ? d.intake : d.protein) : null;
      return { value: v, target: kcal ? d.target : plan.proteinG, faint: !d.complete, reached: kcal ? d.onTrack : d.complete && inBand(d.protein), facts: facts(d.date, v, kcal && t.progress.burned(num(Math.round(outOf(d))))) };
    });
    return weeks.map((w) => {
      const v = kcal ? w.meanIntake : w.meanProtein, target = kcal ? w.meanTarget : plan.proteinG;
      return { value: v, target, reached: v != null && (kcal ? dayCounts(plan.goal, v, target, profile.sex) : inBand(v)), facts: facts(w.start, v, false) };
    });
  });

  // ----- training: sessions marked done against planned. A short first week counts as a whole one -----
  const training = $derived.by(() => {
    const sum = (k: 'planned' | 'done' | 'strength' | 'cardioMinutes') => weeks.reduce((a, w) => a + w.training[k], 0);
    const per = U.daysPerWeek / Math.max(span + 1, U.daysPerWeek);
    return { planned: sum('planned'), done: sum('done'), strength: Math.round(sum('strength') * per * 10) / 10, cardio: Math.round(sum('cardioMinutes') * per) };
  });
  const dots = $derived((acct?.weeks(today, 5) ?? []).flatMap((w) => w.days).map((d) => ({ date: d.date, state: d.sessions.some((s) => s.status === 'done') ? 'done' : d.sessions.length ? 'missed' : 'rest' }) as const));
  const thisWeek = $derived(weeks.at(-1)?.training);

  // ----- the hero in words -----
  const hero = $derived.by((): { label: string; value: number | null; from?: number; format?: (v: number) => string; unit: string; line: string } => {
    if (show === 'weight') {
      const v = points.length > 1 && trendNow != null ? inUnit(trendNow) : lastKg != null ? inUnit(lastKg) : null;
      return { label: t.progress.weightTrend, value: v, from: points[0]?.trend, format: one, unit, line: weightLine };
    }
    if (show === 'calories') return { label: t.progress.eaten, value: avgKcal, from: 0, unit: t.after.kcal, line: avgKcal == null ? t.progress.intakeNone : t.progress.vsTarget(gap, num(Math.abs(gap))) };
    if (show === 'protein') return { label: t.progress.proteinAvg, value: avgProtein, from: 0, unit: t.after.g, line: avgProtein == null ? t.progress.intakeNone : t.progress.inRange(num(complete.filter((d) => inBand(d.protein)).length), num(complete.length)) };
    if (!training.planned) return { label: t.progress.sessions, value: null, unit: '', line: program?.sessions.length ? t.progress.trainingSoon : t.progress.trainingNone };
    return { label: t.progress.sessions, value: training.done, from: 0, unit: t.after.ofPlanned(num(training.planned)), line: thisWeek?.planned ? t.progress.weekPills(num(thisWeek.done), num(thisWeek.planned)) : '' };
  });

  // ----- check-ins -----
  const checkins = $derived(db.live('checkin').map((r) => r.data).sort((a, b) => b.date.localeCompare(a.date)));
  const due = $derived(!!profile && checkinDueOn(plans, profile.checkinWeekday, today) && !checkins.some((c) => c.date === today));
  function outcome(c: Checkin) {
    const { reason, kcalChange } = c.proposal;
    if (c.decision === 'accepted') return kcalChange > 0 ? t.progress.raised(num(kcalChange)) : t.progress.lowered(num(-kcalChange));
    return reason === 'raise' || reason === 'lower' ? t.progress.keptTarget : t.progress.outcome[reason];
  }
  const past = $derived(checkins.map((c) => ({ date: c.date, outcome: outcome(c) })));

  // ----- the week's recap once a day is fully logged; Ask is open from the first day -----
  const weekReq = $derived.by((): CoachRequest | null => {
    const w = acct?.weeks(today, 1)[0];
    if (!w || !plan || !profile || !w.days.some((d) => d.complete)) return null;
    const now = acct?.trendOn(today), was = acct?.trendOn(addDays(today, -7));
    const trend = now != null && was != null ? { now, was } : undefined;
    return { kind: 'week', facts: weekFacts({ week: w, proteinG: plan.proteinG, units: profile.units, trend }), localDate: today };
  });
  const asked = $derived.by(() => {
    if (!plan || !profile) return null;
    const meals = db.live('meal').map((r) => r.data).filter((m) => m.date === today).sort((a, b) => b.at.localeCompare(a.at));
    const d = dayView({ plan, sex: profile.sex, mode: profile.calorieMode, date: today, sessions: program?.sessions ?? [], logs: db.live('slog').map((r) => r.data), meals });
    const weighed = db.live('weight').map((r) => r.data).filter((w) => w.date <= today).sort((a, b) => a.date.localeCompare(b.date)).at(-1);
    return askFacts({
      week: weekReq?.facts ?? {}, profile, year: yearOf(today), goal: plan.goal, ratePct: plan.ratePctPerWeek, goalWeightKg: plan.goalWeightKg, weightKg: weighed?.kg,
      day: { ...d, sessions: d.sessions.map((s) => ({ name: s.session.name, done: s.status === 'done' })) }, meals: meals.map((m) => m.title).filter(Boolean), program,
    });
  });

  // ----- days kept: five medals around the next one -----
  const kept = $derived(badges(db.live('meal').map((r) => r.data)));
  const medals = $derived.by(() => {
    const at = kept.all.findIndex((b) => b.id === kept.next);
    const start = Math.max(0, Math.min(kept.all.length - 5, (at < 0 ? kept.all.length : at) - 2));
    return kept.all.slice(start, start + 5);
  });

  let asking = $state(false), badging = $state(false);
  let history = $state<'checkins' | 'days' | null>(null);
</script>

<section aria-label={t.tabs.progress} data-testid="tab-progress" class="flex flex-col gap-7 pt-1">
  {#if !acct || !plan || !profile}
    <p class="text-ink-2" data-testid="no-plan">{t.today.noPlan}</p>
  {:else}
    <Segmented bind:value={show} options={SHOWS} label={t.progress.metricLabel} />

    <div data-testid="progress-{show}">
      <p class="text-caption text-ink-2">{hero.label}</p>
      <div class="flex min-h-12 items-end justify-between gap-3">
        <p class="text-display num min-w-0">
          {#if hero.value != null}<span data-testid="progress-value">{#key show}<Count value={hero.value} from={hero.from} format={hero.format} />{/key}</span><span class="text-callout text-ink-3 font-normal tracking-normal">{' '}{hero.unit}</span>{/if}
        </p>
        {#if show === 'weight'}<Button size="sm" onclick={weighIn} data-testid="progress-log-weight">{t.weigh.action}</Button>
        {:else if (show === 'calories' || show === 'protein') && avgKcal == null}<Button size="sm" onclick={() => (cards.add = true)} data-testid="progress-add">{t.shell.add}</Button>
        {:else if show === 'training' && !program?.sessions.length}<Button size="sm" onclick={() => { prefs.tab = 1; scrollTo({ top: 0 }); }} data-testid="progress-plan">{t.progress.planWeek}</Button>{/if}
      </div>
      <p class="text-callout text-ink-2 num" data-testid="progress-line">{hero.line}</p>

      <div class="mt-3" data-testid="progress-chart">
        {#key `${show}${range}`}
          {#if show === 'weight'}
            <TrendChart {points} {span} goal={goalKg ? { value: inUnit(goalKg), text: t.progress.goalAt(weightText(goalKg, profile.units)) } : undefined} from={shortDate(from)} to={shortDate(today)} label={t.progress.chart(shortDate(from), shortDate(today), trendNow == null ? '' : one(inUnit(trendNow)))} />
          {:else if show === 'training'}
            <TrainDots days={dots} {today} label={t.progress.trainDots(num(dots.filter((d) => d.state === 'done').length), num(dots.filter((d) => d.state !== 'rest').length))} />
          {:else}
            <DayChart {bars} from={shortDate(daily ? from : weeks[0].start)} to={shortDate(today)} label={show === 'calories' ? t.progress.kcalChart : t.progress.proteinChart} />
          {/if}
        {/key}
      </div>
      <!-- the training grid is always four weeks; the range still sets its numbers -->
      <div class="mt-1 flex justify-center" role="radiogroup" aria-label={t.progress.range} {@attach dot()}>
        {#each ranges as d (d)}
          <button type="button" role="radio" aria-checked={range === d} aria-label={t.progress.rangeName[d]} class="relative grid min-h-11 min-w-12 place-items-center pb-2 active:opacity-60" onclick={() => { if (range !== d) { haptic(); range = d; } }} data-testid="range-{d}">
            <span class="text-callout font-medium transition-colors duration-[var(--d-settle)] {range === d ? '' : 'text-ink-3'}">{t.progress.rangeShort[d]}</span><i class="absolute bottom-1 left-1/2 -ml-[3px] size-1.5" data-dot aria-hidden="true"></i>
          </button>
        {/each}
      </div>

      <div data-testid="progress-facts">
        {#if show === 'weight'}
          {#if rate != null}<Row title={t.progress.pace} caption={t.progress.target(num(targetRate, 1))} value={num(rate, 1)} unit={t.progress.percentWeek} testid="progress-pace" />
          {:else}<Row title={t.progress.firstCheckin} value={needs} testid="progress-pace" />{/if}
          {#if week != null}<Row title={t.progress.week} value={signed(week)} {unit} testid="progress-week" />{/if}
        {:else if show === 'calories'}
          {#if avgOut != null}<Row title={t.progress.out} caption={avgExercise ? t.progress.outSplit(num(avgExercise)) : undefined} value={num(avgOut)} unit={t.after.kcal} testid="progress-out" />{/if}
          {#if avgKcal != null && avgOut != null}<Row title={t.progress.balance} value={`${avgKcal > avgOut ? '+' : avgKcal < avgOut ? '-' : ''}${num(Math.abs(avgKcal - avgOut))}`} unit={t.after.kcal} testid="progress-balance" />{/if}
          {#if measured != null}<Row title={t.progress.maintenance} caption={t.progress.formula(num(roundTarget(formula)), num(V.rateWindowDays / U.daysPerWeek))} value={num(roundTarget(measured))} unit={t.after.kcal} testid="progress-maintenance" />{/if}
        {:else if show === 'protein'}
          <Row title={t.progress.proteinTarget} value={num(plan.proteinG)} unit={t.after.gADay} testid="progress-target" />
        {:else if training.planned}
          <div data-testid="progress-strength"><Row title={t.progress.strength} caption={t.progress.target(num(V.strengthSessions))} value={num(training.strength, 1)} unit={t.after.aWeek} /><Bar value={training.strength} target={V.strengthSessions} zone={[V.strengthSessions, Infinity]} label={t.progress.strength} /></div>
          <div data-testid="progress-cardio"><Row title={t.progress.cardio} caption={t.progress.cardioTarget(num(V.aerobicMinutes.min), num(V.aerobicMinutes.max))} value={num(training.cardio)} unit={t.after.minAWeek} /><Bar value={training.cardio} target={V.aerobicMinutes.max} zone={[V.aerobicMinutes.min, V.aerobicMinutes.max]} label={t.progress.cardio} /></div>
        {/if}
      </div>
    </div>

    {#if due}
      <Box>
        <BoxHead title={t.progress.ready} line={t.checkin.cardLine}>{#snippet action()}<Button variant="primary" onclick={() => (cards.checkin = today)} data-testid="checkin-ready">{t.checkin.open}</Button>{/snippet}</BoxHead>
      </Box>
    {/if}

    <div class="border-line flex flex-col gap-4 border-t pt-5">
      {#if weekReq}<div data-testid="progress-recap"><p class="text-caption text-ink-2 mb-1">{t.progress.yourWeek}</p><CoachCard req={weekReq} plain testid="progress-coach" /></div>{/if}
      <Button full onclick={() => (asking = true)} data-testid="ask-open"><Sparkles size={18} strokeWidth={1.9} aria-hidden="true" />{t.ask.open}</Button>
    </div>

    <button type="button" class="press block w-full text-left" aria-haspopup="dialog" onclick={() => (badging = true)} data-testid="days-kept">
      <span class="text-heading num block">{t.progress.kept(kept.days)}</span>
      <span class="text-callout text-ink-2 block">{t.progress.keptLine}</span>
      <span class="mt-3 flex justify-between">{#each medals as b, i (b.id)}<span class="rise" style="--i: {i + 2}"><Medal id={b.id} earned={b.earned} size={52} part={b.id === kept.next ? kept.days / b.need : 0} /></span>{/each}</span>
    </button>

    <div class="border-line border-t pt-2">
      {#if past.length}<Row title={t.progress.checkins} caption={past[0].outcome} value={shortDate(past[0].date)} chevron onclick={() => (history = 'checkins')} testid="progress-checkins" />
      {:else if !due}<Row title={t.progress.checkins} caption={t.progress.checkinsNone} testid="progress-checkins" />{/if}
      <Row title={t.progress.goal} caption={goalLine ? `${t.goal[plan.goal]}. ${goalLine}` : t.goal[plan.goal]} value={goalKg ? weightText(goalKg, profile.units) : undefined} chevron onclick={() => (cards.goal = true)} testid="progress-goal-row" />
      {#if goalFrac}<div class="mb-2" data-testid="progress-goal-track"><Bar value={goalFrac.done} target={goalFrac.total} label={t.progress.goalTrack(num(Math.round((goalFrac.done / goalFrac.total) * U.percent)))} /></div>{/if}
      <Row title={t.plan.how} chevron onclick={() => (cards.how = true)} testid="progress-how" />
      <Row title={t.progress.history} caption={t.progress.historyLine} chevron onclick={() => (history = 'days')} testid="progress-history" />
      <Disclosure title={t.progress.consistency} line={t.progress.consistencyLine(num(acct.weeks(today, 4).reduce((n, w) => n + w.onTrack, 0)))} testid="consistency-detail">
        <div class="flex flex-col gap-3">
          {#each acct.weeks(today, 4) as w, i (w.start)}
            <div class="flex items-center gap-3" role="img" aria-label={t.progress.weekOnTrack(t.progress.weeksAgo[i], num(w.onTrack))} data-testid="consistency-week">
              <span class="text-caption text-ink-2 flex-1">{t.progress.weeksAgo[i]}</span>
              {#each w.days as d (d.date)}<i class="size-3 flex-none rounded-full {d.onTrack ? 'bg-done' : 'bg-track'}"></i>{/each}
            </div>
          {/each}
          <p class="text-caption text-ink-2">{t.progress.counts[plan.goal]}</p>
        </div>
      </Disclosure>
    </div>

    {#if asked}<AskCard bind:open={asking} facts={asked} localDate={today} />{/if}
    <BadgesCard bind:open={badging} {kept} />
    <HistoryCard bind:kind={history} {acct} checkins={past} />
  {/if}
</section>
