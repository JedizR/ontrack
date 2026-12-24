<!-- Train is the week: how much of it is done, as one number over the line of its hills; the seven days, opened, moved and
     changed in place (Board); and what the week trains. Weeks run Sunday to Saturday; weekdays are stored Monday first. -->
<script lang="ts">
  import { tick } from 'svelte';
  import ArrowLeftRight from '@lucide/svelte/icons/arrow-left-right';
  import ListChecks from '@lucide/svelte/icons/list-checks';
  import Plus from '@lucide/svelte/icons/plus';
  import Sparkles from '@lucide/svelte/icons/sparkles';
  import { view } from '$ui/view.svelte';
  import Button from '$ui/Button.svelte';
  import Bar from '$ui/Bar.svelte';
  import Count from '$ui/Count.svelte';
  import Disclosure from '$ui/Disclosure.svelte';
  import Facts from '$ui/Facts.svelte';
  import Floating from '$ui/Floating.svelte';
  import MuscleMap from '$ui/MuscleMap.svelte';
  import Ridge from '$ui/Ridge.svelte';
  import Row from '$ui/Row.svelte';
  import { sessionTitle } from '$core/session-title';
  import { db } from '$data/store.svelte';
  import { planFor } from '$core/day';
  import { weekdayOf } from '$core/dates';
  import { firstDay, trainWeeks, weekLevels } from '$core/workout';
  import { num } from '$core/format';
  import { analyseProgram, sessionKcal, MUSCLES, V, type Finding, type HybridPoint, type SourceId } from '$core/engine';
  import { LIBRARY } from '$core/tables/exercises';
  import { SOURCES } from '$core/tables/sources';
  import type { Program, Session } from '$core/records';
  import * as t from '$words';
  import Board from './Board.svelte';
  import DaysCard from './DaysCard.svelte';
  import ProgramAiCard from './ProgramAiCard.svelte';
  import SessionCard from './SessionCard.svelte';
  import Suggestion from './Suggestion.svelte';
  import TemplatesCard from './TemplatesCard.svelte';
  import { perDay } from './program';

  const profile = $derived(db.get('profile', 'profile'));
  const plans = $derived(db.live('plan'));
  const plan = $derived(planFor(plans, view.today));
  const program: Program = $derived(db.get('program', 'program') ?? { name: '', sessions: [] });
  const sessions = $derived(program.sessions);
  const todayIs = $derived(weekdayOf(view.today));

  // ----- the week so far -----
  const week = $derived(trainWeeks({ plans, sessions, logs: db.live('slog').map((r) => r.data), today: view.today }, 1)[0]);
  const did = $derived(week.days.flatMap((d) => d.items).filter((i) => i.status === 'done').map((i) => i.session));
  const sum = (list: { minutes: number }[]) => list.reduce((a, s) => a + s.minutes, 0);
  const burned = $derived(plan ? Math.round(did.reduce((a, s) => a + sessionKcal(s, plan.weightKg), 0)) : 0);
  // the day under the finger
  let at = $state<{ week: number; day: number } | null>(null);
  const read = $derived.by(() => {
    if (!at) return null;
    const d = week.days[at.day], done = d.items.filter((i) => i.status === 'done'), gone = d.date < view.today, list = (done.length || gone ? done : d.items.filter((i) => !i.status)).map((i) => i.session);
    return [t.train.weekdays[weekdayOf(d.date)], list.map((s) => sessionTitle(s)).join(', ') || (gone && d.items.length ? t.history.nothing : t.train.rest), !!list.length && t.after.minN(num(sum(list)))];
  });

  // ----- what it trains: the sessions done this week, before any of them the plan -----
  const analyse = (list: Session[]) => (plan && profile ? analyseProgram(list, { goal: plan.goal, experience: profile.experience, library: LIBRARY }) : null);
  const analysis = $derived(analyse(sessions));
  // what was done keeps its exercises in the program
  const done = $derived(sessions.filter((s) => did.some((x) => x.key === s.key)));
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
  let first = $state<string | null>(null); // the program the list opens on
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

{#snippet icon(Icon: typeof Plus)}<span class="grid size-full place-items-center"><Icon size={22} strokeWidth={1.9} aria-hidden="true" /></span>{/snippet}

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
    <div data-testid="train-week">
      <p class="text-display num flex min-w-0 items-baseline gap-2" data-testid="train-week-done">
        {#if did.length || sessions.length}{#key !did.length}<Count value={did.length || sessions.length} from={did.length ? 0 : undefined} />{/key}{' '}<span class="text-body text-ink-2 font-normal tracking-normal">{did.length ? t.after.sessionsDone(did.length) : t.after.sessionsAWeek(sessions.length)}</span>
        {:else}<span class="text-heading">{t.train.emptyTitle}</span>{/if}
      </p>
      <p class="text-callout text-ink-2 num min-h-5 {read ? 'truncate' : ''}" aria-live="polite" data-testid="train-week-line">
        {#snippet kcal()}<span data-testid="train-week-kcal"><Count value={burned} from={0} format={(v) => t.train.burned(num(Math.round(v)))} /></span>{/snippet}
        {#if read}<Facts facts={read} />
        {:else if did.length}<Facts facts={[t.after.minN(num(sum(did))), kcal]} />
        {:else if sessions.length}{t.train.minWeek(num(sum(sessions)))}
        {:else}{t.train.emptyLine}{/if}
      </p>
      <div class="mt-1"><Ridge weeks={[week]} today={(todayIs + 1) % 7} high={64} label={t.train.weeks.label('1')} pages bind:at /></div>
    </div>

    <div>
      {#if sessions.length}
        <div class="mb-1 flex items-center justify-between gap-3">
          <h2 class="text-subhead min-w-0 truncate" data-testid="train-program">{program.name || t.train.ownProgram}</h2>
          <Button size="sm" aria-haspopup="dialog" onclick={() => (changing = true)} data-testid="train-edit">{t.train.edit}</Button>
        </div>
      {/if}
      <Board {program} {week} first={firstDay({ plans, sessions, logs: [], today: view.today })} weightKg={plan.weightKg} onedit={edit} onadd={add} />
      {#if sessions.length}<p class="bg-canvas text-caption text-ink-3 relative pt-2 pl-15" data-glide="hint">{t.train.hold}</p>{/if}
    </div>

    <div class="bg-canvas relative flex flex-col gap-7" data-glide="after">
      {#if !sessions.length}
        <div data-testid="train-empty">
          <h2 class="text-subhead">{t.train.start}</h2>
          <Row title={t.train.two} caption={t.train.twoLine} chevron onclick={() => { first = 'minimal-2'; templates = true; }} testid="train-two">{#snippet leading()}{@render icon(ArrowLeftRight)}{/snippet}</Row>
          <Row title={t.train.pick} caption={t.train.pickLine} chevron onclick={() => { first = null; templates = true; }} testid="train-pick">{#snippet leading()}{@render icon(ListChecks)}{/snippet}</Row>
          <Row title={t.aiProgram.title} caption={t.aiProgram.line} chevron onclick={() => (aiOpen = true)} testid="train-ai">{#snippet leading()}{@render icon(Sparkles)}{/snippet}</Row>
        </div>
      {:else}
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
                <Button class="mt-3" onclick={() => edit(sessions[0])} data-testid="train-list">{t.train.listExercises}</Button>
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

      {/if}
    </div>

    <!-- every way to change the program, one tap from its name -->
    <Floating bind:open={changing} title={program.name || t.train.ownProgram} testid="train-summary">
      <p class="text-callout text-ink-2 num mb-2">
        {#snippet count()}<span data-testid="train-sessions">{t.train.sessionsN(num(sessions.length))}</span>{/snippet}
        {#snippet minutes()}<span data-testid="train-minutes">{t.train.minWeek(num(sum(sessions)))}</span>{/snippet}
        <Facts facts={[count, minutes, t.train.kcalDay(num(perDay(sessions, plan.weightKg)))]} />
      </p>
      <Row title={t.train.changeDays} caption={t.train.changeDaysLine} onclick={() => next(() => (daysOpen = true))} chevron testid="train-days">{#snippet leading()}{@render icon(ArrowLeftRight)}{/snippet}</Row>
      <Row title={t.train.change} caption={t.train.changeLine} onclick={() => next(() => { first = null; templates = true; })} chevron testid="train-change">{#snippet leading()}{@render icon(ListChecks)}{/snippet}</Row>
      <Row title={t.aiProgram.title} caption={t.aiProgram.line} onclick={() => next(() => (aiOpen = true))} chevron testid="program-ai-open">{#snippet leading()}{@render icon(Sparkles)}{/snippet}</Row>
      {#if sessions.length < MAX_SESSIONS}<Row title={t.train.addSession} caption={t.train.addSessionLine} onclick={() => next(() => add(todayIs))} chevron testid="train-add">{#snippet leading()}{@render icon(Plus)}{/snippet}</Row>{/if}
    </Floating>
    <SessionCard bind:open={editOpen} {editing} {program} weightKg={plan.weightKg} />
    <TemplatesCard bind:open={templates} {first} {program} goal={plan.goal} experience={profile.experience} weightKg={plan.weightKg} />
    <DaysCard bind:open={daysOpen} {program} weightKg={plan.weightKg} />
    <ProgramAiCard bind:open={aiOpen} {program} goal={plan.goal} experience={profile.experience} today={view.today} weightKg={plan.weightKg} />
  {/if}
</section>
