<!-- The week's training: seven days, the chosen day's sessions marked done, what the week trains, and ways to change it.
     Training is marked Done, never logged set by set. The week runs Sunday to Saturday; weekdays are stored Monday first. -->
<script lang="ts">
  import { tick } from 'svelte';
  import Check from '@lucide/svelte/icons/check';
  import { fly } from 'svelte/transition';
  import { cards } from '$ui/cards.svelte';
  import { dot } from '$ui/dot';
  import { dur, haptic, pop } from '$ui/haptics';
  import { view } from '$ui/view.svelte';
  import Box from '$ui/Box.svelte';
  import BoxHead from '$ui/BoxHead.svelte';
  import Button from '$ui/Button.svelte';
  import Bar from '$ui/Bar.svelte';
  import Count from '$ui/Count.svelte';
  import Disclosure from '$ui/Disclosure.svelte';
  import Facts from '$ui/Facts.svelte';
  import Floating from '$ui/Floating.svelte';
  import MuscleMap from '$ui/MuscleMap.svelte';
  import Row from '$ui/Row.svelte';
  import Tick from '$ui/Tick.svelte';
  import { undoToast } from '$ui/toast.svelte';
  import { sessionTitle } from '$ui/session-title';
  import { db } from '$data/store.svelte';
  import { clearSessionLog, logSession } from '$data/actions';
  import { planFor } from '$core/day';
  import { addDays, weekdayOf } from '$core/dates';
  import { weekLevels } from '$core/workout';
  import { num } from '$core/format';
  import { analyseProgram, sessionKcal, MUSCLES, V, type Finding, type HybridPoint, type SourceId } from '$core/engine';
  import { LIBRARY } from '$core/tables/exercises';
  import { SOURCES } from '$core/tables/sources';
  import { ids, type Program, type Session, type SessionLog } from '$core/records';
  import * as t from '$words';
  import DaysCard from './DaysCard.svelte';
  import ProgramAiCard from './ProgramAiCard.svelte';
  import SessionCard from './SessionCard.svelte';
  import Suggestion from './Suggestion.svelte';
  import TemplatesCard from './TemplatesCard.svelte';
  import { perDay } from './kcal';

  const profile = $derived(db.get('profile', 'profile'));
  const plans = $derived(db.live('plan'));
  const plan = $derived(planFor(plans, view.today));
  // a plan already waiting for a later day
  const pending = $derived(plans.some((p) => p.data.source === 'edit' && p.data.effectiveFrom > view.today));
  const program: Program = $derived(db.get('program', 'program') ?? { name: '', sessions: [] });
  const sessions = $derived(program.sessions);

  const SUNDAY_FIRST = [6, 0, 1, 2, 3, 4, 5];
  const todayIs = $derived(weekdayOf(view.today));
  const sunday = $derived(addDays(view.today, -((todayIs + 1) % 7)));
  const dateOf = (d: number) => addDays(sunday, (d + 1) % 7);
  const logOf = (s: Session) => db.get('slog', ids.slog(dateOf(s.weekday), s.key))?.status;
  // activities added to a day, outside the program
  const extras = $derived(db.live('slog').map((r) => r.data).filter((l): l is SessionLog & { extra: Session } => !!l.extra && l.date >= sunday && l.date <= view.today));
  const on = (d: number) => sessions.filter((s) => s.weekday === d);
  const stateOf = (d: number) => {
    const list = on(d);
    if (list.length) return list.every((s) => logOf(s) === 'done') ? 'done' : 'planned';
    return extras.some((l) => l.date === dateOf(d)) ? 'done' : 'rest';
  };
  const done = $derived(sessions.filter((s) => logOf(s) === 'done'));
  const burned = $derived(plan ? Math.round([...done, ...extras.map((l) => l.extra)].reduce((a, s) => a + sessionKcal(s, plan.weightKg), 0)) : 0);

  let picked = $state<number | null>(null);
  const day = $derived(picked ?? todayIs);
  const date = $derived(dateOf(day));
  const dayExtras = $derived(extras.filter((l) => l.date === date));

  function mark(s: Session) {
    if (logOf(s) === 'done') clearSessionLog(date, s.key);
    else logSession({ date, sessionKey: s.key, status: 'done' });
  }
  function dropExtra(l: SessionLog) {
    const was = $state.snapshot(l) as SessionLog;
    clearSessionLog(was.date, was.sessionKey);
    undoToast(t.train.removed, () => logSession(was));
  }
  const factsOf = (s: Session) => [logOf(s) === 'skipped' && t.train.skipped, sessionTitle(s) !== t.train.types[s.type] && t.train.types[s.type], t.after.minN(num(s.minutes)), t.train.burns(num(Math.round(sessionKcal(s, plan!.weightKg))))];

  // ----- what it trains: the sessions done this week, before any of them the plan -----
  const analyse = (list: Session[]) => (plan && profile ? analyseProgram(list, { goal: plan.goal, experience: profile.experience, library: LIBRARY }) : null);
  const analysis = $derived(analyse(sessions));
  const lit = $derived(done.length ? analyse(done) : analysis);
  const levels = $derived(lit ? weekLevels(Object.fromEntries(MUSCLES.map((m) => [m, lit.muscles[m].sets]))) : {});
  const litNames = $derived(MUSCLES.filter((m) => levels[m]).map((m) => t.train.muscles[m]).join(', '));
  const doneSets = $derived(done.reduce((a, s) => a + (s.exercises ?? []).reduce((n, e) => n + e.sets, 0), 0));

  let why = $state<string | null>(null);
  function sentence(f: Finding) {
    const r = t.train.recs;
    const m = f.muscle ? t.train.muscles[f.muscle] : '';
    switch (f.kind) {
      case 'addSets': return r.addSets(m, num(f.value, 1), num(f.change ?? 0));
      case 'removeSets': return r.removeSets(m, num(f.value, 1), num(V.setsHigh), num(f.change ?? 0));
      case 'frequency': return r.frequency(m, num(f.value));
      case 'strengthSessions': return r.strengthSessions(num(f.value), num(f.change ?? 0));
      case 'restDay': return r.restDay;
      case 'aerobicIncluded': return r.aerobicIncluded(num(f.value));
      case 'longSession': return r.longSession(num(f.value));
    }
  }
  function hybridSentence(p: HybridPoint) {
    const names = p.weekdays.map((d) => t.train.weekdays[d]);
    const days = names.length > 1 ? t.train.dayList(names.slice(0, -1).join(', '), names[names.length - 1]) : names[0];
    return p.kind === 'spaceOut' ? t.train.hybridPoints.spaceOut(days, num(p.value ?? 0)) : t.train.hybridPoints[p.kind](days);
  }

  // ----- the cards -----
  const MAX_SESSIONS = 28; // the record schema's limit
  let editing = $state<{ session: Session; isNew: boolean } | null>(null);
  let editOpen = $state(false), templates = $state(false), daysOpen = $state(false), aiOpen = $state(false), changing = $state(false);
  // once the first card has given the focus back, so the second can too
  const next = (open: () => void) => { changing = false; void tick().then(tick).then(open); };
  function edit(s: Session) {
    editing = { session: $state.snapshot(s) as Session, isNew: false };
    editOpen = true;
  }
  function add(weekday: number) {
    editing = { session: { key: crypto.randomUUID().slice(0, 8), weekday, name: '', type: 'strength', minutes: 60, intensity: 'moderate' }, isNew: true };
    editOpen = true;
  }
</script>

<!-- one sentence and its Why, which shows the source in place -->
{#snippet point(id: string, text: string, source: SourceId, testid: string)}
  <div class="border-line border-t py-3" data-testid={testid}>
    <p class="text-callout">{text}</p>
    <button type="button" class="text-callout text-ink-2 min-h-11 underline" aria-expanded={why === id} onclick={() => (why = why === id ? null : id)} data-testid="rec-why">{t.train.why}</button>
    {#if why === id}<p class="text-caption text-ink-2" data-testid="rec-source">{source === 'OT' ? t.plan.assumption : SOURCES[source]?.cite}</p>{/if}
  </div>
{/snippet}

<section aria-label={t.tabs.train} data-testid="tab-train" class="flex flex-col gap-7 pt-2 short:gap-5">
  {#if !plan || !profile}
    <p class="text-ink-2" data-testid="no-plan">{t.today.noPlan}</p>
  {:else}
    {#if !sessions.length}
      <div class="flex flex-col items-center gap-2 py-10 text-center short:py-4" data-testid="train-empty">
        <h2 class="text-title text-balance">{t.train.emptyTitle}</h2>
        <p class="text-ink-2 text-balance">{t.train.emptyLine}</p>
        <div class="mt-4 flex w-full flex-col gap-1">
          <Button variant="primary" size="lg" full onclick={() => (templates = true)} data-testid="train-pick">{t.train.pick}</Button>
          <Button size="lg" full onclick={() => add(todayIs)} data-testid="train-build">{t.train.build}</Button>
        </div>
      </div>
    {:else}
      <div data-testid="train-week">
        <div class="-mx-2 grid grid-cols-7" role="group" aria-label={t.train.week} {@attach dot()}>
          {#each SUNDAY_FIRST as d, i (d)}
            {@const state = stateOf(d)}
            {@const name = d === todayIs ? t.train.dayToday(t.train.weekdays[d]) : t.train.weekdays[d]}
            <button type="button" class="rise relative flex min-w-0 flex-col items-center gap-2 pt-1 pb-5 active:opacity-60" style="--i: {i}" aria-pressed={d === day} aria-label={t.train.dayState(name, t.train.states[state])} onclick={() => { if (d !== day) haptic(); picked = d; }} data-testid="train-day-{d}" data-state={state}>
              <span class="text-caption transition-colors duration-[var(--d-settle)] {d === day ? 'text-ink font-medium' : 'text-ink-3'}">{t.week.letters[d]}</span>
              <span class="grid size-10 place-items-center rounded-full border-2 transition-colors duration-[var(--d-settle)] {state === 'done' ? 'border-done bg-done text-on-done' : state === 'planned' ? 'border-ink' : 'border-transparent'}">
                {#if state === 'done'}<span in:pop><Check size={19} strokeWidth={3} aria-hidden="true" /></span>{:else if state === 'rest'}<i class="bg-line-strong size-1.5 rounded-full"></i>{/if}
              </span>
              <i class="absolute bottom-1.5 left-1/2 -ml-[3px] size-1.5" data-dot aria-hidden="true"></i>
            </button>
          {/each}
        </div>
        <p class="text-callout text-ink-2 num mt-1 text-center">
          {#snippet count()}<span data-testid="train-week-done">{t.train.ofDone(num(done.length), num(sessions.length))}</span>{/snippet}
          {#snippet kcal()}<span data-testid="train-week-kcal"><Count value={burned} format={(v) => t.train.burned(num(Math.round(v)))} /></span>{/snippet}
          <Facts facts={[count, kcal]} />
        </p>
      </div>

      <div data-testid="train-chosen">
        <div class="flex items-center justify-between gap-3">
          <h2 class="text-heading">{#key day}<span class="block" in:fly={{ y: 10, duration: dur('--d-settle') }}>{day === todayIs ? t.train.today : t.train.weekdays[day]}</span>{/key}</h2>
          <Button size="sm" onclick={() => (changing = true)} data-testid="train-edit">{t.train.edit}</Button>
        </div>
        {#each on(day) as s (s.key)}
          <div class="flex items-start gap-2 py-1">
            <div class="pt-2"><Tick done={logOf(s) === 'done'} disabled={date > view.today} label="{sessionTitle(s)}, {t.train.done}" onclick={() => mark(s)} testid="train-session-done" /></div>
            <button type="button" class="min-w-0 flex-1 px-2 py-2 text-left active:opacity-60" onclick={() => edit(s)} data-testid="train-session">
              <span class="block font-medium">{sessionTitle(s)}</span>
              <span class="text-callout text-ink-2 block"><Facts facts={factsOf(s)} /></span>
              {#if s.exercises?.length}
                <span class="mt-2 block">
                  {#each s.exercises as e, i (i)}
                    <span class="border-line text-callout flex justify-between gap-3 border-t py-1.5"><span class="min-w-0 truncate">{LIBRARY[e.exerciseId]?.name ?? e.exerciseId}</span><span class="text-ink-2 num flex-none">{t.train.short(num(e.sets), num(e.repsMin), num(e.repsMax))}</span></span>
                  {/each}
                </span>
              {/if}
            </button>
          </div>
        {/each}
        {#each dayExtras as l (l.sessionKey)}
          <div class="flex items-center gap-2 py-1" data-testid="train-extra">
            <Tick done label="{l.extra.name}, {t.train.done}" onclick={() => dropExtra(l)} />
            <div class="min-w-0 flex-1 px-2"><p class="font-medium">{l.extra.name}</p><p class="text-callout text-ink-2"><Facts facts={[t.after.minN(num(l.extra.minutes)), t.train.burns(num(Math.round(sessionKcal(l.extra, plan.weightKg))))]} /></p></div>
          </div>
        {/each}
        {#if !on(day).length}
          <div data-testid="train-rest">
            {#if !dayExtras.length}<p class="text-ink-2 mt-1">{t.train.restDay}</p>{/if}
            {#if date <= view.today}
              <Button class="mt-3" onclick={() => (cards.activity = date)} data-testid="train-activity">{t.train.activity}</Button>
            {:else}
              <Button class="mt-3" onclick={() => add(day)} data-testid="train-rest-add">{t.train.addSession}</Button>
            {/if}
          </div>
        {/if}
      </div>

      {#if analysis}
        <div>
          {#if analysis.hasExercises}
            <div data-testid="train-muscles">
              <div class="flex items-baseline justify-between gap-3">
                <h2 class="text-subhead">{t.train.trains}</h2>
                <p class="text-callout text-ink-2 num">{done.length ? t.train.doneSets(num(doneSets)) : t.train.planned}</p>
              </div>
              <MuscleMap level={levels} sex={profile.sex} reached={done.length > 0} label={t.train.mapLabel(litNames)} class="mt-3 h-40 short:h-32" />
              <div class="text-caption text-ink-2 mt-2 flex flex-wrap justify-center gap-x-4" aria-hidden="true">
                {#each [t.train.legendLow(num(V.setsBuilding)), t.train.legendMid(num(V.setsBuilding), num(V.setsRange - 1)), t.train.legendHigh(num(V.setsRange))] as label, i (label)}
                  <span class="inline-flex items-center gap-1.5 whitespace-nowrap"><i class="size-2 rounded-full {['bg-ink/30', 'bg-ink/60', done.length ? 'bg-done' : 'bg-ink'][i]}"></i>{label}</span>
                {/each}
              </div>
            </div>
          {:else}
            <div data-testid="train-balance-empty">
              <h2 class="text-subhead">{t.train.trains}</h2>
              <p class="text-callout text-ink-2 mt-1">{t.train.noExercises}</p>
              <Button class="mt-3" onclick={() => edit(on(day)[0] ?? sessions[0])} data-testid="train-list">{t.train.listExercises}</Button>
            </div>
          {/if}

          <Disclosure class="mt-3" title={analysis.hasExercises ? t.train.setsPerMuscle : t.train.analysis} testid="train-balance">
            {#if analysis.hasExercises}
              <p class="text-callout text-ink-2">{t.train.balanceLine(num(V.setsRange), num(V.setsHigh))}</p>
              <div class="mt-3 flex flex-col gap-2">
                {#each MUSCLES as m (m)}
                  {@const sets = analysis.muscles[m].sets}
                  <div class="text-callout grid grid-cols-[6.5em_1fr_2.5em] items-center gap-3" data-testid="muscle-{m}">
                    <span>{t.train.muscles[m]}</span>
                    <Bar value={sets} target={V.setsHigh} zone={[V.setsRange, V.setsHigh]} label="{t.train.muscles[m]} {t.train.sets(num(sets, 1))}" />
                    <span class="num text-right font-medium">{num(sets, 1)}</span>
                  </div>
                {/each}
              </div>
            {/if}
            <div class="mt-5" data-testid="train-recs">
              <h3 class="font-medium">{t.train.suggestions}</h3>
              <div class="mt-2">
                {#each analysis.recommendations.slice(0, 3) as f (`${f.kind}${f.muscle ?? ''}`)}
                  {@render point(`${f.kind}${f.muscle ?? ''}`, sentence(f), f.source, 'rec')}
                {:else}
                  <p class="text-callout text-ink-2">{t.train.allGood}</p>
                {/each}
              </div>
            </div>
            <div class="mt-5" data-testid="train-cardio">
              <h3 class="font-medium">{t.train.cardio}</h3>
              <p class="text-callout text-ink-2 mt-1 mb-2">{t.train.cardioLine(num(analysis.aerobicMinutes), num(V.aerobicMinutes.min), num(V.aerobicMinutes.max))}</p>
              <Bar value={analysis.aerobicMinutes} target={V.aerobicMinutes.max} zone={[V.aerobicMinutes.min, V.aerobicMinutes.max]} label="{t.train.cardio} {t.train.cardioLine(num(analysis.aerobicMinutes), num(V.aerobicMinutes.min), num(V.aerobicMinutes.max))}" />
              {#each analysis.notes as n (n.kind)}<p class="text-callout text-ink-2 mt-3">{sentence(n)}</p>{/each}
            </div>
            {#if analysis.hybrid.length}
              <div class="mt-5" data-testid="train-hybrid">
                <h3 class="font-medium">{t.train.hybrid}</h3>
                <div class="mt-2">{#each analysis.hybrid as p (p.kind)}{@render point(`hybrid-${p.kind}`, hybridSentence(p), p.source, 'hybrid-point')}{/each}</div>
              </div>
            {/if}
          </Disclosure>
        </div>
      {/if}

      <Suggestion {sessions} goal={plan.goal} experience={profile.experience} weightKg={plan.weightKg} />

      <!-- every way to change the week, one tap from it -->
      <Floating bind:open={changing} title={t.train.yours} testid="train-summary">
        <Row title={t.train.changeDays} onclick={() => next(() => (daysOpen = true))} chevron testid="train-days">
          {#snippet caption()}
            {#snippet count()}<span data-testid="train-sessions">{t.train.sessionsN(num(sessions.length))}</span>{/snippet}
            {#snippet minutes()}<span data-testid="train-minutes">{t.train.minWeek(num(sessions.reduce((a, s) => a + s.minutes, 0)))}</span>{/snippet}
            <Facts facts={[count, minutes]} />
          {/snippet}
        </Row>
        <Row title={t.train.change} caption={program.name || t.train.ownProgram} onclick={() => next(() => (templates = true))} chevron testid="train-change" />
        <Row title={t.aiProgram.title} caption={t.aiProgram.line} onclick={() => next(() => (aiOpen = true))} chevron testid="program-ai-open" />
        {#if sessions.length < MAX_SESSIONS}<Row title={t.train.addSession} caption={t.train.weekdays[day]} onclick={() => next(() => add(day))} chevron testid="train-add" />{/if}
        <p class="text-caption text-ink-3 mt-3">{t.train.adds(num(perDay(sessions, plan.weightKg)))}</p>
      </Floating>
      {#if pending}<p class="text-caption text-ink-3 text-center" data-testid="train-pending">{t.train.fromTomorrow}</p>{/if}
    {/if}

    <SessionCard bind:open={editOpen} {editing} {program} weightKg={plan.weightKg} />
    <TemplatesCard bind:open={templates} goal={plan.goal} experience={profile.experience} weightKg={plan.weightKg} />
    <DaysCard bind:open={daysOpen} {program} weightKg={plan.weightKg} />
    <ProgramAiCard bind:open={aiOpen} {program} goal={plan.goal} experience={profile.experience} today={view.today} weightKg={plan.weightKg} />
  {/if}
</section>
