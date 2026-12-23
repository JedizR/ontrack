<!-- The day: how much, what was eaten, and what else counts. The meter is the mark, the meals are the colour, and at most
     one suggestion speaks at a time. Any day in the strip shows the same way. -->
<script lang="ts" module>
  import { snapped } from '$ui/snap';
  let first = !snapped; // the page comes in once, on the first paint of a session
</script>
<script lang="ts">
  import { onMount } from 'svelte';
  import { fade } from 'svelte/transition';
  import X from '@lucide/svelte/icons/x';
  import Plus from '@lucide/svelte/icons/plus';
  import Camera from '@lucide/svelte/icons/camera';
  import Bar from '$ui/Bar.svelte';
  import Box from '$ui/Box.svelte';
  import BoxHead from '$ui/BoxHead.svelte';
  import Button from '$ui/Button.svelte';
  import Count from '$ui/Count.svelte';
  import Facts from '$ui/Facts.svelte';
  import Meter from '$ui/Meter.svelte';
  import Plate from '$ui/Plate.svelte';
  import Row from '$ui/Row.svelte';
  import Skeleton from '$ui/Skeleton.svelte';
  import SwipeRow from '$ui/SwipeRow.svelte';
  import Tick from '$ui/Tick.svelte';
  import WeekStrip from '$ui/WeekStrip.svelte';
  import { cards } from '$ui/cards.svelte';
  import { view } from '$ui/view.svelte';
  import { collapse, dur, haptic } from '$ui/haptics';
  import { undoToast } from '$ui/toast.svelte';
  import { sessionTitle } from '$ui/session-title';
  import { db } from '$data/store.svelte';
  import { prefs } from '$data/prefs.svelte';
  import { reads } from '$data/reads.svelte';
  import { session } from '$data/session.svelte';
  import { sync } from '$data/sync.svelte';
  import { askCoach, type CoachAnswer } from '$data/coach';
  import { clearSessionLog, closeDay, deleteMeal, logSession, reopenDay, saveMeal } from '$data/actions';
  import { comeback } from '$core/badges';
  import { gapCandidates, gapFacts } from '$core/coach-facts';
  import { addDays, dayTitle, daysBetween, stampOn } from '$core/dates';
  import { dayView, planFor, recentFoods, titleOf, totals, usualMeals } from '$core/day';
  import { easyAdds, easyDue } from '$core/easy';
  import { proteinBand, sessionKcal, V } from '$core/engine';
  import { num } from '$core/format';
  import { firstWeek } from '$core/guide';
  import { checkinDueOn } from '$core/progress';
  import { ids, type Meal, type MealItem, type Session } from '$core/records';
  import { itemFor, loadFoods, type Food } from '$core/tables/foods';
  import { weightText } from '$core/units';
  import * as t from '$words';
  import MealRow from './MealRow.svelte';
  import Moment from './Moment.svelte';

  const weighIn = (date: string) => import('$features/log/weigh').then((m) => m.weighIn(date));

  // ----- the day in view -----
  const bringing = $derived(!!session.user && !sync.pulled && sync.status === 'syncing');
  const profile = $derived(db.get('profile', 'profile'));
  const plans = $derived(db.live('plan'));
  const sessions = $derived(db.get('program', 'program')?.sessions ?? []);
  const logs = $derived(db.live('slog').map((r) => r.data));
  const allMeals = $derived(db.live('meal'));
  const byDate = $derived.by(() => {
    const m = new Map<string, { id: string; data: Meal }[]>();
    for (const r of allMeals) m.get(r.data.date)?.push(r) ?? m.set(r.data.date, [r]);
    return m;
  });
  const viewOf = (date: string) => {
    const plan = planFor(plans, date);
    return plan && profile ? { plan, ...dayView({ plan, sex: profile.sex, mode: profile.calorieMode, date, sessions, logs, meals: (byDate.get(date) ?? []).map((r) => r.data) }) } : null;
  };
  const day = $derived(viewOf(view.date));
  // eight weeks to slide through; older days are in Progress
  const week = $derived(Array.from({ length: 56 }, (_, i) => addDays(view.today, i - 55)).map((date) => { const logged = byDate.has(date); return { date, logged, onTrack: logged && !!viewOf(date)?.counts }; }));
  const closed = $derived(!!db.get('day', ids.day(view.date))?.closed);

  // a supplement with no calories is taken, not eaten
  const isTaken = (m: Meal) => m.method === 'supplement' && totals(m.items).kcal === 0;
  type Entry = { id: string; at: string; meal?: Meal; read?: (typeof reads.list)[number] };
  const logged = $derived([...(byDate.get(view.date) ?? [])].sort((a, b) => b.data.at.localeCompare(a.data.at)));
  const taken = $derived(logged.filter((r) => isTaken(r.data)).reverse());
  const entries = $derived<Entry[]>([
    ...reads.list.filter((r) => r.date === view.date).map((r) => ({ id: r.id, at: r.at, read: r })),
    ...logged.filter((r) => !isTaken(r.data) && !reads.list.some((x) => x.id === r.id)).map((r) => ({ id: r.id, at: r.data.at, meal: r.data })),
  ].sort((a, b) => b.at.localeCompare(a.at)));

  // what is left, in words; over is said as plainly as under
  const left = $derived.by(() => {
    if (!day) return '';
    const { kcal } = day.eaten;
    const on = view.past || closed ? day.counts : kcal >= day.zone[0] && kcal <= day.zone[1];
    if (on) return t.today.onTrack;
    const n = Math.round(Math.abs(day.target - kcal));
    return `${num(n)} ${kcal > day.target ? t.after.over : day.plan.goal === 'gain' ? t.after.toGo : t.after.left}`;
  });
  const macros = $derived(day ? [
    { key: 'protein', label: t.today.protein, value: day.eaten.protein, target: day.macros.proteinG, zone: proteinBand(day.macros.proteinG) },
    { key: 'carbs', label: t.today.carbs, value: day.eaten.carbs, target: day.macros.carbsG, zone: undefined },
    { key: 'fat', label: t.today.fat, value: day.eaten.fat, target: day.macros.fatG, zone: undefined },
  ] : []);

  // ----- one suggestion at a time, today only -----
  const remind = $derived(prefs.remind);
  const back = $derived(comeback(allMeals.map((r) => r.data), view.today, daysBetween));
  const checkinDue = $derived(remind.checkin && !!profile && checkinDueOn(plans, profile.checkinWeekday, view.today) && !db.get('checkin', ids.checkin(view.today)));
  const gap = $derived(day ? day.target - day.eaten.kcal : 0);
  const easyDueNow = $derived(remind.easy && !!day && easyDue({ goal: day.plan.goal, time: view.time, eaten: day.eaten.kcal, target: day.target, closed }));
  const proteinLeft = $derived(day ? Math.round(proteinBand(day.macros.proteinG)[0] - day.eaten.protein) : 0);
  const proteinDue = $derived(!!day && !view.past && !closed && logged.length > 0 && view.time >= '12:00' && proteinLeft >= 15 && gap >= 150);
  const weights = $derived(db.live('weight').map((r) => r.data));
  const guide = $derived.by(() => {
    if (prefs.guideHidden || !profile || !plans.length || !allMeals.length) return null; // the first photo comes before the guide
    const p = profile;
    const g = firstWeek({ start: plans.map((r) => r.data.effectiveFrom).sort()[0], today: view.today, dueOn: (d) => checkinDueOn(plans, p.checkinWeekday, d), meals: allMeals.filter((r) => !isTaken(r.data)).map((r) => r.data.date), weights: weights.map((w) => w.date), logs, sessions });
    return g && (!g.complete || g.finished) ? g : null;
  });
  const say = $derived(view.past || !day ? null : back !== null ? 'back' : checkinDue ? 'checkin' : easyDueNow ? 'easy' : proteinDue ? 'protein' : guide ? 'guide' : null);

  let foods = $state<Food[] | null>(null);
  $effect(() => { if ((easyDueNow || proteinDue) && !foods) loadFoods().then((f) => (foods = f), () => undefined); });
  // foods this person already eats come first; the coach picks three that fit what is left and says why
  let answer = $state<CoachAnswer | null>(null);
  let asked = '';
  $effect(() => {
    if (!proteinDue || !foods) { asked = ''; answer = null; return; }
    const kcalLeft = Math.round(gap), recent = recentFoods(allMeals.map((r) => r.data), 40), times = new Map<string, number>();
    for (const m of allMeals) for (const it of m.data.items) if (it.foodId) times.set(it.foodId, (times.get(it.foodId) ?? 0) + 1);
    const candidates = gapCandidates({ foods, recent, kcalLeft }).sort((a, b) => (times.get(b.id) ?? 0) - (times.get(a.id) ?? 0));
    const key = `${view.date}:${Math.round(proteinLeft / 10)}:${candidates.map((c) => c.id).join()}`;
    if (key === asked || candidates.length < 3) return;
    asked = key;
    void askCoach({ kind: 'gap', facts: gapFacts({ kcalLeft, proteinLeft }), localDate: view.date, candidates }).then((a) => { if (asked === key) answer = a; });
  });
  const own = (id: string) => db.get('food', id)?.per100;
  const picks = $derived.by<{ item: MealItem; why: string; adds: string }[]>(() => {
    if (!foods) return [];
    const recent = recentFoods(allMeals.map((r) => r.data), 20);
    if (say === 'easy') return easyAdds(foods, recent.map((r) => r.foodId), gap, own).map((item) => ({ item, why: '', adds: t.after.kcalN(num(Math.round(item.kcal))) }));
    if (say !== 'protein') return [];
    return (answer?.picks ?? []).flatMap((p) => {
      const f = foods!.find((x) => x.id === p.id);
      if (!f) return [];
      const item = itemFor(f, recent.find((r) => r.foodId === p.id)?.grams || f.portions.find((x) => x.label !== '100 g')?.grams || 100, own(f.id));
      return [{ item, why: p.reason, adds: t.today.gapAdd(num(Math.round(item.protein))) }];
    });
  });
  // what this person usually eats around now, offered while nothing is on the day
  const usual = $derived(!view.past && !entries.length ? usualMeals(allMeals, view.time).slice(0, 3) : []);

  // ----- doing things -----
  function log(m: Pick<Meal, 'title' | 'items' | 'method'>) {
    haptic();
    const id = saveMeal({ date: view.date, at: stampOn(view.date), title: m.title, method: m.method === 'photo' ? 'saved' : m.method, items: $state.snapshot(m.items) as MealItem[] });
    reads.fresh = id;
    undoToast(t.add.logged(titleOf(m)), () => { deleteMeal(id); });
  }
  const bySupplement = (m: Meal) => m.method === 'supplement' && !!m.items[0]?.supplementId && !!db.get('supplement', m.items[0].supplementId);
  function open(id: string, m: Meal) {
    if (bySupplement(m)) cards.supplement = { id: m.items[0].supplementId!, meal: id };
    else cards.meal = id;
  }
  const remove = (e: Entry) => undoToast(e.meal?.method === 'supplement' ? t.supplement.deleted(titleOf(e.meal)) : t.toast.mealDeleted, e.meal ? deleteMeal(e.id) : reads.drop(e.id));
  const mark = (s: Session, done: boolean) => (done ? clearSessionLog(view.date, s.key) : logSession({ date: view.date, sessionKey: s.key, status: 'done' }));
  const factsOf = (s: Session, status?: string) => status === 'skipped' ? [t.today.skippedLine] : [sessionTitle(s) !== t.train.types[s.type] && t.train.types[s.type], t.after.minN(num(s.minutes)), t.today.burn(num(Math.round(sessionKcal(s, day!.plan.weightKg))))];
  const weighed = $derived(weights.find((w) => w.date === view.date));
  const lastWeigh = $derived(weights.map((w) => w.date).filter((d) => d <= view.today).sort().at(-1));
  const finishable = $derived(entries.length > 0 && (view.past || view.time >= `${String(V.finishDayHour).padStart(2, '0')}:00`));

  const animate = first;
  onMount(() => { first = false; });
  const rise = (i: number, cls = '') => ({ class: animate ? `rise ${cls}` : cls, style: `--i: ${i}` });
</script>

{#snippet suggestions(title: string, line: string)}
  <BoxHead {title} {line} />
  <div class="mt-3 flex flex-col gap-1.5">
    {#each picks as p (p.item.foodId)}
      <div class="flex min-h-14 items-center gap-3" data-testid="pick">
        <div class="min-w-0 flex-1"><p class="text-body truncate font-medium">{p.item.name}</p><p class="text-callout text-ink-2 truncate"><Facts facts={[`${num(p.item.grams ?? 0)} ${t.after.g}`, p.why]} /></p></div>
        <Button size="sm" onclick={() => log({ title: p.item.name, items: [p.item], method: 'search' })} data-testid="pick-add">{p.adds}</Button>
      </div>
    {/each}
  </div>
  {#if say === 'protein' && answer?.source === 'ai'}<p class="text-caption text-ink-3 mt-3">{t.coach.written}</p>{/if}
{/snippet}

<section aria-label={t.tabs.today} data-testid="tab-today" class="flex flex-col gap-6 pt-1 short:gap-4">
  {#if sync.status === 'auth'}
    <Box data-testid="session-expired">
      <BoxHead title={t.session.expired} line={session.wrongAccount && prefs.lastEmail ? t.session.wrongAccount(prefs.lastEmail) : t.session.expiredLead}>
        {#snippet action()}<Button variant="primary" onclick={() => (cards.signin = true)} data-testid="session-signin">{t.shell.signIn}</Button>{/snippet}
      </BoxHead>
    </Box>
  {/if}

  {#if bringing}
    <div class="flex flex-col gap-5" data-testid="bringing" aria-busy="true">
      <p class="text-callout text-ink-2">{t.session.bringing}</p>
      <Skeleton class="h-14 rounded-md" /><Skeleton class="h-47.5 rounded-full" /><Skeleton class="h-15 rounded-md" /><Skeleton class="h-15 rounded-md" />
    </div>
  {:else if !day}
    <p class="text-ink-2" data-testid="no-plan">{t.today.noPlan}</p>
  {:else}
    <div {...rise(0)}><WeekStrip days={week} today={view.today} selected={view.date} onselect={(d) => (view.date = d)} /></div>

    <div {...rise(1)} data-testid="hero">
      <button type="button" class="press block w-full" aria-haspopup="dialog" aria-label="{num(Math.round(day.eaten.kcal))} {t.after.ofKcal(num(day.target))}, {left}. {t.today.how}" onclick={() => (cards.how = true)} data-testid="hero-open">
        <Meter value={day.eaten.kcal} target={day.target} zone={day.zone} scope={view.date} label="{num(Math.round(day.eaten.kcal))} {t.after.ofKcal(num(day.target))}">
          <span class="text-hero num" data-testid="hero-value"><Count value={day.eaten.kcal} /></span>
          <span class="text-callout text-ink-2 num mt-1.5">{t.after.ofKcal(num(day.target))}</span>
          <span class="text-callout num mt-0.5 font-medium {left === t.today.onTrack ? 'text-done-ink' : ''}" data-testid="hero-left">{left}</span>
        </Meter>
      </button>
      <div class="mt-5 grid grid-cols-3 gap-5 short:mt-4">
        {#each macros as m (m.key)}
          <div class="min-w-0" data-testid="macro-{m.key}">
            <p class="text-caption text-ink-2">{m.label}</p>
            <p class="text-body num mb-2 font-medium"><Count value={m.value} /><span class="text-caption text-ink-3 font-normal">{' '}/ {num(m.target)} {t.after.g}</span></p>
            <Bar value={m.value} target={m.target} zone={m.zone} label="{m.label} {num(Math.round(m.value))} {t.after.ofGrams(num(m.target))}" />
          </div>
        {/each}
      </div>
    </div>

    {#key view.date}
      <div class="flex flex-col gap-6" in:fade={{ duration: dur('--d-fade') }}>
        {#if say && say !== 'guide' && (say !== 'easy' && say !== 'protein' || picks.length)}
          <div in:collapse out:collapse={{ leave: true }}>
            <Box data-testid="say-{say}">
              {#if say === 'back'}
                <BoxHead title={t.today.backTitle} line={t.today.backLine(num(back ?? 0))}>{#snippet action()}<Button variant="primary" onclick={() => (cards.add = true)} data-testid="back-add">{t.today.nothingAction}</Button>{/snippet}</BoxHead>
              {:else if say === 'checkin'}
                <BoxHead title={t.checkin.cardTitle} line={t.checkin.cardLine}>{#snippet action()}<Button variant="primary" onclick={() => (cards.checkin = view.today)} data-testid="checkin-open">{t.checkin.open}</Button>{/snippet}</BoxHead>
              {:else if say === 'easy'}{@render suggestions(t.today.easyTitle(num(Math.round(gap))), t.today.easyLine)}
              {:else if say === 'protein'}{@render suggestions(t.today.gapTitle(num(proteinLeft)), t.today.gapLine)}
              {/if}
            </Box>
          </div>
        {/if}

        <div {...rise(2)} data-testid="meals" aria-label={t.today.meals}>
          {#each entries as e (e.id)}
            <SwipeRow ondelete={() => remove(e)} testid="meal">
              <MealRow id={e.id} meal={e.meal} read={e.read} caption={e.meal && bySupplement(e.meal) ? t.supplement.amount(num(e.meal.items[0]?.scoops ?? 1, 1), e.meal.items.length > 1) : undefined} onclick={() => e.meal && open(e.id, e.meal)} />
            </SwipeRow>
          {:else}
            <!-- nothing yet: the plate is empty, and one tap fills it -->
            <button type="button" class="press flex w-full items-center gap-4 text-left" onclick={() => (cards.add = true)} data-testid="first-meal">
              <span class="size-20 flex-none"><Plate><Camera size={22} strokeWidth={1.9} /></Plate></span>
              <span class="min-w-0 flex-1"><span class="text-body block font-medium">{view.past ? t.today.noMeals : allMeals.length ? t.today.nothingTitle : t.today.firstMealTitle}</span><span class="text-callout text-ink-2 block">{t.today.firstMealLine}</span></span>
            </button>
          {/each}
          {#if usual.length}
            <div class="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5" aria-label={t.today.usual} data-testid="usual">
              {#each usual as { id, data: m } (id)}<button type="button" class="press bg-surface-2 active:bg-surface-3 text-callout flex h-11 max-w-60 flex-none items-center gap-1.5 rounded-full pr-4 pl-3 font-medium" aria-label={t.add.again(titleOf(m))} onclick={() => log(m)}><Plus size={16} strokeWidth={2.25} class="text-ink-3 flex-none" aria-hidden="true" /><span class="truncate">{titleOf(m)}</span></button>{/each}
            </div>
          {/if}
        </div>

        {#if say === 'guide' && guide}
          <div in:collapse out:collapse={{ leave: true }}>
            <Box data-testid="say-guide">
              <div class="flex items-start gap-2">
                <BoxHead class="min-w-0 flex-1" title={guide.finished ? t.guide.doneTitle : t.guide.count(num(guide.done))} line={(guide.finished ? t.guide.doneLine : t.guide.next[guide.next])(dayTitle(guide.checkin).replace(/ (\d)/, '\u00a0$1'))} />
                <button type="button" class="press text-ink-3 -mt-2.5 -mr-2.5 grid size-11 flex-none place-items-center rounded-full" aria-label={t.guide.hide} onclick={() => { prefs.guideHidden = true; undoToast(t.guide.hidden, () => (prefs.guideHidden = false)); }} data-testid="guide-hide"><X size={18} strokeWidth={2} /></button>
              </div>
              <div class="relative mt-4 h-2.5" aria-hidden="true" data-testid="guide-track">
                <span class="bg-track absolute inset-x-0 top-1 h-0.5 rounded-full"></span>
                <span class="bg-ink absolute inset-x-0 top-1 h-0.5 origin-left rounded-full transition-[scale] duration-[var(--d-move)] ease-[var(--spring)]" style:scale="{guide.done / 3} 1"></span>
                <span class="absolute inset-x-0 top-0 transition-[translate] duration-[var(--d-move)] ease-[var(--spring)]" style:translate="{(guide.done / 3) * 100}% 0"><i class="absolute top-0 left-0 size-2.5 rounded-full {guide.done === 3 ? 'bg-done -ml-2.5' : guide.done ? 'bg-ink -ml-1.5' : 'bg-ink'}"></i></span>
              </div>
            </Box>
          </div>
        {/if}

        <div {...rise(3, 'border-line border-t pt-3')} data-testid="list">
          {#each day.sessions as { session: s, status } (s.key)}
            <div class="flex items-center gap-2" data-testid="session-{s.key}">
              <Tick done={status === 'done'} label="{sessionTitle(s)}, {t.today.done}" onclick={() => mark(s, !!status)} testid="session-done" />
              <button type="button" class="flex min-h-14 min-w-0 flex-1 flex-col justify-center text-left" disabled={!!status} aria-label={t.today.more(sessionTitle(s))} onclick={() => { cards.session = { date: view.date, key: s.key, name: sessionTitle(s) }; }} data-testid="session-more"><span class="text-body truncate font-medium {status ? 'text-ink-2' : ''}">{sessionTitle(s)}</span><span class="text-callout text-ink-2"><Facts facts={factsOf(s, status)} /></span></button>
            </div>
          {:else}
            {#if view.date <= view.today}
              <button type="button" class="active:bg-surface-2 -mx-2 flex min-h-14 w-[calc(100%+1rem)] items-center gap-2 rounded-md px-2 text-left" onclick={() => (cards.activity = view.date)} data-testid="rest-add"><span class="grid size-11 flex-none place-items-center"><span class="border-edge text-ink-2 grid size-6.5 place-items-center rounded-full border-[1.75px] border-dashed"><Plus size={14} strokeWidth={2.25} aria-hidden="true" /></span></span><span><span class="text-body block font-medium">{sessions.length ? t.today.restDay : t.today.moved}</span><span class="text-callout text-ink-2 block">{t.activity.restAdd}</span></span></button>
            {/if}
          {/each}
          <div class="flex items-center gap-2" data-testid="weigh">
            <Tick done={!!weighed} label={t.weigh.action} onclick={() => weighIn(view.date)} testid="weigh-open" />
            <button type="button" class="flex min-h-14 min-w-0 flex-1 items-center justify-between gap-3 text-left" onclick={() => weighIn(view.date)}>
              <span><span class="text-body block font-medium {weighed ? 'text-ink-2' : ''}">{weighed ? t.weigh.done : t.weigh.action}</span>{#if !weighed}<span class="text-callout text-ink-2 block">{view.past ? t.weigh.none : lastWeigh ? t.weigh.promptDays(num(daysBetween(lastWeigh, view.today))) : t.weigh.promptFirst}</span>{/if}</span>
              {#if weighed}<span class="text-body num font-medium">{weightText(weighed.kg, profile?.units ?? 'metric')}</span>{/if}
            </button>
          </div>
          {#each taken as { id, data: m } (id)}
            <div class="flex items-center gap-2"><Tick done label={t.supplement.takenChip(titleOf(m))} onclick={() => remove({ id, at: m.at, meal: m })} /><button type="button" class="text-body text-ink-2 min-h-14 min-w-0 flex-1 truncate text-left font-medium" onclick={() => open(id, m)} data-testid="taken">{titleOf(m)}</button></div>
          {/each}
          <!-- a finished day counts as complete for the check-in -->
          {#if closed || finishable}
            <div class="flex items-center gap-2"><Tick done={closed} label={t.today.finish} onclick={() => (closed ? reopenDay(view.date) : closeDay(view.date))} testid="day-finish" /><span class="min-w-0"><span class="text-body block font-medium {closed ? 'text-ink-2' : ''}">{closed ? t.today.finished : t.today.finish}</span><span class="text-callout text-ink-2 block">{t.today.finishLine}</span></span></div>
          {/if}
        </div>
      </div>
    {/key}
  {/if}
</section>
<Moment />
