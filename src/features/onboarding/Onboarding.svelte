<!-- From a stranger to someone with a plan: one question a page, every answer dropping onto the card that becomes the plan. A tap
     selects, Continue moves on. The answers live in the prefs draft, so a reload or the Google redirect lands on the same page;
     while it is at 'welcome', App shows the landing page. -->
<script lang="ts">
  import { tick as painted } from 'svelte';
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import TrendingUp from '@lucide/svelte/icons/trending-up';
  import TrendingDown from '@lucide/svelte/icons/trending-down';
  import Equal from '@lucide/svelte/icons/equal';
  import Weight from '@lucide/svelte/icons/weight';
  import ArrowDownUp from '@lucide/svelte/icons/arrow-down-up';
  import Armchair from '@lucide/svelte/icons/armchair';
  import Footprints from '@lucide/svelte/icons/footprints';
  import PersonStanding from '@lucide/svelte/icons/person-standing';
  import HardHat from '@lucide/svelte/icons/hard-hat';
  import Dumbbell from '@lucide/svelte/icons/dumbbell';
  import HeartPulse from '@lucide/svelte/icons/heart-pulse';
  import Blend from '@lucide/svelte/icons/blend';
  import Button from '$ui/Button.svelte';
  import Wheel from '$ui/Wheel.svelte';
  import { cards } from '$ui/cards.svelte';
  import { stack } from '$ui/stage.svelte';
  import { haptic, reducedMotion } from '$ui/haptics';
  import { prefs } from '$data/prefs.svelte';
  import { db } from '$data/store.svelte';
  import { C, V, type Experience, type Goal, type Neat, type Sex } from '$core/engine';
  import type { TrainKind } from '$core/tables/templates';
  import { today, yearOf } from '$core/dates';
  import { heightText, weightText } from '$core/units';
  import { num } from '$core/format';
  import { AIMS, LIMITS, START, ageOf, flagged, fresh, goalWeightOf, progress, route, soFar, step, upgrade, type Aim, type Draft, type Screen, type Screening } from '$core/draft';
  import * as t from '$words';
  import Body from './Body.svelte';
  import Choices, { type Icon, type Option } from './Choices.svelte';
  import GoalWeight from './GoalWeight.svelte';
  import Plan from './Plan.svelte';
  import SoFar from './SoFar.svelte';
  import { settle } from './settle';

  const year = yearOf(today());
  const d = $derived(upgrade(prefs.draft) ?? fresh());
  const set = (patch: Partial<Draft>) => { prefs.draft = { ...d, ...patch }; };

  // ----- moving between pages -----
  let dir = $state(1), note = $state('');
  let building = $state(false), built = false;   // the wait plays once a visit
  let main = $state<HTMLElement>(), wheels = $state<{ answer(): Partial<Draft> | null } | null>(null);
  function go(by: 1 | -1, patch: Partial<Draft> = {}) {
    const at = step({ ...d, ...patch }, year, by);
    if (at === 'plan' && !built) building = built = true;
    dir = by;
    note = '';
    // leaving the plan takes back its save: a changed answer must not settle before it is saved again
    prefs.draft = { ...d, ...patch, at, saved: undefined };
    main?.scrollTo(0, 0);
  }
  function leave() {
    prefs.draft = null;
    ticks = { ...NONE };
  }
  function onward() {
    const patch = !ready ? null : wheels ? wheels.answer() : d.at === 'born' ? { birthYear: born } : d.at === 'screening' ? { screening: { ...ticks } } : {};
    if (patch) return go(1, patch);
    // nothing chosen yet: the answers shake a little, and that says it
    haptic();
    if (!reducedMotion()) main?.querySelector('[data-answers]')?.animate({ translate: ['0', '-7px', '7px', '-5px', '3px', '0'] }, { duration: 380, easing: 'ease-out' });
  }
  function save() {
    haptic();
    set({ saved: true });
    // signed in, it is written now or once this session's first pull lands (App settles it then)
    if (db.ready) settle(); else cards.signin = true;
  }

  // ----- the questions -----
  type Ask = { q: string; line?: string; options: Option[]; many?: boolean; grid?: boolean };
  const pick = <T extends string | number>(rows: [value: T, title: string, line?: string, icon?: Icon][], value: T | undefined, on: (v: T) => void, id = 'choice'): Option[] =>
    rows.map(([v, title, line, icon]) => ({ id: `${id}-${v}`, title, line, icon, on: v === value, pick: () => on(v) }));

  let more = $state(!!prefs.draft?.aim);   // the two goals behind "Other goals"
  const GOALS: [Goal | Aim, string, string, Icon][] = [
    ['lose', t.goal.lose, t.goal.loseLine, TrendingDown], ['gain', t.goal.gain, t.goal.gainLine, TrendingUp], ['maintain', t.goal.maintain, t.goal.maintainLine, Equal],
    ['weight', t.goal.weight, t.goal.weightLine, Weight], ['recomp', t.goal.recomp, t.goal.recompLine, ArrowDownUp],
  ];
  const goal = $derived(d.aim ?? d.goal);
  // another goal offers other paces, so the pace goes back to the goal's own; so does another experience
  const pickGoal = (v: Goal | Aim) => { if (v !== goal) set({ ...(v in AIMS ? { goal: AIMS[v as Aim].goal, aim: v as Aim } : { goal: v as Goal, aim: undefined }), rate: undefined }); };
  const steps = C.neatSteps.value;

  // a tick stays here until Continue; ticking anything takes back "None of these"
  const NONE: Screening = { pregnant: false, medical: false, eatingDisorder: false };
  const ITEMS = ['pregnant', 'medical', 'eatingDisorder'] as const;
  let ticks = $state<Screening>({ ...NONE, ...prefs.draft?.screening });
  const none = $derived(!!d.screening && !flagged(d) && !ITEMS.some((k) => ticks[k]));

  const asks = $derived<Partial<Record<Screen, Ask>>>({
    goal: { q: t.goal.q, options: pick(more ? GOALS : GOALS.slice(0, 3), goal, pickGoal) },
    screening: {
      q: t.screening.q, line: t.screening.lead, many: true,
      options: [
        ...ITEMS.map((k) => ({ id: `screen-${k}`, title: t.screening[k], on: ticks[k], pick: () => { ticks[k] = !ticks[k]; set({ screening: undefined }); } })),
        { id: 'screen-none', title: t.screening.none, on: none, pick: () => { ticks = { ...NONE }; set({ screening: none ? undefined : { ...NONE } }); } },
      ],
    },
    sex: { q: t.sex.q, line: t.sex.caption, options: pick<Sex>([['female', t.sex.female], ['male', t.sex.male], ['unspecified', t.sex.unspecified, t.sex.unspecifiedLine]], d.sex, (sex) => set({ sex })) },
    move: {
      q: t.move.q, line: t.move.caption,
      options: pick<Neat>([
        ['seated', t.move.seated, t.move.under(num(steps.seated)), Armchair], ['light', t.move.light, t.move.between(num(steps.seated), num(steps.light)), Footprints],
        ['moving', t.move.moving, t.move.between(num(steps.light), num(steps.moving)), PersonStanding], ['physical', t.move.physical, t.move.over(num(steps.moving)), HardHat],
      ], d.neat, (neat) => set({ neat })),
    },
    days: { q: t.days.q, line: t.days.caption, grid: true, options: pick([1, 2, 3, 4, 5, 6, 7, 0].map((n): [number, string] => [n, n ? num(n) : t.days.none]), d.days, (days) => set({ days }), 'days') },
    kind: { q: t.kind.q, line: t.kind.caption, options: pick<TrainKind>([['lifting', t.kind.lifting, t.kind.liftingLine, Dumbbell], ['cardio', t.kind.cardio, t.kind.cardioLine, HeartPulse], ['both', t.kind.both, t.kind.bothLine, Blend]], d.kind, (kind) => set({ kind })) },
    experience: { q: t.experience.q, options: pick<Experience>([['beginner', t.experience.beginner], ['intermediate', t.experience.intermediate], ['advanced', t.experience.advanced]], d.experience, (experience) => { if (experience !== d.experience) set({ experience, rate: undefined }); }) },
  });
  const ask = $derived(asks[d.at]);
  const ready = $derived(!ask || ask.options.some((o) => o.on));
  let born = $state(prefs.draft?.birthYear ?? year - START.ageYears);

  // ----- what is not a question -----
  const ed = $derived(!!d.screening?.eatingDisorder);
  const [title, line] = $derived.by((): [string, string?] => {
    if (ask) return [ask.q, ask.line];
    if (d.at === 'born') return [t.born.q];
    if (d.at === 'body') return [t.body.q, t.body.caption];
    if (d.at === 'goalWeight') return [d.goal === 'lose' ? t.goalStep.qLose : t.goalStep.qGain, t.goalStep.caption];
    return [d.at === 'young' ? t.young.title : ed ? t.advice.edTitle : t.advice.title];
  });
  type Act = { label: string; id: string; onclick: () => void };
  const acts = $derived.by((): Act[] => {
    const out = { label: t.onboarding.leave, id: `${d.at}-leave`, onclick: leave };
    if (d.at === 'plan') return [{ label: t.plan.save, id: 'plan-save', onclick: save }];
    if (d.at === 'young') return [out];
    if (d.at !== 'advice') return [{ label: t.onboarding.continue, id: 'continue', onclick: onward }];
    const stay = { label: t.advice.maintain, id: 'advice-continue', onclick: () => go(1) };
    return ed ? [out, stay] : [stay, out];   // with an eating disorder leaving is the advised way, so it leads
  });

  // ----- the way so far: the dot moves as an answer lands, and the answer joins the plan -----
  const prog = $derived(progress(d, year));
  const at = $derived(prog ? (prog.n - (ask && ready ? 0 : 1)) / prog.total : 0);
  const titleOf = (s: Screen) => asks[s]?.options.find((o) => o.on)?.title;
  const said = $derived.by(() => {
    const r = route(d, year), to = goalWeightOf(d);
    const words: [Screen, ...(string | false | undefined)[]][] = [
      ['goal', flagged(d) ? t.goal.maintain : GOALS.find(([v]) => v === goal)?.[1]], ['sex', d.sex !== 'unspecified' && titleOf('sex')], ['born', !!d.birthYear && t.onboarding.age(num(ageOf(d, year)))],
      ['body', !!d.heightCm && heightText(d.heightCm, d.units), !!d.weightKg && weightText(d.weightKg, d.units)], ['goalWeight', !!to && t.onboarding.goalWeight(weightText(to, d.units))],
      ['move', titleOf('move')], ['days', d.days !== undefined && (d.days ? t.onboarding.days(num(d.days)) : t.onboarding.noDays)], ['kind', titleOf('kind')], ['experience', titleOf('experience')],
    ];
    return words.flatMap(([s, ...w]) => (r.includes(s) ? w.filter((x): x is string => !!x) : []));
  });
</script>

<!-- svh: the height with Safari's bars showing, so Continue is on screen at first paint and never moves -->
<div class="bg-canvas relative mx-auto flex h-svh w-full max-w-[480px] flex-col overflow-x-clip pt-[env(safe-area-inset-top)] transition-[scale] duration-[var(--d-move)] ease-[var(--spring)]" style:scale={stack.open ? 0.965 : 1} style:--dir={dir} inert={stack.open} aria-label={t.onboarding.label} role="main" data-testid="onboarding">
  {#if prog}
    <div class="flex h-11 flex-none items-center px-6.5" data-testid="way">
      <div class="bg-track relative h-1 flex-1 rounded-full" role="progressbar" aria-valuemin={1} aria-valuemax={prog.total} aria-valuenow={prog.n} aria-label={t.onboarding.progress(num(prog.n), num(prog.total))}>
        <div class="bg-ink h-full origin-left rounded-full transition-[scale] duration-[var(--d-move)] ease-[var(--spring)]" style="scale: {at} 1"></div>
        <div class="absolute inset-0 transition-[translate] duration-[var(--d-move)] ease-[var(--spring)]" style="translate: {at * 100}%"><span class="bg-ink ring-canvas absolute top-1/2 left-0 size-3 -translate-1/2 rounded-full ring-4"></span></div>
      </div>
    </div>
  {/if}

  <!-- a field under the keyboard: this list scrolls to it, never the page -->
  <div bind:this={main} class="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-5" onfocusin={(e) => { const el = e.target as HTMLElement; if (el.matches('input')) setTimeout(() => main?.scrollBy({ top: el.getBoundingClientRect().top - main.getBoundingClientRect().top - main.clientHeight / 3, behavior: 'smooth' }), 350); }}>
    {#key d.at}
      {#if d.at === 'plan'}
        <Plan {d} {year} {set} {building} onbuilt={() => (building = false)} />
      {:else}
        <section class="flex min-h-full flex-col pt-3 short:pt-1 {prog ? 'pb-18 short:pb-16' : 'pt-8! pb-4'}" aria-label={title} data-testid={d.at === 'goalWeight' ? 'step-goal-weight' : `step-${d.at}`}>
          <h1 class="text-title slide text-balance" tabindex="-1" {@attach (el) => el.focus({ preventScroll: true })}>{title}</h1>
          <p class="slide mt-1.5 empty:hidden {note ? 'text-alert' : 'text-ink-2'}" style="--i: 1" role={note ? 'alert' : undefined}>{note || line}{#if d.at === 'goalWeight'}{' '}<button type="button" class="text-ink relative font-medium underline underline-offset-4 after:absolute after:-inset-3" onclick={() => go(1, { goalWeightKg: undefined })} data-testid="goal-skip">{t.goalStep.skip}</button>{/if}</p>

          {#if d.at === 'advice' || d.at === 'young'}
            {#each d.at === 'young' ? [t.young.body(num(V.minAge))] : ed ? t.advice.edBody : t.advice.body as p, i (i)}<p class="text-subhead slide mt-4 font-normal" style="--i: {i + 1}">{p}</p>{/each}
          {:else}
            <div class="mt-auto pt-5 short:pt-3" data-answers>
              {#if ask}
                <Choices options={ask.options} label={ask.q} many={ask.many} grid={ask.grid} />
                {#if d.at === 'goal' && !more}
                  <button type="button" class="slide press text-callout text-ink-2 mt-1 flex min-h-11 w-full items-center justify-center font-medium" style="--i: 5" onclick={() => { more = true; void painted().then(() => main?.querySelector<HTMLElement>('[data-testid="choice-weight"]')?.focus()); }} data-testid="goal-more">{t.goal.more}</button>
                {:else if d.at === 'screening'}<p class="text-caption text-ink-3 mt-3">{t.screening.disclaimer}</p>{/if}
              {:else}
                <div class="slide short:[--wheel-row:36px]" style="--i: 2">
                  {#if d.at === 'born'}<Wheel bind:value={born} min={year - LIMITS.oldestAge} max={year} label={t.born.field} testid="wheel-year" onchange={() => (note = '')} onclamp={() => (note = t.born.invalid(String(year - LIMITS.oldestAge), String(year)))} />
                  {:else if d.at === 'body'}<Body bind:this={wheels} {d} {set} bind:note />
                  {:else}<GoalWeight bind:this={wheels} {d} />{/if}
                </div>
              {/if}
            </div>
          {/if}
        </section>
      {/if}
    {/key}
  </div>

  <div class="relative z-10 flex-none px-5 pt-3" style="padding-bottom: calc(max(16px, var(--kb-safe, env(safe-area-inset-bottom))) + var(--kb, 0px))">
    {#if prog && said.length}<SoFar {said} kcal={soFar(d, year)?.value} lift={building} />{/if}
    <div class="relative flex items-start gap-2 transition-opacity duration-[var(--d-settle)] {building ? 'opacity-0' : ''}" inert={building}>
      <button type="button" class="press bg-surface-2 active:bg-surface-3 grid size-14 flex-none place-items-center rounded-full" aria-label={t.onboarding.back} onclick={() => go(-1)} data-testid="back"><ChevronLeft size={24} strokeWidth={2} /></button>
      <div class="min-w-0 flex-1">
        {#each acts as a, i (i)}<Button variant={i ? 'plain' : 'primary'} size="lg" full onclick={a.onclick} aria-disabled={!ready} data-testid={a.id}>{a.label}</Button>{/each}
      </div>
    </div>
  </div>
</div>

<style>
  /* a page comes from the side it is on, one line after another */
  div :global(.slide) { animation: slide var(--d-move) var(--spring) backwards; animation-delay: calc(var(--i, 0) * 30ms); }
  @keyframes slide { from { opacity: 0; translate: calc(var(--dir) * 44px) 0; } }
</style>
