<!-- The day: how much, what was eaten, and what else counts. The meter is the mark, the meals are the colour, and what
     the app has to say waits in a pile behind the dock. Any day in the strip shows the same way. -->
<script lang="ts" module>
  import { snapped } from '$ui/snap';
  let first = !snapped; // the page comes in once, on the first paint of a session
</script>
<script lang="ts">
  import { onMount, type ComponentProps } from 'svelte';
  import { fade } from 'svelte/transition';
  import Plus from '@lucide/svelte/icons/plus';
  import Camera from '@lucide/svelte/icons/camera';
  import Footprints from '@lucide/svelte/icons/footprints';
  import Moon from '@lucide/svelte/icons/moon';
  import Pill from '@lucide/svelte/icons/pill';
  import Scale from '@lucide/svelte/icons/scale';
  import Bar from '$ui/Bar.svelte';
  import Box from '$ui/Box.svelte';
  import BoxHead from '$ui/BoxHead.svelte';
  import Button from '$ui/Button.svelte';
  import Count from '$ui/Count.svelte';
  import Facts from '$ui/Facts.svelte';
  import Meter from '$ui/Meter.svelte';
  import Plate from '$ui/Plate.svelte';
  import Skeleton from '$ui/Skeleton.svelte';
  import ShakerIcon from '$ui/ShakerIcon.svelte';
  import SwipeRow from '$ui/SwipeRow.svelte';
  import WeekStrip from '$ui/WeekStrip.svelte';
  import { cards } from '$ui/cards.svelte';
  import { view } from '$ui/view.svelte';
  import { dur, haptic } from '$ui/haptics';
  import { toss } from '$ui/toss';
  import { toast, undoToast } from '$ui/toast.svelte';
  import { sessionTitle } from '$core/session-title';
  import { SESSION_ICONS } from '$ui/session-icons';
  import { db } from '$data/store.svelte';
  import { prefs } from '$data/prefs.svelte';
  import { reads } from '$data/reads.svelte';
  import { session } from '$data/session.svelte';
  import { sync } from '$data/sync.svelte';
  import { waiting } from '$data/friends.svelte';
  import type { CoachAnswer } from '$data/coach';
  import { clearSessionLog, closeDay, deleteMeal, logAgain, logSession, logSupplement, reopenDay, saveMeal } from '$data/actions';
  import { badges, comeback } from '$core/badges';
  import { addDays, dayTitle, daysBetween, stampOn, weekdayOf } from '$core/dates';
  import { dayView, NEAR, planFor, recentFoods, titleOf, totals, usualMeals } from '$core/day';
  import { easyAdds, easyDue } from '$core/easy';
  import { proteinBand, sessionKcal, V } from '$core/engine';
  import { num } from '$core/format';
  import { firstWeek } from '$core/guide';
  import { checkinDueOn, checkinWhen } from '$core/checkin-when';
  import { ids, type Meal, type MealItem, type Session, type Supplement } from '$core/records';
  import { itemFor, loadFoods, type Food } from '$core/tables/foods';
  import { weightText } from '$core/units';
  import * as t from '$words';
  import MealRow from './MealRow.svelte';
  import Todo from './Todo.svelte';
  import Pile, { type Thing } from './Pile.svelte';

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
  // eight weeks to slide through, each Sunday to Saturday; older days are in Progress
  const saturday = $derived(addDays(view.today, 6 - ((weekdayOf(view.today) + 1) % 7)));
  const week = $derived(Array.from({ length: 56 }, (_, i) => addDays(saturday, i - 55)).map((date) => { const v = byDate.has(date) ? viewOf(date) : null; return { date, logged: byDate.has(date), onTrack: !!v?.counts, over: !!v && v.eaten.kcal > v.zone[1] }; }));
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

  // what is left, in words; over is said as plainly as under, and being on track hides neither
  const left = $derived.by(() => {
    if (!day) return { on: false, over: false, words: [] as string[] };
    const { kcal } = day.eaten, n = Math.round(Math.abs(day.target - kcal));
    const on = view.past || closed ? day.counts : kcal >= day.zone[0] && kcal <= day.zone[1];
    const over = kcal > day.target, by = `${num(n)} ${over ? t.after.over : day.plan.goal === 'gain' ? t.after.toGo : t.after.left}`;
    return { on, over: over && n >= NEAR, words: on ? [t.today.onTrack, ...(n >= NEAR ? [by] : [])] : [by] };
  });
  const macros = $derived(day ? [
    { key: 'protein', label: t.today.protein, value: day.eaten.protein, target: day.macros.proteinG, zone: proteinBand(day.macros.proteinG) },
    { key: 'carbs', label: t.today.carbs, value: day.eaten.carbs, target: day.macros.carbsG, zone: undefined },
    { key: 'fat', label: t.today.fat, value: day.eaten.fat, target: day.macros.fatG, zone: undefined },
  ] : []);

  // ----- what the pile holds, today only -----
  const remind = $derived(prefs.remind);
  const back = $derived(comeback(allMeals.map((r) => r.data), view.today, daysBetween));
  const checkinDue = $derived(remind.checkin && !!profile && checkinWhen(plans, profile.checkinWeekday, view.today, db.live('checkin').map((r) => r.data.date)).due);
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
  const waitingFor = $derived(waiting());
  const earned = $derived(badges(allMeals.map((r) => r.data)).all.filter((b) => b.earned).map((b) => b.id));
  // the first look, once this phone holds the account's meals: what it earned before is simply there
  $effect(() => { if (db.ready && prefs.badges === null && sync.pulledNow) prefs.badges = earned; });
  const fresh = $derived(prefs.badges === null ? undefined : earned.filter((b) => !prefs.badges!.includes(b)).at(-1));
  // what the pile behind the dock holds, first things first; one thrown away is gone for the day
  const things = $derived.by<Thing[]>(() => {
    if (view.past || !day) return [];
    const all: (Thing | false)[] = [
      back !== null && { id: 'back', kind: 'back', title: t.today.backTitle },
      fresh !== undefined && { id: `badge-${fresh}`, kind: 'badge', title: t.pile.badge },
      checkinDue && { id: 'checkin', kind: 'checkin', title: t.pile.week },
      waitingFor > 0 && { id: `requests-${waitingFor}`, kind: 'requests', title: t.pile.requests(num(waitingFor)) },
      easyDueNow && offers('easy').length > 0 && { id: 'food', kind: 'easy', title: t.today.easyTitle(num(Math.round(gap))) },
      !easyDueNow && proteinDue && offers('protein').length > 0 && { id: 'food', kind: 'protein', title: t.today.gapTitle(num(proteinLeft)) },
      !!guide && { id: `guide-${guide.done}`, kind: 'guide', title: guide.finished ? t.guide.doneTitle : t.guide.count(num(guide.done)) },
    ];
    return all.filter((x): x is Thing => !!x && prefs.away[x.id] !== view.today);
  });
  function putAway(x: Thing) {
    if (x.kind === 'badge') prefs.badges = earned;
    prefs.away = { ...Object.fromEntries(Object.entries(prefs.away).filter(([, d]) => d === view.today)), [x.id]: view.today };
  }

  let foods = $state<Food[] | null>(null);
  $effect(() => { if ((easyDueNow || proteinDue) && !foods) loadFoods().then((f) => (foods = f), () => undefined); });
  // foods this person already eats come first; the coach picks three that fit what is left and says why
  let answer = $state<CoachAnswer | null>(null);
  let asked = '';
  $effect(() => {
    if (!proteinDue || !foods) { asked = ''; answer = null; return; }
    const gone = { foods, meals: allMeals.map((r) => r.data), kcalLeft: Math.round(gap), proteinLeft, date: view.date };
    void import('./gap').then(({ gapAsk }) => {
      const q = gapAsk(gone);
      if (!q || q.key === asked) return;
      asked = q.key;
      void q.ask().then((a) => { if (asked === q.key) answer = a; });
    }, () => undefined);
  });
  const own = (id: string) => db.get('food', id)?.per100;
  const offers = (kind: 'easy' | 'protein') => {
    if (!foods) return [];
    const recent = recentFoods(allMeals.map((r) => r.data), 20);
    if (kind === 'easy') return easyAdds(foods, recent.map((r) => r.foodId), gap, own).map((item) => ({ item, why: '', adds: t.after.kcalN(num(Math.round(item.kcal))) }));
    return (answer?.picks ?? []).flatMap((p) => {
      const f = foods!.find((x) => x.id === p.id);
      if (!f) return [];
      const item = itemFor(f, recent.find((r) => r.foodId === p.id)?.grams || f.portions.find((x) => x.label !== '100 g')?.grams || 100, own(f.id));
      return [{ item, why: p.reason, adds: t.today.gapAdd(num(Math.round(item.protein))) }];
    });
  };
  // what this person usually eats: anything while the day is empty, then only what belongs to this hour and is not on it yet
  const usual = $derived.by(() => {
    const had = new Set(logged.map((r) => titleOf(r.data)));
    return view.past ? [] : usualMeals(allMeals, view.time, entries.length > 0).filter(({ data: m }) => { const name = titleOf(m); return !had.has(name) && had.add(name); }).slice(0, 3);
  });

  // ----- doing things -----
  /** logged again, or a food offered: what was tapped flies to its place on the day */
  function log(from: Element | null, m: Meal | MealItem, id?: string) {
    haptic();
    const at = stampOn(view.date), now = 'items' in m ? logAgain(id!, m, view.date, at) : saveMeal({ date: view.date, at, title: m.name, method: 'search', items: [$state.snapshot(m) as MealItem] });
    reads.fresh = now;
    void toss(from, () => document.querySelector(`[data-pic="${now}"]`));
    undoToast(t.add.logged('items' in m ? titleOf(m) : m.name), () => { deleteMeal(now); });
  }
  const bySupplement = (m: Meal) => m.method === 'supplement' && !!m.items[0]?.supplementId && !!db.get('supplement', m.items[0].supplementId);
  function open(id: string, m: Meal) {
    if (bySupplement(m)) cards.supplement = { id: m.items[0].supplementId!, meal: id };
    else cards.meal = id;
  }
  const remove = (e: Entry) => undoToast(e.meal?.method === 'supplement' ? t.supplement.deleted(titleOf(e.meal)) : t.toast.mealDeleted, e.meal ? deleteMeal(e.id) : reads.drop(e.id));
  function mark(s: Session, done: boolean, extra: boolean) {
    if (!done) return void logSession({ date: view.date, sessionKey: s.key, status: 'done' });
    const undo = clearSessionLog(view.date, s.key);
    if (extra) undoToast(t.train.removed, undo);   // the program shows its own again; an activity is gone from the day
  }
  const weighed = $derived(weights.find((w) => w.date === view.date));
  const lastWeigh = $derived(weights.map((w) => w.date).filter((d) => d <= view.today).sort().at(-1));
  const finishable = $derived(entries.length > 0 && (view.past || view.time >= `${String(V.finishDayHour).padStart(2, '0')}:00`));

  function finish() {
    if (closed) return void reopenDay(view.date);
    const plates = entries.filter((e) => e.meal);
    closeDay(view.date);
    void import('./seal').then(({ seal }) => seal(plates, () => document.querySelector('[data-testid="week"] [aria-pressed="true"] [data-dot]'))).catch(() => undefined).then(() => toast(t.today.finishLine));
  }
  // tubs in use: a fortnight without one and it no longer asks
  const tubs = $derived(db.live('supplement').filter((s) => allMeals.some((m) => m.data.items[0]?.supplementId === s.id && daysBetween(m.data.date, view.today) <= 14)).slice(0, 3));
  /** taken as last time, in one tap; its name opens the amount */
  let taking = '';   // the milk may have to be looked up first; a second tap in that time is the same one
  async function tub(id: string, s: Supplement) {
    const had = logged.find((r) => r.data.items[0]?.supplementId === id), date = view.date;
    if (had) return remove({ id: had.id, at: had.data.at, meal: had.data });
    if (taking === id) return;
    taking = id;
    const mix = s.lastMix, milk = mix && (await loadFoods().catch(() => [] as Food[])).find((f) => f.id === mix.foodId);
    taking = '';
    if (mix && !milk) return void (cards.supplement = { id });
    const r = logSupplement(id, s.lastScoops ?? 1, milk ? { food: milk, grams: mix!.grams } : null, date, stampOn(date));
    if (r) undoToast(t.supplement.tookToast(s.name), r.undo);
  }
  const todos = $derived<(ComponentProps<typeof Todo> & { key: string; at?: string })[]>(!day ? [] : [
    { key: 'weigh', at: 'weigh', icon: Scale, name: weighed ? weightText(weighed.kg, profile?.units ?? 'metric') : t.weigh.action, label: t.weigh.action, what: weighed ? undefined : view.past ? t.weigh.none : lastWeigh ? t.weigh.promptDays(num(daysBetween(lastWeigh, view.today))) : t.weigh.promptFirst, done: !!weighed, land: !!weighed, ontick: () => void weighIn(view.date), testid: 'weigh-open' },
    ...tubs.map(({ id, data: s }) => {
      const had = logged.find((r) => r.data.items[0]?.supplementId === id);
      return { key: id, icon: s.perScoop.kcal ? ShakerIcon : Pill, name: s.name.split(' ')[0], label: had ? t.supplement.takenChip(s.name) : s.name, what: s.name, done: !!had, ontick: () => void tub(id, s), onmore: () => { cards.supplement = had ? { id, meal: had.id } : { id }; }, testid: 'tub', more: had ? 'taken' : 'tub-more' };
    }),
    // and whatever else was taken: a second dose, or a tub no longer in use
    ...taken.filter((r) => !tubs.some(({ id }) => logged.find((x) => x.data.items[0]?.supplementId === id)?.id === r.id)).map((r) => ({ key: r.id, icon: Pill, name: r.data.title.split(' ')[0], label: t.supplement.takenChip(r.data.title), what: r.data.title, done: true, ontick: () => remove({ id: r.id, at: r.data.at, meal: r.data }), onmore: () => open(r.id, r.data), testid: 'tub', more: 'taken' })),
    ...day.sessions.map(({ session: s, status, extra }) => ({ key: s.key, at: `session-${s.key}`, icon: SESSION_ICONS[s.type], name: sessionTitle(s), label: `${sessionTitle(s)}, ${t.today.done}`, what: t.today.more(sessionTitle(s)), done: status === 'done', off: status === 'skipped', ontick: () => mark(s, !!status, !!extra), onmore: () => { cards.session = { date: view.date, key: s.key, name: sessionTitle(s) }; }, testid: 'session-done', more: 'session-more' })),
    // a line is five circles, and the evening's last one has its place kept: on a fuller day an activity is under the plus
    ...(view.date > view.today || tubs.length + day.sessions.length > 2 ? [] : [{ key: 'move', icon: Footprints, dashed: true, name: t.today.activity, label: t.activity.title, ontick: () => { cards.activity = view.date; }, testid: 'rest-add' }]),
    ...(closed || finishable ? [{ key: 'finish', icon: Moon, name: closed ? t.today.finishedShort : t.today.finishShort, label: closed ? t.today.finished : t.today.finish, done: closed, ontick: finish, testid: 'day-finish' }] : []),
  ]);

  const animate = first;
  onMount(() => { first = false; });
  const rise = (i: number, cls = '') => ({ class: animate ? `rise ${cls}` : cls, style: `--i: ${i}` });
</script>

{#snippet over()}<span class="text-over-ink">{left.words.at(-1)}</span>{/snippet}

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
      <button type="button" class="press block w-full" aria-haspopup="dialog" aria-label="{num(Math.round(day.eaten.kcal))} {t.after.ofKcal(num(day.target))}, {left.words.join(', ')}. {t.today.how}" onclick={() => (cards.how = true)} data-testid="hero-open">
        <Meter value={day.eaten.kcal} target={day.target} zone={day.zone} scope={view.date} label="{num(Math.round(day.eaten.kcal))} {t.after.ofKcal(num(day.target))}">
          <span class="text-hero num text-[length:min(var(--text-hero),36cqh)]" data-testid="hero-value"><Count value={day.eaten.kcal} /></span>
          <span class="text-ink-2 num mt-1.5 text-[length:min(var(--text-callout),10.5cqh)]">{t.after.ofKcal(num(day.target))}</span>
          <span class="num mt-0.5 text-[length:min(var(--text-callout),10.5cqh)] font-medium {left.on ? 'text-done-ink' : ''}" data-testid="hero-left"><Facts facts={left.over ? [...left.words.slice(0, -1), over] : left.words} /></span>
        </Meter>
      </button>
      <div class="mt-5 grid grid-cols-3 gap-5 short:mt-4">
        {#each macros as m (m.key)}
          <div class="min-w-0" data-testid="macro-{m.key}">
            <p class="text-caption text-ink-2">{m.label}</p>
            <p class="num mb-2 text-[length:min(var(--text-body),4.6vw)] font-medium whitespace-nowrap"><Count value={m.value} /><span class="text-caption text-ink-3 font-normal">{' '}/ {num(m.target)} {t.after.g}</span></p>
            <Bar value={m.value} target={m.target} zone={m.zone} label="{m.label} {num(Math.round(m.value))} {t.after.ofGrams(num(m.target))}" />
          </div>
        {/each}
      </div>
    </div>

    {#key view.date}
      <div class="flex flex-col gap-6" in:fade={{ duration: dur('--d-fade') }}>
        <!-- what the day asks for besides food: one line, in the same place all day, however long the meals under it get -->
        <div {...rise(2, 'todo grid')} style:--n={Math.max(4, Math.min(5, todos.length))} data-testid="list">
          {#each todos as { key, at, ...x } (key)}<div data-testid={at}><Todo {...x} /></div>{/each}
        </div>

        <div {...rise(3)} data-testid="meals" aria-label={t.today.meals}>
          {#each entries as e (e.id)}
            <SwipeRow ondelete={() => remove(e)} testid="meal">
              <MealRow id={e.id} meal={e.meal} read={e.read} caption={e.meal && bySupplement(e.meal) ? t.supplement.amount(num(e.meal.items[0]?.scoops ?? 1, 1), e.meal.items.length > 1) : undefined} onclick={() => e.meal && open(e.id, e.meal)} />
            </SwipeRow>
          {:else}
            <!-- nothing yet: the plate is empty, and one tap fills it -->
            <button type="button" class="press flex w-full items-center gap-2.5 py-2 text-left" onclick={() => (cards.add = true)} data-testid="first-meal">
              <span class="-ml-0.5 size-13 flex-none"><Plate><Camera size={22} strokeWidth={1.9} /></Plate></span>
              <span class="min-w-0 flex-1"><span class="text-body block font-medium">{view.past ? t.today.noMeals : allMeals.length ? t.today.nothingTitle : t.today.firstMealTitle}</span><span class="text-callout text-ink-2 block">{t.today.firstMealLine}</span></span>
            </button>
          {/each}
          {#if usual.length}
            <div class="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5" aria-label={t.today.usual} data-testid="usual">
              {#each usual as { id, data: m } (id)}<button type="button" class="press bg-surface-2 active:bg-surface-3 text-callout flex h-11 max-w-60 flex-none items-center gap-1.5 rounded-full pr-4 pl-3 font-medium" aria-label={t.add.again(titleOf(m))} onclick={(e) => log(e.currentTarget, m, id)}><Plus size={16} strokeWidth={2.25} class="text-ink-3 flex-none" aria-hidden="true" /><span class="truncate">{titleOf(m)}</span></button>{/each}
            </div>
          {/if}
        </div>

      </div>
    {/key}
  {/if}
</section>
<Pile {things} picks={things[0]?.kind === 'easy' || things[0]?.kind === 'protein' ? offers(things[0].kind) : []} written={answer?.source === 'ai'} line={things[0]?.kind === 'back' ? t.today.backLine(num(back ?? 0)) : guide ? (guide.finished ? t.guide.doneLine : t.guide.next[guide.next])(dayTitle(guide.checkin).replace(/ (\d)/, '\u00a0$1')) : ''} part={guide ? guide.done / 3 : 0} badge={fresh ?? null} onpick={(item, from) => log(from, item)} onaway={putAway} />
