<!-- The plan, worked out in front of you: the dot goes once round the ring, and each quarter of the way writes one line under it,
     what it is, where the method is from, and what it adds to the number inside. One clock moves all of it. The wait and the
     count are the payoff, so they play under reduced motion too. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import { cubicIn } from 'svelte/easing';
  import { fade } from 'svelte/transition';
  import Box from '$ui/Box.svelte';
  import BoxHead from '$ui/BoxHead.svelte';
  import Count from '$ui/Count.svelte';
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
  import { LIMITS, goalWeightOf, inputOf, minGoalWeightKg, paceChoices, programOf, weightRange, type Draft } from '$core/draft';
  import * as t from '$words';
  import Say from './Say.svelte';
  import { healthy } from './numbers';

  let { d, year, set, building, landed, room, onbuilt }: {
    d: Draft; year: number; set: (p: Partial<Draft>) => void; building: boolean;
    /** the drawn line has opened into the ring: the meter shows itself in its place, and the dot sets off */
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
  const parts = $derived(targetParts(n, input.sex, split ? training : evenEee(n)));
  const kcal = $derived(parts.total);
  const macros = $derived(dayMacros(n, kcal));
  const weekly = $derived(kgPerWeek(n, input.sex, d.even ? 'even' : 'matched'));
  const holds = $derived(n.goal === 'maintain' || Math.round(weekly * 10) === 0);

  // ----- building it -----
  type Part = { say: string[]; value: (k: number) => string; unit: string; /** the number once this is in it */ sum: number };
  const adds = (say: string[], add: number, sum: number, first = false): Part => ({ say, value: (k) => (first || add < 0 ? '' : '+') + num(Math.round(add * k)), unit: t.after.kcal, sum });
  const steps = $derived.by((): Part[] => {
    const say = t.onboarding.beats, { bmr, movement, training, total } = parts, before = bmr + movement + training, h = healthy(d);
    const protein: Part = { say: say.protein, value: (k) => num(Math.round(macros.proteinG * k)), unit: t.after.g, sum: before };
    return [
      adds(say.rest, bmr, bmr, true),
      adds(say.movement, movement, bmr + movement),
      training ? adds(say.training, training, before) : protein,
      n.goal !== 'maintain' ? adds(say[n.goal], total - before, total) : training ? { ...protein, sum: total } : { say: say.maintain, value: () => t.onboarding.between(num(Math.round(inUnits(h.lo))), num(Math.round(inUnits(h.hi)))), unit: metric ? t.after.kg : t.after.lb, sum: total },
    ];
  });
  // the one clock: how many quarters the dot has gone. The ring, the lines, the number and the taps read this and nothing else
  let gone = $state(untrack(() => (building ? 0 : 4)));
  const at = $derived(Math.min(3, Math.floor(gone))), into = $derived(gone - at);
  const sum = $derived((steps[at - 1]?.sum ?? 0) * (1 - into) + steps[at].sum * into);
  $effect(() => {
    if (!building || !landed) return;
    const beat = ms('--d-beat');
    let time = 0, was: number | undefined, frame = requestAnimationFrame(function turn(now) {
      time += Math.min(50, now - (was ?? now));   // a phone put down half way goes on from there
      was = now;
      const i = Math.min(3, Math.floor(time / beat)), f = Math.min(1, time / beat - i);
      gone = i + 0.3 * f + 0.7 * f * f * (3 - 2 * f);   // slowest where one line hands over to the next
      if (gone < 4) frame = requestAnimationFrame(turn); else onbuilt();
    });
    return () => cancelAnimationFrame(frame);
  });
  $effect(() => { if (at && building) haptic('tick'); });
  /** the number comes out of the dot, which is at the top as the ring opens */
  const born = (el: HTMLElement) => { const y = 7 - el.offsetTop - el.offsetHeight / 2; return { duration: dur('--d-move'), easing: spring, css: (k: number, u: number) => `transform: translateY(${y * u}px) scale(${0.1 + 0.9 * k}); opacity: ${Math.min(1, k * 3)}` }; };
  /** and it is the day's number as the ring closes */
  const waited = untrack(() => building);
  const lands = (el: HTMLElement) => { if (waited && !building) el.animate({ scale: ['1', '1.08', '1'] }, { duration: dur('--d-pop'), easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }); };
  /** the lines go up into the ring they made */
  const pour = (el: HTMLElement, { i }: { i: number }) => ({ delay: i * 30, duration: dur('--d-leave'), easing: cubicIn, css: (k: number, u: number) => `transform: translateY(${-u * (el.offsetTop + 60) * 0.5}px) scale(${1 - u * 0.4}); opacity: ${k}` });

  // ----- the week it is for -----
  const trained = $derived(new Set(programOf(d).sessions.map((s) => s.weekday)));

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

<section class="flex flex-1 flex-col gap-4 pt-6 pb-3 short:gap-3 short:pt-3" aria-label={building ? t.onboarding.building : t.plan.title} data-testid={building ? 'building' : 'your-plan'}>
  <Say text={building ? t.onboarding.building : t.plan.title} />
  <!-- the ring is drawn by the line until it is open -->
  <div class="relative" {@attach room}>
    <div class={landed ? '' : 'opacity-0'}>
      <Meter value={gone} target={4} zone={[4, 4]} exact label={building ? t.onboarding.building : t.after.kcalN(num(kcal))}>
        {#if landed || !building}
          <span class="text-hero num" in:born {@attach lands} aria-hidden="true" data-testid="plan-count">{#if building}{num(Math.round(sum))}{:else}<Count value={kcal} />{/if}</span>
          {#key building}<span class="text-callout text-ink-2 mt-1.5" in:fade|global={{ duration: dur('--d-settle') }} aria-hidden={building}>{building ? t.after.kcal : split ? t.after.kcalTraining : t.after.kcalDay}</span>{/key}
        {/if}
      </Meter>
    </div>
    {#if !building}<span class="sr-only" data-testid="plan-kcal">{num(kcal)}</span>{/if}
  </div>
  <p class="sr-only" aria-live="polite">{building ? '' : t.onboarding.built}</p>

  <div class="grid grid-cols-[100%] *:[grid-area:1/1]">
  {#if building}
    <div class="relative self-start">
      {#each landed ? steps.slice(0, at + 1) : [] as s, i (i)}
        <div class="rise" out:pour|global={{ i }} data-testid="build-line"><Row title={s.say[0]} caption={s.say[1]} value={s.value(i < at ? 1 : into)} unit={s.unit} /></div>
      {/each}
    </div>
  {:else}
  <div class="flex flex-col gap-5 short:gap-4">
    <div class="rise flex flex-col items-center gap-2.5 text-center" style="--i: 5">
      {#if split}
        <div class="flex gap-1" role="img" aria-label={t.plan.trainOn([...trained].map((w) => t.train.weekdays[w]).join(', '))} data-testid="plan-week">
          {#each [6, 0, 1, 2, 3, 4, 5] as w (w)}<span class="text-callout grid size-9 place-items-center rounded-full {trained.has(w) ? 'border-ink border-[1.75px] font-medium' : 'text-ink-3'}">{t.week.letters[w]}</span>{/each}
        </div>
        <p class="num font-medium" data-testid="plan-rest">{t.plan.onRest(num(targetWith(n, input.sex, 0)))}</p>
      {/if}
      <p class="text-callout text-ink-2 num" data-testid="plan-macros"><Facts facts={[t.after.proteinN(num(macros.proteinG)), t.after.carbsN(num(macros.carbsG)), t.after.fatN(num(macros.fatG))]} /></p>
    </div>
    {#if guardrails(input).doctorCard}<Box data-testid="plan-doctor"><BoxHead title={t.plan.doctor} line={t.plan.doctorBody(num(V.doctorBmi))} /></Box>{/if}

    <div class="rise flex flex-col gap-2" style="--i: 6">
      {#if c.options.length > 1}<div data-testid="plan-pace"><Segmented label={t.pace.q} value={c.picked} options={c.options.map((o) => ({ value: o.rate, label: t.pace[o.name] }))} onchange={(rate) => set({ rate })} /></div>{/if}
      <div class="text-callout text-ink-2 flex flex-col gap-1.5">
        <p data-testid="plan-expect"><span class="text-ink font-medium">{holds ? t.plan.expectHold : (n.goal === 'lose' ? t.plan.expectLose : t.plan.expectGain)(weightText(weekly, d.units))}</span> {t.plan.estimate}</p>
        {#if d.aim === 'recomp' && n.goal === 'lose'}<p data-testid="plan-recomp">{t.plan.recomp}</p>{/if}
        {#if n.goal === 'gain' && n.ratePctPerWeek >= V.gainPaceFaster}<p data-testid="pace-faster">{t.pace.fasterGain} {t.plan.provisional}.</p>{/if}
        {#if c.why}<p data-testid="pace-why">{WHY[c.why]}</p>{/if}
        {#each n.flags as f (f)}<p data-testid="plan-flag">{FLAG[f]}</p>{/each}
      </div>
    </div>

    <div class="rise" style="--i: 7">
      {#if goal || n.goal !== 'maintain'}<Row title={t.plan.goalWeight} caption={by} value={goal ? num(inUnits(goal), 1) : t.plan.noneYet} unit={goal ? (metric ? t.after.kg : t.after.lb) : undefined} chevron onclick={askGoalWeight} testid="tune-goalweight" />{/if}
      {#if training}<Row title={t.plan.even}>{#snippet trailing()}<Switch checked={!!d.even} label={t.plan.even} onchange={(even) => set({ even })} testid="tune-even" />{/snippet}</Row>{/if}
    </div>
  </div>
  {/if}
  </div>
</section>
