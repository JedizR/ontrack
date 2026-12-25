<!-- Progress: is it working, in one look. The check-in and how long until it, the weight and where it is going, this week as
     plates; then a row for everything else, each opening its own card. -->
<script lang="ts">
  import Sparkles from '@lucide/svelte/icons/sparkles';
  import Bar from '$ui/Bar.svelte';
  import Button from '$ui/Button.svelte';
  import Count from '$ui/Count.svelte';
  import Medal from '$ui/Medal.svelte';
  import Row from '$ui/Row.svelte';
  import TrendChart from '$ui/TrendChart.svelte';
  import AskCard from './AskCard.svelte';
  import BadgesCard from './BadgesCard.svelte';
  import DayPlate from './DayPlate.svelte';
  import FoodCard from './FoodCard.svelte';
  import HistoryCard from './HistoryCard.svelte';
  import Range from './Range.svelte';
  import TrainingCard from './TrainingCard.svelte';
  import WaitLine from './WaitLine.svelte';
  import { waitText } from './say';
  import { cards } from '$ui/cards.svelte';
  import { view } from '$ui/view.svelte';
  import { dayOn } from '$data/day';
  import { db } from '$data/store.svelte';
  import { badges } from '$core/badges';
  import { accountOf } from '$core/progress';
  import { checkinWhen } from '$core/checkin-when';
  import { U, V } from '$core/engine';
  import { dayPhotos, kgPerWeek, planFor } from '$core/day';
  import { addDays, dayTitle, daysBetween, monthShort, shortDate, sundayOf, yearOf } from '$core/dates';
  import { kgToLb, weightText } from '$core/units';
  import { num } from '$core/format';
  import { askFacts, weekFacts } from '$core/coach-facts';
  import type { CoachRequest } from '$core/coach-api';
  import * as t from '$words';

  // the weigh-in loads on first use, as on Today
  const weighIn = () => import('$features/log/weigh').then((m) => m.weighIn(view.today));

  const acct = $derived(accountOf(db));
  const profile = $derived(db.get('profile', 'profile'));
  const plans = $derived(db.live('plan'));
  const today = $derived(view.today);
  const plan = $derived(planFor(plans, today));
  /** the one from tomorrow, as the goal card has it: a goal or pace just changed is already the goal */
  const chosen = $derived(planFor(plans, addDays(today, 1)));
  const program = $derived(db.get('program', 'program'));
  const meals = $derived(db.live('meal'));
  const photos = $derived(dayPhotos(meals));

  // ----- the check-in -----
  const when = $derived(profile ? checkinWhen(plans, profile.checkinWeekday, today, db.live('checkin').map((r) => r.data.date)) : null);
  const needs = $derived(when && acct?.checkinNeeds(when.next, today));
  const missing = $derived(!needs || needs.enough ? '' : needs.weighIns < V.minWeighIns ? t.checkin.more(num(V.minWeighIns - needs.weighIns)) : t.checkin.spread(num(V.minSpanDays)));

  // ----- how far back: whole weeks, and only the lengths that would change what is drawn -----
  const start = $derived(acct?.start ?? today);
  const age = $derived(daysBetween(start, today) + 1);
  const ranges = $derived([4, 13, 52].map((w) => w * U.daysPerWeek).filter((d) => age > d).concat(0));
  let picked = $state(4 * U.daysPerWeek);
  const range = $derived(ranges.includes(picked) ? picked : 0);
  const from = $derived.by(() => {
    const d = range ? addDays(sundayOf(today), U.daysPerWeek - range) : start;
    return d > start ? d : start;
  });

  // ----- weight -----
  const result = $derived(acct?.checkinOn(today) ?? null);
  const metric = $derived(profile?.units !== 'imperial');
  const unit = $derived(metric ? t.after.kg : t.after.lb);
  const inUnit = (kg: number) => (metric ? kg : kgToLb(kg));
  const one = (v: number) => v.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const tenth = (v: number) => Math.round(v * 10) / 10 || 0;
  const amount = (v: number) => `${num(Math.abs(v), 1)} ${unit}`;
  const trendNow = $derived(acct?.trendOn(today));
  const lastKg = $derived(acct?.points.at(-1)?.kg);
  const inView = $derived((acct?.points ?? []).filter((p) => p.date >= from && p.date <= today));
  const points = $derived(inView.map((p) => ({ day: daysBetween(from, p.date), value: inUnit(p.kg), trend: inUnit(p.trend) })));
  const weightLine = $derived.by(() => {
    if (lastKg == null) return t.progress.noWeighIns;
    if (trendNow == null || (acct?.points.length ?? 0) < 2) return t.progress.oneWeighIn;
    const rate = result?.stats.ratePctPerWeek, perWeek = (pct: number) => tenth((pct / U.percent) * inUnit(trendNow));
    if (rate == null && inView.length < 2) return t.progress.lastWeighed(shortDate(acct!.points.at(-1)!.date));
    if (rate == null) { const was = inView[0].trend, moved = tenth(inUnit(trendNow) - inUnit(was)); return t.progress.moved(moved, amount(moved), shortDate(inView[0].date)); }
    const planned = chosen && profile && chosen.goal !== 'maintain' ? tenth(inUnit(kgPerWeek(chosen, profile.sex, profile.calorieMode))) : 0;
    const same = plan?.goal === chosen?.goal && plan?.ratePctPerWeek === chosen?.ratePctPerWeek;
    return t.progress.weekly(perWeek(rate), amount(perWeek(rate)), same && result?.proposal.reason === 'on_track', planned ? amount(planned) : '', chosen?.goal === 'lose');
  });
  let at = $state<number | null>(null);
  const read = $derived(at == null ? null : inView[at]);

  // ----- the goal: how far from the first weigh-in to the goal weight, and when, at the measured pace -----
  const goalKg = $derived(chosen?.goal === 'maintain' ? undefined : chosen?.goalWeightKg);
  const goal = $derived.by(() => {
    const first = acct?.points[0]?.kg;
    if (!goalKg || first == null || trendNow == null || !chosen || !profile) return null;
    const left = chosen.goal === 'lose' ? trendNow - goalKg : goalKg - trendNow;
    const total = Math.abs(goalKg - first), by = left > 0 ? acct!.goalDate(today, goalKg) : null;
    // a month is close enough, until it is close
    const near = by && daysBetween(today, by.to) < 45, name = (d: string) => (near ? shortDate(d) : yearOf(d) - yearOf(today) > 1 || (yearOf(d) > yearOf(today) && d.slice(5) > today.slice(5)) ? `${monthShort(d)} ${yearOf(d)}` : monthShort(d));
    return { line: left <= 0 ? t.progress.goalReached : t.plan.toGo(weightText(left, profile.units)), by: by ? t.progress.goalBy(name(by.from), name(by.to)) : '', total, done: Math.min(total, Math.max(0, total - Math.max(0, left))) };
  });

  // ----- this week, and what is behind each row -----
  const week = $derived(acct?.weeks(today, 1)[0]);
  const ate = $derived(week?.meanIntake);
  const gap = $derived(Math.round((ate ?? 0) - (week?.meanTarget ?? 0)));
  const found = $derived(acct?.finding(today));

  // ----- the week in words, for Ask: this one once a day of it is fully logged, else the last -----
  const weekReq = $derived.by((): CoachRequest | null => {
    const w = acct?.weeks(today, 2).filter((x) => x.days.some((d) => d.complete)).at(-1);
    if (!acct || !w || !plan || !profile) return null;
    const end = w.days.at(-1)!.date, now = acct.trendOn(end), was = acct.trendOn(addDays(w.start, -1));
    return { kind: 'week', facts: weekFacts({ week: w, proteinG: plan.proteinG, units: profile.units, trend: now != null && was != null ? { now, was } : undefined }), localDate: today };
  });
  const asked = $derived.by(() => {
    const d = dayOn(today);
    if (!d || !plan || !profile) return null;
    const eaten = meals.map((r) => r.data).filter((m) => m.date === today).sort((a, b) => b.at.localeCompare(a.at));
    return askFacts({
      week: weekReq?.facts ?? {}, profile, year: yearOf(today), goal: plan.goal, ratePct: plan.ratePctPerWeek, goalWeightKg: plan.goalWeightKg, weightKg: lastKg,
      day: { ...d, sessions: d.sessions.map((s) => ({ name: s.session.name, done: s.status === 'done' })) }, meals: eaten.map((m) => m.title).filter(Boolean), program,
    });
  });

  // ----- days kept: five medals around the next one -----
  const kept = $derived(badges(meals.map((r) => r.data)));
  const medals = $derived.by(() => {
    const i = kept.all.findIndex((b) => b.id === kept.next);
    const first = Math.max(0, Math.min(kept.all.length - 5, (i < 0 ? kept.all.length : i) - 2));
    return kept.all.slice(first, first + 5);
  });

  let card = $state<'food' | 'training' | 'month' | 'badges' | 'ask' | null>(null);
  const opens = (c: typeof card) => ({ get: () => card === c, set: (v: boolean) => { if (!v && card === c) card = null; } });
  const [food, training, month, badging, asking] = (['food', 'training', 'month', 'badges', 'ask'] as const).map(opens);
</script>

<section aria-label={t.tabs.progress} data-testid="tab-progress" class="flex flex-col gap-7 pt-1">
  {#if !acct || !plan || !profile || !when}
    <p class="text-ink-2" data-testid="no-plan">{t.today.noPlan}</p>
  {:else}
    {#if when.due}
      <div data-testid="checkin-strip">
        <h2 class="text-heading">{t.checkin.ready}</h2>
        <p class="text-callout text-ink-2 mt-1">{t.checkin.cardLine}</p>
        <WaitLine from={when.from} {today} next={when.next} />
        <Button variant="primary" size="lg" full class="mt-1" onclick={() => (cards.checkin = today)} data-testid="checkin-ready">{t.checkin.start}</Button>
      </div>
    {:else}
      <button type="button" class="press block w-full text-left" aria-haspopup="dialog" onclick={() => (cards.checkin = today)} data-testid="checkin-strip">
        <span class="flex items-baseline justify-between gap-3"><span class="text-body font-medium">{t.checkin.row}</span><span class="text-callout text-ink-2 num">{waitText(when.next, today)}</span></span>
        <WaitLine from={when.from} {today} next={when.next} />
        {#if missing}<span class="text-callout text-ink-2 num -mt-1 block" data-testid="checkin-missing">{missing}</span>{/if}
      </button>
    {/if}

    <div data-testid="progress-weight">
      <p class="text-caption text-ink-2" data-testid="progress-label">{read ? t.progress.weighedIn(dayTitle(read.date)) : t.progress.weightTrend}</p>
      <div class="flex min-h-12 items-end justify-between gap-3">
        <p class="text-display num min-w-0" data-testid="progress-value">
          {#if lastKg != null}<!-- the trend stays counted while a finger reads a day in its place --><span class={read ? 'hidden' : ''}><Count value={inUnit(points.length > 1 && trendNow != null ? trendNow : lastKg)} from={points[0]?.trend} format={one} /></span>{#if read}{one(inUnit(read.kg))}{/if}<span class="text-callout text-ink-3 font-normal tracking-normal">{' '}{unit}</span>{/if}
        </p>
        <Button size="sm" onclick={weighIn} data-testid="progress-log-weight">{t.weigh.action}</Button>
      </div>
      <p class="text-callout text-ink-2 num" data-testid="progress-line">{read ? t.progress.trendRead(`${one(inUnit(read.trend))} ${unit}`) : weightLine}</p>
      <div class="mt-3">
        {#key range}
          <TrendChart {points} span={daysBetween(from, today)} goal={goalKg ? { value: inUnit(goalKg), text: t.progress.goalAt(weightText(goalKg, profile.units, 1)) } : undefined} from={shortDate(from)} to={shortDate(today)} label={t.progress.chart(shortDate(from), shortDate(today), trendNow == null ? '' : one(inUnit(trendNow)))} onscrub={(i) => (at = i)} />
        {/key}
      </div>
      <Range bind:value={() => range, (v) => (picked = v)} options={ranges} />
      <div class="mt-2">
        <Row title={t.progress.goal} caption={goal ? goal.line : t.goal[(chosen ?? plan).goal]} value={goalKg ? weightText(goalKg, profile.units) : undefined} chevron onclick={() => (cards.goal = true)} testid="progress-goal-row" />
        {#if goal && goal.total >= 0.2}
          <div data-testid="progress-goal-track"><Bar value={goal.done} target={goal.total} zone={[goal.total, Infinity]} label={t.progress.goalTrack(num(Math.round((goal.done / goal.total) * U.percent)))} /></div>
          {#if goal.by}<p class="text-callout text-ink-2 num mt-2" data-testid="progress-goal-by">{goal.by}</p>{/if}
        {/if}
      </div>
    </div>

    <button type="button" class="press border-line block w-full border-t pt-5 text-left" aria-haspopup="dialog" aria-label="{t.progress.thisWeek}. {t.progress.month}" onclick={() => (card = 'month')} data-testid="progress-history">
      <span class="flex items-baseline justify-between gap-3"><span class="text-heading">{t.progress.thisWeek}</span><span class="text-callout text-ink-2">{t.progress.month}</span></span>
      <span class="mt-3 grid grid-cols-7 gap-1.5">
        {#each { length: 7 } as _, i (i)}{@const date = addDays(week!.start, i)}<span class="rise" style="--i: {i + 2}"><DayPlate day={date > today ? null : acct.day(date)} photo={photos.get(date)} label={t.week.letters[(i + 6) % 7]} today={date === today} /></span>{/each}
      </span>
      {#if found}<span class="text-callout text-ink-2 num mt-3 block" data-testid="progress-finding">{t.progress.finding[found.on](num(Math.abs(found.kcal)), found.kcal > 0)}</span>{/if}
    </button>

    <div class="border-line border-t pt-2">
      <Row title={t.progress.food} caption={ate == null ? t.progress.weekNone : t.progress.weekGap(gap, num(Math.abs(gap)))} value={ate == null ? undefined : num(Math.round(ate))} unit={t.after.kcalDay} chevron onclick={() => (card = 'food')} testid="progress-food" />
      <Row title={t.progress.training} caption={week?.training.done ? t.progress.workouts(num(week.training.done)) : program?.sessions.length ? t.progress.workoutsNone : t.progress.trainingNone} chevron onclick={() => (card = 'training')} testid="progress-training" />
      <Row title={t.plan.how} chevron onclick={() => { view.date = today; cards.how = true; }} testid="progress-how" />
    </div>

    <button type="button" class="press border-line block w-full border-t pt-5 text-left" aria-haspopup="dialog" onclick={() => (card = 'badges')} data-testid="days-kept">
      <span class="text-heading num block">{t.progress.kept(kept.days)}</span>
      <span class="text-callout text-ink-2 block">{t.progress.keptLine}</span>
      <span class="mt-3 flex justify-between">{#each medals as b, i (b.id)}<span class="rise" style="--i: {i + 2}"><Medal id={b.id} earned={b.earned} size={52} part={b.id === kept.next ? kept.days / b.need : 0} /></span>{/each}</span>
    </button>

    <Button full onclick={() => (card = 'ask')} data-testid="ask-open"><Sparkles size={18} strokeWidth={1.9} aria-hidden="true" />{t.ask.open}</Button>

    <FoodCard bind:open={food.get, food.set} bind:range={() => range, (v) => (picked = v)} {ranges} {from} {acct} {plan} {profile} />
    <TrainingCard bind:open={training.get, training.set} {acct} planned={!!program?.sessions.length} />
    <HistoryCard bind:open={month.get, month.set} {acct} {photos} />
    <BadgesCard bind:open={badging.get, badging.set} {kept} />
    {#if asked}<AskCard bind:open={asking.get, asking.set} facts={asked} week={weekReq} localDate={today} />{/if}
  {/if}
</section>
