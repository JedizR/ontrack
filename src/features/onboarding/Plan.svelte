<!-- The plan. While it is built the line runs round into a ring past four lines, what is worked out and where the method is
     from; then the day's number counts up inside, and what can be tuned comes in under it. The wait and the count are
     the payoff, so they play under reduced motion too. -->
<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { Tween } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';
  import { fly } from 'svelte/transition';
  import Box from '$ui/Box.svelte';
  import BoxHead from '$ui/BoxHead.svelte';
  import Facts from '$ui/Facts.svelte';
  import Meter from '$ui/Meter.svelte';
  import Row from '$ui/Row.svelte';
  import Segmented from '$ui/Segmented.svelte';
  import Switch from '$ui/Switch.svelte';
  import { dur, haptic, ms } from '$ui/haptics';
  import { spring } from '$ui/stage.svelte';
  import { picker } from '$ui/picker.svelte';
  import { U, V, dayMacros, floorFor, guardrails, plan } from '$core/engine';
  import { evenEee, kgPerWeek, targetParts, targetWith, trainingDayEee } from '$core/day';
  import { addDays, monthTitle, today } from '$core/dates';
  import { kgToLb, lbToKg, weightText } from '$core/units';
  import { num } from '$core/format';
  import { LIMITS, goalWeightOf, inputOf, minGoalWeightKg, paceChoices, weightRange, type Draft } from '$core/draft';
  import * as t from '$words';
  import Say from './Say.svelte';

  let { d, year, set, building, beat = $bindable(), landed, room, onbuilt }: {
    d: Draft; year: number; set: (p: Partial<Draft>) => void; building: boolean;
    /** which of the four lines is on: the ring is that far round */
    beat: number;
    /** the drawn line has closed: the meter shows itself in its place */
    landed: boolean;
    /** the room for the ring */
    room: (el: HTMLElement) => () => void;
    onbuilt: () => void;
  } = $props();

  const input = $derived(inputOf(d, year));
  const n = $derived(plan(input));
  const c = $derived(paceChoices(d, year));
  // a training day leads and rest days get their own number, unless every day is the same
  const training = $derived(trainingDayEee(n));
  const split = $derived(!d.even && training > 0);
  const kcal = $derived(targetParts(n, input.sex, split ? training : evenEee(n)).total);
  const macros = $derived(dayMacros(n, kcal));
  const weekly = $derived(kgPerWeek(n, input.sex, d.even ? 'even' : 'matched'));
  const holds = $derived(n.goal === 'maintain' || Math.round(weekly * 10) === 0);

  // ----- building it -----
  const beats = $derived([t.onboarding.beats.rest, t.onboarding.beats[d.days ? 'training' : 'movement'], t.onboarding.beats.protein, t.onboarding.beats[n.goal]]);
  const rolling = dur('--d-count');   // the line has to be round before there are words in it
  onMount(() => {
    if (!building) return;
    let timer = setTimeout(function next() {
      if (beat === beats.length - 1) return onbuilt();
      beat++;
      haptic();
      timer = setTimeout(next, ms('--d-beat'));
    }, ms('--d-beat') + rolling);
    return () => clearTimeout(timer);
  });
  const shown = new Tween(0, { easing: cubicOut });
  let counted = false;
  $effect(() => {
    const to = kcal;
    if (building) return;
    untrack(() => { void shown.set(to, { duration: ms(counted ? '--d-count' : '--d-reveal') }); counted = true; });
  });

  // ----- the goal weight, and when -----
  const goal = $derived(goalWeightOf(d));
  const toGo = $derived(!goal || holds ? 0 : (goal - input.weightKg) * (n.goal === 'lose' ? -1 : 1));
  const by = $derived(toGo > 0 ? t.plan.goalWeightBy(monthTitle(addDays(today(), Math.round((toGo / weekly) * U.daysPerWeek)))) : t.plan.goalWeightHint);
  const metric = $derived(d.units === 'metric');
  const inUnits = (kg: number) => Math.round((metric ? kg : kgToLb(kg)) * 10) / 10;
  async function askGoalWeight() {
    const least = minGoalWeightKg(d), { min, max } = weightRange(d.units, least);
    const v = await picker.ask({
      title: t.plan.goalWeight, value: Math.min(max, Math.max(min, inUnits(goal ?? input.weightKg))), min, max, decimals: 1, unit: metric ? t.after.kg : t.after.lb, hint: t.plan.goalWeightHint, clearable: !!goal,
      range: (typed) => (typed < min ? t.plan.goalWeightLow(weightText(least, d.units)) : t.body.weightRange(weightText(LIMITS.weightKg[0], d.units, 0), weightText(LIMITS.weightKg[1], d.units, 0))),
    });
    // a lb value rounded to 0.01 kg must not drop under the least it was picked at
    if (v !== null) set({ goalWeightKg: v ? Math.max(least, Math.round((metric ? v : lbToKg(v)) * 100) / 100) : undefined });
  }

  // ----- what the limits did, in words -----
  const WHY = { noLose: t.pace.noLose(num(V.underweightBmi)), gentleOnly: t.pace.gentleOnly(num(V.gentleOnlyBmi)), noFaster: t.pace.noFaster(num(V.fasterPaceMinBmi)), leanOnly: t.pace.leanOnly, noFasterGain: t.pace.noFasterGain(num(V.fasterGainMaxBmi)) };
  const pct = (share: number) => num(share * U.percent);
  const FLAG = $derived({ floor: t.plan.flags.floor(num(floorFor(input.sex))), deficitCap: t.plan.flags.deficitCap(pct(V.deficitCap)), surplusCap: t.plan.flags.surplusCap(pct(input.experience === 'advanced' ? V.surplusCapAdvanced : V.surplusCap)), maintainOnly: t.plan.flags.maintainOnly });
</script>

<section class="flex flex-1 flex-col gap-5 pt-6 pb-3 short:gap-4 short:pt-3" aria-label={building ? t.onboarding.building : t.plan.title} data-testid={building ? 'building' : 'your-plan'}>
  <Say text={building ? t.onboarding.building : t.plan.title} />
  <!-- the ring is drawn by the line until it has closed -->
  <div class="relative {building ? 'mt-[15svh]' : ''}" {@attach room}>
    <div class={landed ? '' : 'opacity-0'}><Meter value={1} target={1} zone={[1, 1]} label={building ? t.onboarding.building : t.after.kcalN(num(kcal))}><i></i></Meter></div>
    <div class="absolute inset-0 grid place-content-center justify-items-center px-12 text-center">
      {#if building}
        {#key beat}
          <span in:fly|global={{ y: 14, delay: beat ? 0 : rolling, duration: dur('--d-move') }} class="text-balance" data-testid="build-line"><span class="text-heading block">{beats[beat][0]}</span><span class="text-callout text-ink-2 mt-1 block">{beats[beat][1]}</span></span>
        {/key}
      {:else}
        <span class="text-hero num" in:fly={{ y: innerHeight * 0.15, duration: dur('--d-reveal') * 0.6, easing: spring }} aria-hidden="true" data-testid="plan-count">{num(Math.round(shown.current))}</span>
        <span class="sr-only" data-testid="plan-kcal">{num(kcal)}</span>
        <span class="text-callout text-ink-2 mt-1">{split ? t.after.kcalTraining : t.after.kcalDay}</span>
      {/if}
    </div>
  </div>
  <p class="sr-only" aria-live="polite">{building ? '' : t.onboarding.built}</p>

  {#if !building}
    <div class="num rise text-center">
      {#if split}<p class="mb-0.5 font-medium" data-testid="plan-rest">{t.plan.onRest(num(targetWith(n, input.sex, 0)))}</p>{/if}
      <p class="text-callout text-ink-2" data-testid="plan-macros"><Facts facts={[t.after.proteinN(num(macros.proteinG)), t.after.carbsN(num(macros.carbsG)), t.after.fatN(num(macros.fatG))]} /></p>
    </div>
    {#if guardrails(input).doctorCard}<Box data-testid="plan-doctor"><BoxHead title={t.plan.doctor} line={t.plan.doctorBody(num(V.doctorBmi))} /></Box>{/if}

    <div class="rise flex flex-col gap-2" style="--i: 1">
      {#if c.options.length > 1}<div data-testid="plan-pace"><Segmented label={t.pace.q} value={c.picked} options={c.options.map((o) => ({ value: o.rate, label: t.pace[o.name] }))} onchange={(rate) => set({ rate })} /></div>{/if}
      <div class="text-callout text-ink-2 flex flex-col gap-1.5">
        <p data-testid="plan-expect"><span class="text-ink font-medium">{holds ? t.plan.expectHold : (n.goal === 'lose' ? t.plan.expectLose : t.plan.expectGain)(weightText(weekly, d.units))}</span> {t.plan.estimate}</p>
        {#if d.aim === 'recomp' && n.goal === 'lose'}<p data-testid="plan-recomp">{t.plan.recomp}</p>{/if}
        {#if n.goal === 'gain' && n.ratePctPerWeek >= V.gainPaceFaster}<p data-testid="pace-faster">{t.pace.fasterGain} {t.plan.provisional}.</p>{/if}
        {#if c.why}<p data-testid="pace-why">{WHY[c.why]}</p>{/if}
        {#each n.flags as f (f)}<p data-testid="plan-flag">{FLAG[f]}</p>{/each}
      </div>
    </div>

    <div class="rise" style="--i: 2">
      {#if goal || n.goal !== 'maintain'}<Row title={t.plan.goalWeight} caption={by} value={goal ? num(inUnits(goal), 1) : t.plan.noneYet} unit={goal ? (metric ? t.after.kg : t.after.lb) : undefined} chevron onclick={askGoalWeight} testid="tune-goalweight" />{/if}
      {#if training}<Row title={t.plan.even}>{#snippet trailing()}<Switch checked={!!d.even} label={t.plan.even} onchange={(even) => set({ even })} testid="tune-even" />{/snippet}</Row>{/if}
    </div>
  {/if}
</section>
