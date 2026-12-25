<!-- From a stranger to someone with a plan: one question a page over one line, which answers back. A tap selects, the round
     button moves on. The answers live in the prefs draft, so a reload or the Google redirect lands on the same page. At
     'welcome' the browser shows the landing page instead; the app opens here, on Welcome.svelte. -->
<script lang="ts">
  import { tick as painted, untrack } from 'svelte';
  import { cubicOut } from 'svelte/easing';
  import { fade } from 'svelte/transition';
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import Button from '$ui/Button.svelte';
  import Count from '$ui/Count.svelte';
  import EdgeBlur from '$ui/EdgeBlur.svelte';
  import { carry } from '$ui/Meter.svelte';
  import Ruler, { taken } from '$ui/Ruler.svelte';
  import Segmented from '$ui/Segmented.svelte';
  import Words, { type Option } from '$ui/Words.svelte';
  import { cards } from '$ui/cards.svelte';
  import { dot } from '$ui/dot';
  import { stack, tap } from '$ui/stage.svelte';
  import { swipe, type SwipeOpts } from '$ui/swipe';
  import { dur, haptic, reducedMotion } from '$ui/haptics';
  import { prefs } from '$data/prefs.svelte';
  import { db } from '$data/store.svelte';
  import { C, V, type Experience, type Goal, type Neat, type Sex } from '$core/engine';
  import type { TrainKind } from '$core/tables/templates';
  import { today, yearOf } from '$core/dates';
  import { weightText, type Units } from '$core/units';
  import { num } from '$core/format';
  import { AIMS, flagged, fresh, goalWeightOf, progress, sessionsFor, soFar, step, upgrade, type Aim, type Draft, type Screen, type Screening } from '$core/draft';
  import * as t from '$words';
  import Line from './Line.svelte';
  import Plan from './Plan.svelte';
  import Say from './Say.svelte';
  import Welcome from './Welcome.svelte';
  import { first, healthy, KEPT, ruler, type Asked } from './numbers';
  import { settle } from './settle';
  import * as shapes from './shapes';

  const year = yearOf(today());
  const d = $derived(upgrade(prefs.draft) ?? fresh());
  const set = (patch: Partial<Draft>) => { prefs.draft = { ...d, ...patch }; };

  // ----- moving between pages -----
  let note = $state(''), building = $state(false), built = false;   // the wait plays once a visit
  let landed = $state(false);                                       // the plan's own ring has taken over from the line
  let main = $state<HTMLElement>();
  let room = $state(0), tall = $state(0), foot = $state(0);          // the page, what is on it, and the buttons that stand over its end
  let way = $state<1 | -1>(1);                                      // on, or back: what comes and goes moves that way
  let start = $state.raw(tap.x ? { ...tap } : undefined);          // where the dot comes from
  let scene = $state(0);                                            // how far the welcome is (Welcome.svelte)
  function go(by: 1 | -1, patch: Partial<Draft> = {}) {
    const at = step({ ...d, ...patch }, year, by);
    way = by;
    if (at === 'plan' && !built) building = built = true;
    landed = false;
    note = '';
    live = undefined;
    if (at === 'welcome') scene = 5;
    // leaving the plan takes back its save: a changed answer must not settle before it is saved again
    prefs.draft = { ...d, ...patch, at, saved: undefined };
    main?.scrollTo(0, 0);
  }
  function quit() {
    prefs.draft = null;
    ticks = { ...NONE };
    scene = 0;
  }
  /** the welcome goes on, or back, a sentence at a time; the first time on, the dot leaves the button and opens round the plate */
  function meet(by: 1 | -1) {
    if (by < 0 && !scene) return;
    if (by > 0 && scene > 3) return go(1);
    haptic('soft');
    if (by > 0 && !scene) { const r = button?.getBoundingClientRect(); if (r) start = { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }
    way = by;
    scene = by > 0 ? (scene ? 4 : 1) : scene > 3 ? 3 : 0;
  }
  let button = $state<HTMLElement>();
  function onward() {
    if (d.at === 'welcome') return meet(1);
    if (asked && !taken()) return;
    if (ready) return go(1, asked ? { [KEPT[asked]]: kept } : d.at === 'screening' ? { screening: { ...ticks } } : {});
    // nothing chosen yet: the answers shake a little, and that says it
    haptic();
    if (!reducedMotion()) main?.querySelector('[data-answers]')?.animate({ translate: ['0', '-7px', '7px', '-5px', '3px', '0'] }, { duration: 380, easing: 'ease-out' });
  }

  // ----- a finger on the page: what is on it goes along, one to one, and leaves from where it was let go. The line hardly
  // moves: it stays and becomes the next. In the welcome only the picture leans, as the words change over it.
  // A page whose button says what it does is answered by that button alone -----
  let pull = $state(0), lean = $state(0), page = $state<HTMLElement>(), turn = $state(0), off = false;   // off: it has set off already. turn: come back to at once, it is a new page and not the one still leaving
  const swipes: SwipeOpts = {
    onDrag: (dx) => {
      const by = dx < 0 ? 1 : -1, welcome = d.at === 'welcome';
      const goes = by > 0 ? !acts && ready : welcome ? scene > 0 : !building;
      if (welcome && !(by > 0 && scene > 3)) [pull, lean] = [0, dx * (goes ? 0.35 : 0.12)];
      else { pull = goes ? dx : dx * 0.18; lean = pull * (d.at === 'plan' ? 1 : 0.25); }
    },
    onSwipe: (by) => {
      const from = pull, on = () => { if (by > 0) { if (!acts) onward(); } else if (d.at === 'welcome') meet(-1); else if (!building) go(-1); };
      const turns = !!from && (by > 0 ? !acts && ready : !building);
      pull = lean = 0;
      if (!turns || reducedMotion()) return on();
      haptic('tick');
      // it leaves at once, drawn by the phone itself, and the next page is built meanwhile: that takes a few frames
      off = true;
      const seen = 1 - Math.abs(from) / 700, gone = page?.animate({ transform: [`translateX(${from}px)`, `translateX(${from - by * 110}px)`], opacity: [seen, 0] }, { duration: dur('--d-leave'), easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' });
      const was = d.at;
      requestAnimationFrame(() => requestAnimationFrame(() => { on(); if (d.at === was) gone?.cancel(); else turn++; void painted().then(() => (off = false)); }));   // a number just put right keeps its page
    },
    onCancel: () => { pull = lean = 0; },
  };
  const leave = (_: Element) => (off ? { duration: dur('--d-leave') } : { duration: dur('--d-press'), easing: cubicOut, css: (k: number, u: number) => `transform: translateX(${-way * 20 * u}px); opacity: ${k}` });

  function save() {
    haptic();
    carry(main?.querySelector('[data-testid=meter]'));
    set({ saved: true });
    // signed in, it is written now or once this session's first pull lands (App settles it then)
    if (db.ready) settle(); else cards.signin = true;
  }

  // ----- the questions answered in words -----
  type Ask = { q: string; line?: string; options: Option[]; many?: boolean };
  const pick = <T extends string | number>(rows: [value: T, title: string, line?: string][], value: T | undefined, on: (v: T) => void, id = 'choice'): Option[] =>
    rows.map(([v, title, line]) => ({ id: `${id}-${v}`, title, line, on: v === value, pick: () => on(v) }));

  let more = $state(!!prefs.draft?.aim);   // the two goals behind "Other goals"
  const GOALS: [Goal | Aim, string, string][] = [
    ['lose', t.goal.lose, t.goal.loseLine], ['gain', t.goal.gain, t.goal.gainLine], ['maintain', t.goal.maintain, t.goal.maintainLine],
    ['weight', t.goal.weight, t.goal.weightLine], ['recomp', t.goal.recomp, t.goal.recompLine],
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

  const LEVELS: Experience[] = ['beginner', 'intermediate', 'advanced'];
  const NEATS: Neat[] = ['seated', 'light', 'moving', 'physical'];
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
        ['seated', t.move.seated, t.move.under(num(steps.seated))], ['light', t.move.light, t.move.between(num(steps.seated), num(steps.light))],
        ['moving', t.move.moving, t.move.between(num(steps.light), num(steps.moving))], ['physical', t.move.physical, t.move.over(num(steps.moving))],
      ], d.neat, (neat) => set({ neat })),
    },
    days: { q: t.days.q, line: t.days.caption, options: pick([1, 2, 3, 4, 5, 6, 7, 0].map((n): [number, string] => [n, n ? num(n) : t.days.none]), d.days, (days) => set({ days }), 'days') },
    kind: { q: t.kind.q, line: t.kind.caption, options: pick<TrainKind>([['lifting', t.kind.lifting, t.kind.liftingLine], ['cardio', t.kind.cardio, t.kind.cardioLine], ['both', t.kind.both, t.kind.bothLine]], d.kind, (kind) => set({ kind })) },
    experience: { q: t.experience.q, options: pick<Experience>(LEVELS.map((l) => [l, t.experience[l]]), d.experience, (experience) => { if (experience !== d.experience) set({ experience, rate: undefined }); }) },
  });
  const ask = $derived(asks[d.at]);
  const ready = $derived(!ask || ask.options.some((o) => o.on));

  // ----- the questions answered with a number: what the ruler shows lives here until Continue -----
  let live = $state<number | undefined>();
  const asked = $derived(d.at in KEPT ? (d.at as Asked) : null);
  const kept = $derived(asked ? (live ?? (asked === 'goalWeight' ? goalWeightOf(d) : d[KEPT[asked]]) ?? first(asked, d, year)) : 0);
  const n = $derived(asked ? ruler(asked, d, year, kept) : null);
  const shown = $derived(healthy(d));

  // ----- what is not a question -----
  const ed = $derived(!!d.screening?.eatingDisorder);
  const [title, line] = $derived.by((): [string, string?] => {
    if (ask) return [ask.q, ask.line];
    if (d.at === 'born') return [t.born.q];
    if (d.at === 'height') return [t.body.qHeight];
    if (d.at === 'weight') return [t.body.qWeight, t.body.caption];
    if (d.at === 'goalWeight') return [d.goal === 'lose' ? t.goalStep.qLose : t.goalStep.qGain, t.goalStep.caption];
    return [d.at === 'young' ? t.young.title : ed ? t.advice.edTitle : t.advice.title];
  });
  type Act = { label: string; id: string; onclick: () => void };
  const acts = $derived.by((): Act[] | null => {
    const out = { label: t.onboarding.leave, id: `${d.at}-leave`, onclick: quit };
    if (d.at === 'plan') return [{ label: t.plan.save, id: 'plan-save', onclick: save }];
    if (d.at === 'young') return [out];
    if (d.at !== 'advice') return null;
    const stay = { label: t.advice.maintain, id: 'advice-continue', onclick: () => go(1) };
    return ed ? [out, stay] : [stay, out];   // with an eating disorder leaving is the advised way, so it leads
  });
  const prog = $derived(progress(d, year));
  const at = $derived(prog ? (prog.n - (ready ? 0 : 1)) / prog.total : 0);
  const burns = $derived(soFar(d, year));

  // ----- the line: what it is on this page, with this answer -----
  let stage = $state<HTMLElement | null>(null);
  const holds = (el: HTMLElement) => { stage = el; return () => { if (stage === el) stage = null; }; };
  const SLOPE = { lose: -0.9, gain: 0.9, maintain: 0, weight: 1.25, recomp: -0.45 };
  const draw = $derived.by(() => {
    const { at: page, sex, neat, days, kind, experience } = d, k = kept, part = scene, by = goal, round = building ? 0 : 1;
    const week = days ? sessionsFor('lifting', days).map((s) => (s.weekday + 1) % 7) : [];
    const goalSlope = page === 'goalWeight' ? Math.max(-1.2, Math.min(1.2, (k - (d.weightKg ?? k)) / 12)) : 0;
    return (b: shapes.Box) => {
      switch (page) {
        case 'welcome': return part > 3 ? shapes.week(b, part > 4 ? [1, 3, 5] : []) : shapes.ring(b, part > 1 ? 1 : 0);
        case 'goal': return by ? shapes.slope(b, SLOPE[by]) : shapes.flat(b);
        case 'screening': return shapes.flat(b, 0.5);
        case 'sex': return shapes.beat(b, sex ? 1 : 0, sex === 'female' ? 1 : sex === 'male' ? -1 : 0);
        case 'born': return shapes.flat(b, Math.max(0.02, Math.min(1, (year - k) / 100)));
        case 'height': return shapes.figure(b, k);
        case 'weight': return shapes.rope(b, k);
        case 'goalWeight': return shapes.slope(b, goalSlope);
        case 'move': return shapes.walk(b, neat ? NEATS.indexOf(neat) : 0, neat ? 1 : 0);
        case 'days': return shapes.week(b, week);
        case 'kind': return shapes.week(b, week, kind);
        case 'experience': return experience ? shapes.stairs(b, LEVELS.indexOf(experience) + 1) : shapes.flat(b);
        case 'plan': return shapes.ring(b, round);
        default: return shapes.flat(b, 0.5);
      }
    };
  });
  const tag = $derived.by(() => {
    if (d.at === 'born') return t.onboarding.age(num(year - kept));
    const by = d.at === 'goalWeight' && d.weightKg ? kept - d.weightKg : 0;
    return Math.abs(by) < 0.1 ? '' : (by < 0 ? t.onboarding.toLose : t.onboarding.toGain)(weightText(Math.abs(by), d.units));
  });
  // the ring is open: the plan's own takes its place, on the same spot
  const rested = () => untrack(() => {
    if (d.at === 'plan') landed = true;
    else if (d.at !== 'welcome') return;
    else if (scene === 4) setTimeout(() => { if (scene === 4) scene = 5; }, 500);   // long enough to read the day before it changes
    else if (scene && scene < 3 && ++scene === 3) haptic('firm');   // come full circle
  });
</script>

<!-- svh: the height with Safari's bars showing, so the button is on screen at first paint and never moves -->
<div class="bg-canvas relative mx-auto flex h-svh w-full max-w-[480px] flex-col overflow-x-clip pt-[env(safe-area-inset-top)]" style:--rise="0px" inert={stack.open} aria-label={t.onboarding.label} role="main" data-testid="onboarding" use:swipe={swipes}>
  <!-- a field under the keyboard: this list scrolls to it, never the page -->
  <div bind:this={main} bind:clientHeight={room} class="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain" style:padding-bottom="{foot}px" onfocusin={(e) => { const el = e.target as HTMLElement; if (el.matches('input')) setTimeout(() => main?.scrollBy({ top: el.getBoundingClientRect().top - main.getBoundingClientRect().top - main.clientHeight / 3, behavior: 'smooth' }), 350); }}>
    <div bind:offsetHeight={tall} class="relative grid min-h-full grid-cols-[100%] *:[grid-area:1/1]">
      {#key d.at + turn}
        <div bind:this={page} class="flex flex-col px-5 will-change-transform" style:transform={pull ? `translateX(${pull}px)` : ''} style:opacity={pull ? 1 - Math.abs(pull) / 700 : ''} style:transition={pull ? 'none' : 'transform var(--d-move) var(--ease-out), opacity var(--d-move) var(--ease-out)'} out:leave>
          {#if d.at === 'plan'}
            <Plan {d} {year} {set} {building} {landed} room={holds} onbuilt={() => (building = false)} />
          {:else if d.at === 'welcome'}
            <Welcome {scene} room={holds} onmove={meet} pull={lean} />
          {:else}
            <section class="flex flex-1 flex-col pt-8 pb-3 short:pt-4 short:pb-1" aria-label={title} data-testid={d.at === 'goalWeight' ? 'step-goal-weight' : `step-${d.at}`}>
              <Say text={title} />
              <p class="rise mt-2 empty:hidden {note ? 'text-alert' : 'text-ink-2'}" style="--i: 2" role={note ? 'alert' : undefined}>{note || line}{#if d.at === 'goalWeight'}{' '}<button type="button" class="text-ink relative font-medium underline underline-offset-4 after:absolute after:-inset-3" onclick={() => go(1, { goalWeightKg: undefined })} data-testid="goal-skip">{t.goalStep.skip}</button>{/if}</p>

              {#if d.at === 'advice' || d.at === 'young'}
                {#each d.at === 'young' ? [t.young.body(num(V.minAge))] : ed ? t.advice.edBody : t.advice.body as p, i (i)}<p class="text-subhead rise mt-4 font-normal" style="--i: {i + 3}">{p}</p>{/each}
              {:else}
                <div class="relative min-h-16 flex-1 {n ? 'short:min-h-24' : ''} {d.at === 'goalWeight' ? 'mt-6' : ''}" {@attach holds}>
                  <!-- the week's letters belong to the line. Not on the days question: over its numbers they would read as the days to pick -->
                  {#if d.at === 'kind'}<div class="text-caption rise absolute inset-x-2.5 top-1/2 mt-4 grid grid-cols-7 text-center" style="--i: 4" aria-hidden="true">{#each [6, 0, 1, 2, 3, 4, 5] as w (w)}<span class="text-ink-3">{t.week.letters[w]}</span>{/each}</div>{/if}
                </div>
                <div class="rise pt-3" style="--i: 3" data-answers>
                  {#if n && asked}
                    <Ruler big {...n} value={n.value} onchange={(v) => { live = n.keep(v); note = ''; }} onclamp={() => (note = n.bad)} />
                    {#if d.at === 'height'}<div class="mx-auto mt-3 max-w-64"><Segmented label={t.body.units} value={d.units} options={[{ value: 'metric' as Units, label: t.body.metric }, { value: 'imperial' as Units, label: t.body.imperial }]} onchange={(units) => { note = ''; live = kept; set({ units }); }} /></div>
                    {:else if d.at === 'goalWeight'}<p class="text-callout text-ink-2 mt-2 text-center" data-testid="goal-range" data-fits={kept >= shown.lo && kept < shown.hi}>{t.goalStep.range(weightText(shown.lo, d.units, 0), weightText(shown.hi, d.units, 0))}</p>{/if}
                  {:else if ask && d.at === 'days'}
                    <div class="grid grid-cols-4 gap-y-1" role="radiogroup" aria-label={ask.q} {@attach dot('behind')}>
                      {#each ask.options as o (o.id)}
                        <button type="button" role="radio" aria-checked={o.on} class="relative grid h-17 place-items-center transition-colors duration-[var(--d-settle)] short:h-14 {o.on ? 'text-canvas' : ready ? 'text-ink-3' : ''}" onclick={() => { haptic(); o.pick(); }} data-testid={o.id}><span class="num grid size-16 place-items-center short:size-14 {o.title.length < 2 ? 'text-heading' : 'text-callout font-medium'}" data-dot>{o.title}</span></button>
                      {/each}
                    </div>
                  {:else if ask}
                    <Words options={ask.options} label={ask.q} many={ask.many} />
                    {#if d.at === 'goal' && !more}
                      <button type="button" class="press text-callout text-ink-2 -ml-1 flex min-h-11 items-center px-1 font-medium" onclick={() => { more = true; void painted().then(() => main?.querySelector<HTMLElement>('[data-testid="choice-weight"]')?.focus()); }} data-testid="goal-more">{t.goal.more}</button>
                    {:else if d.at === 'screening'}<p class="text-caption text-ink-3 mt-2">{t.screening.disclaimer}</p>{/if}
                  {/if}
                </div>
              {/if}
            </section>
          {/if}
        </div>
      {/key}
      <Line {draw} {stage} {start} {tag} done={d.at === 'plan' && !building} hidden={landed} pull={lean} onrest={rested} />
    </div>
  </div>

  <div bind:offsetHeight={foot} class="absolute inset-x-0 bottom-0 z-10 px-5 pt-2" style="padding-bottom: calc(max(16px, var(--kb-safe, env(safe-area-inset-bottom))) + var(--kb, 0px))">
    {#if tall + foot > room + 1 && !building}<div class="absolute inset-x-0 -top-9 bottom-0 -z-10"><EdgeBlur edge="bottom" /></div>{/if}
    {#if acts}
      <!-- the main one is the lowest, where the round button was -->
      <div class="flex items-end gap-2 pb-2 transition-opacity short:pb-1 duration-[var(--d-settle)] {building || stack.open ? 'opacity-0' : ''}" inert={building}>
        {@render backward()}
        <div class="rise min-w-0 flex-1">
          {#each [...acts].reverse() as a (a.id)}<Button variant={a === acts[0] ? 'primary' : 'plain'} size="lg" full onclick={a.onclick} data-testid={a.id}>{a.label}</Button>{/each}
        </div>
      </div>
    {:else if prog || d.at === 'welcome'}
      <!-- the way so far runs round the button that moves it on; it fills once there is an answer -->
      <div class="grid grid-cols-[1fr_auto_1fr] items-center">
        {#if prog || scene}{@render backward()}{:else}<span></span>{/if}
        <div class="relative size-18 short:size-16">
          {#if prog}<svg in:fade={{ duration: dur('--d-settle') }} class="absolute inset-0 size-full -rotate-90" viewBox="0 0 72 72" fill="none" stroke-width="3" stroke-linecap="round" role="progressbar" aria-valuemin={1} aria-valuemax={prog.total} aria-valuenow={prog.n} aria-label={t.onboarding.progress(num(prog.n), num(prog.total))} data-testid="way">
            <circle cx="36" cy="36" r="34.5" stroke="var(--track)" />
            <circle cx="36" cy="36" r="34.5" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset={1 - at} class="transition-[stroke-dashoffset] duration-[var(--d-count)] ease-[var(--ease-out)] {at ? '' : 'opacity-0'}" stroke="var(--ink)" />
          </svg>{/if}
          <button bind:this={button} type="button" class="press absolute inset-1.5 grid place-items-center rounded-full" aria-label={t.onboarding.continue} aria-disabled={!ready} onclick={onward} data-testid="continue">
            <span class="bg-action absolute inset-0 rounded-full transition-[scale] {ready ? 'duration-[var(--d-pop)] ease-[var(--spring-pop)]' : 'scale-0 duration-[var(--d-leave)]'}"></span>
            <ArrowRight class="relative transition-colors duration-[var(--d-settle)] {ready ? 'text-on-action' : 'text-ink-3'}" size={26} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        {#if burns}
          <p class="justify-self-end text-right leading-tight" in:fade={{ duration: dur('--d-settle') }} data-testid="so-far">
            <span aria-hidden="true"><span class="text-subhead num block" data-testid="so-far-value"><Count value={burns.value} /></span><span class="text-caption text-ink-3 block">{t.after.kcal} {t.after.burnt[burns.row]}</span></span>
            <span class="sr-only" aria-live="polite">{t.onboarding.soFarLabel[burns.row](num(burns.value))}</span>
          </p>
        {:else if d.at === 'welcome'}<button type="button" class="press text-callout text-ink-2 min-h-14 justify-self-end text-right font-medium" onclick={() => (cards.signin = true)} data-testid="welcome-signin">{t.welcome.signin}</button>{/if}
      </div>
    {/if}
  </div>
</div>

{#snippet backward()}<button type="button" class="press active:bg-surface-2 -ml-2 grid size-14 flex-none place-items-center rounded-full" aria-label={t.onboarding.back} onclick={() => (d.at === 'welcome' ? meet(-1) : go(-1))} data-testid="back"><ChevronLeft size={26} strokeWidth={2} /></button>{/snippet}
