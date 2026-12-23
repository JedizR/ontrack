<!-- One session: kind, day, length, effort, then its exercises or its cardio setup. Picking and tuning an exercise are
     steps inside the card. Edits a copy; Save changes the program and the targets follow at once. -->
<script lang="ts">
  import { untrack, type Component } from 'svelte';
  import Dumbbell from '@lucide/svelte/icons/dumbbell';
  import Repeat from '@lucide/svelte/icons/repeat';
  import HeartPulse from '@lucide/svelte/icons/heart-pulse';
  import Volleyball from '@lucide/svelte/icons/volleyball';
  import Flower from '@lucide/svelte/icons/flower-2';
  import Footprints from '@lucide/svelte/icons/footprints';
  import Plus from '@lucide/svelte/icons/plus';
  import Floating from '$ui/Floating.svelte';
  import Button from '$ui/Button.svelte';
  import Chip from '$ui/Chip.svelte';
  import Row from '$ui/Row.svelte';
  import Segmented from '$ui/Segmented.svelte';
  import Stepper from '$ui/Stepper.svelte';
  import Switch from '$ui/Switch.svelte';
  import { haptic } from '$ui/haptics';
  import { toast, undoToast } from '$ui/toast.svelte';
  import { changeProgram } from '$data/actions';
  import { sessionKcal, type Intensity, type SessionType } from '$core/engine';
  import { LIBRARY } from '$core/tables/exercises';
  import { num } from '$core/format';
  import type { Program, Session } from '$core/records';
  import * as t from '$words';
  import DayPicker from './DayPicker.svelte';
  import ExercisePicker from './ExercisePicker.svelte';

  let { open = $bindable(), editing, program, weightKg }: {
    open: boolean;
    /** a copy of the session being edited, or a new one */
    editing: { session: Session; isNew: boolean } | null;
    program: Program;
    weightKg: number;
  } = $props();

  type Setup = NonNullable<Session['setup']>;
  const TYPES: Record<SessionType, Component<{ size?: number; strokeWidth?: number }>> = { strength: Dumbbell, circuit: Repeat, cardio: HeartPulse, sport: Volleyball, mobility: Flower, walk: Footprints };
  const MACHINES: Setup['machine'][] = ['treadmill', 'bike', 'elliptical', 'rower', 'stairs', 'outdoor'];
  const INTENSITIES = (['light', 'moderate', 'hard'] as Intensity[]).map((i) => ({ value: i, label: t.train.intensities[i] }));
  // the record schema's limits: 600 minutes a session, 20 exercises, 20 sets, 100 reps
  const MAX = { minutes: 600, exercises: 20, sets: 20, reps: 100 };
  const isCardio = (ty: SessionType) => ty === 'cardio' || ty === 'walk';
  const setupFor = (ty: SessionType): Setup => ({ machine: ty === 'walk' ? 'outdoor' : 'treadmill', speedKmh: 6, inclinePct: 0 });
  // cardio after lifting is a second session on the same day, linked by key
  const afterKey = (key: string) => `${key.slice(0, 18)}-c`;

  let s = $state<Session>();
  let isNew = $state(false);
  let step = $state<'edit' | 'pick' | number>('edit'); // a number: that exercise
  let after = $state({ on: false, minutes: 30, intensity: 'moderate' as Intensity, setup: setupFor('cardio') });
  $effect.pre(() => {
    if (!editing) return;
    s = editing.session;
    isNew = editing.isNew;
    step = 'edit';
    if (isCardio(s.type)) s.setup ??= setupFor(s.type);
    const key = afterKey(editing.session.key), linked = untrack(() => program.sessions.find((x) => x.key === key)); // a sync while this is open changes nothing here
    after = { on: !!linked, minutes: linked?.minutes ?? 30, intensity: linked?.intensity ?? 'moderate', setup: { ...(linked?.setup ?? { ...setupFor('cardio'), inclinePct: 5 }) } };
  });

  const kcal = $derived(s ? Math.round(sessionKcal(s, weightKg) + (!isCardio(s.type) && after.on ? sessionKcal({ ...s, type: 'cardio', minutes: after.minutes, intensity: after.intensity }, weightKg) : 0)) : 0);
  const exercise = $derived(typeof step === 'number' ? s?.exercises?.[step] : undefined);
  const nameOf = (id: string) => LIBRARY[id]?.name ?? id;

  function setType(ty: SessionType) {
    if (!s || s.type === ty) return;
    haptic();
    s.type = ty;
    if (isCardio(ty)) s.setup ??= setupFor(ty);
  }
  function pick(exerciseId: string) {
    if (!s) return;
    s.exercises = [...(s.exercises ?? []), { exerciseId, sets: 3, repsMin: 8, repsMax: 12 }];
    step = s.exercises.length - 1;
  }
  function commit(sessions: Session[], message: string) {
    try {
      undoToast(message, changeProgram({ name: program.name, sessions }));
    } catch {
      toast(t.train.tooLarge); // only size can fail: the controls keep every other value inside the schema
      return;
    }
    open = false;
  }
  function save() {
    if (!s) return;
    const next = $state.snapshot(s) as Session;
    next.name = next.name.trim() || t.train.types[next.type];
    if (!isCardio(next.type)) delete next.setup;
    const key = afterKey(next.key);
    const tail: Session[] = !isCardio(next.type) && after.on ? [{ key, weekday: next.weekday, name: t.train.cardioAfterName, type: 'cardio', minutes: after.minutes, intensity: after.intensity, setup: $state.snapshot(after.setup) }] : [];
    const rest = program.sessions.filter((x) => x.key !== key);
    const sessions = [...(isNew ? [...rest, next] : rest.map((x) => (x.key === next.key ? next : x))), ...tail];
    if (JSON.stringify(sessions) === JSON.stringify(program.sessions)) open = false; // nothing changed: no new plan
    else commit(sessions, t.train.saved);
  }
  const remove = () => commit(program.sessions.filter((x) => x.key !== s!.key && x.key !== afterKey(s!.key)), t.train.deleted);
</script>

{#snippet setupOf(setup: Setup, testid: string)}
  <div class="flex flex-col gap-2" data-testid={testid}>
    <div class="flex flex-wrap gap-2" role="group" aria-label={t.train.machine}>
      {#each MACHINES as m (m)}<Chip selected={setup.machine === m} onclick={() => (setup.machine = m)}>{t.train.machines[m]}</Chip>{/each}
    </div>
    {#if setup.machine === 'treadmill' || setup.machine === 'outdoor'}
      <div class="flex items-center justify-between gap-3">{t.train.speed}<Stepper bind:value={() => setup.speedKmh ?? 6, (v) => (setup.speedKmh = v)} min={1} max={30} step={0.5} unit={t.after.kmh} label={t.train.speed} /></div>
    {/if}
    {#if setup.machine === 'treadmill'}
      <div class="flex items-center justify-between gap-3">{t.train.incline}<Stepper bind:value={() => setup.inclinePct ?? 0, (v) => (setup.inclinePct = v)} min={0} max={30} step={0.5} unit="%" label={t.train.incline} /></div>
    {:else if setup.machine !== 'outdoor'}
      <div class="flex items-center justify-between gap-3">{t.train.level}<Stepper bind:value={() => setup.level ?? 5, (v) => (setup.level = v)} min={1} max={30} label={t.train.level} /></div>
    {/if}
  </div>
{/snippet}

{#snippet footer()}
  {#if step === 'edit'}
    <p class="text-callout num text-ink-2 mb-3 text-center" aria-live="polite" data-testid="session-kcal">{t.train.sessionAdds(num(kcal))}</p>
    <Button variant="primary" size="lg" full onclick={save} data-testid="session-save">{isNew ? t.train.add : t.train.save}</Button>
  {:else}
    <Button variant="primary" size="lg" full onclick={() => (step = 'edit')} data-testid="exercise-done">{t.train.done}</Button>
  {/if}
{/snippet}

<Floating
  bind:open
  title={step === 'pick' ? t.train.addExercise : exercise ? nameOf(exercise.exerciseId) : isNew ? t.train.newSession : (s?.name ?? '')}
  {step}
  onback={step === 'edit' ? undefined : () => (step = 'edit')}
  backLabel={t.train.back}
  footer={step === 'pick' ? undefined : footer}
  testid="train-session-sheet"
>
  {#if step === 'pick'}
    <ExercisePicker onpick={pick} />
  {:else if exercise}
    <div class="flex flex-col gap-2">
      <div class="flex items-center justify-between gap-3">{t.train.setsLabel}<Stepper bind:value={exercise.sets} min={1} max={MAX.sets} label={t.train.setsLabel} /></div>
      <div class="flex items-center justify-between gap-3">{t.train.repsFrom}<Stepper bind:value={() => exercise.repsMin, (v) => { exercise.repsMin = v; exercise.repsMax = Math.max(exercise.repsMax, v); }} min={1} max={MAX.reps} label={t.train.repsFrom} /></div>
      <div class="flex items-center justify-between gap-3">{t.train.repsTo}<Stepper bind:value={exercise.repsMax} min={exercise.repsMin} max={MAX.reps} label={t.train.repsTo} /></div>
      <div class="mt-2 text-center"><Button variant="danger" onclick={() => { s!.exercises!.splice(step as number, 1); step = 'edit'; }} data-testid="exercise-remove">{t.train.remove}</Button></div>
    </div>
  {:else if s}
    <div class="flex flex-col gap-6">
      <div class="grid grid-cols-3 gap-2" role="radiogroup" aria-label={t.train.type} data-testid="session-type">
        {#each Object.entries(TYPES) as [ty, Icon] (ty)}
          <button type="button" role="radio" aria-checked={s.type === ty} class="press flex min-h-18 min-w-0 flex-col items-center justify-center gap-1 rounded-md px-1 py-2 {s.type === ty ? 'bg-ink text-canvas' : 'bg-surface-2'}" onclick={() => setType(ty as SessionType)} data-testid="session-type-{ty}">
            <Icon size={22} strokeWidth={1.9} /><span class="text-callout font-medium">{t.train.types[ty as SessionType]}</span>
          </button>
        {/each}
      </div>
      <DayPicker value={s.weekday} onpick={(d) => (s!.weekday = d)} label={t.train.day} testid="session-day" />
      <div>
        <h3 class="text-caption text-ink-2 mb-2">{t.train.minutes}</h3>
        <!-- quick picks; a length the session already has joins them -->
        <div class="grid auto-cols-fr grid-flow-col gap-1" role="radiogroup" aria-label={t.train.minutes} data-testid="session-minutes">
          {#each [...new Set([15, 30, 45, 60, 90, s.minutes])].sort((a, b) => a - b) as m (m)}
            <button type="button" role="radio" aria-checked={s.minutes === m} class="press text-callout num min-h-11 min-w-0 rounded-full font-medium {s.minutes === m ? 'bg-ink text-canvas' : 'bg-surface-2'}" onclick={() => { haptic(); s!.minutes = m; }}>{num(m)}</button>
          {/each}
        </div>
      </div>
      <div data-testid="session-intensity">
        <h3 class="text-caption text-ink-2 mb-2">{t.train.intensity}</h3>
        <Segmented bind:value={s.intensity} label={t.train.intensity} options={INTENSITIES} />
        <p class="text-caption text-ink-2 mt-2">{t.train.intensityLines[s.intensity]}</p>
      </div>
      {#if isCardio(s.type)}
        {#if s.setup}{@render setupOf(s.setup, 'session-setup')}{/if}
      {:else}
        <div class="border-line border-t pt-2">
          <h3 class="text-caption text-ink-2 mt-2">{t.train.exercises}</h3>
          {#each s.exercises ?? [] as e, i (i)}
            <Row title={nameOf(e.exerciseId)} caption={t.train.setsReps(num(e.sets), num(e.repsMin), num(e.repsMax))} onclick={() => (step = i)} chevron testid="session-exercise" />
          {/each}
          <Button class="mt-2" disabled={(s.exercises?.length ?? 0) >= MAX.exercises} onclick={() => (step = 'pick')} data-testid="exercise-add"><Plus size={18} strokeWidth={2} aria-hidden="true" />{t.train.addExercise}</Button>
        </div>
        <div class="border-line flex flex-col gap-2 border-t pt-3" data-testid="session-after">
          <div class="flex items-center justify-between gap-3"><span class="font-medium">{t.train.cardioAfter}</span><Switch bind:checked={after.on} label={t.train.cardioAfter} testid="session-after-on" /></div>
          {#if after.on}
            <div class="flex items-center justify-between gap-3">{t.train.minutes}<Stepper bind:value={after.minutes} min={5} max={MAX.minutes} step={5} label={t.train.minutes} /></div>
            <Segmented bind:value={after.intensity} label={t.train.intensity} options={INTENSITIES} />
            {@render setupOf(after.setup, 'session-after-setup')}
          {/if}
        </div>
      {/if}
      <label class="flex flex-col gap-2">
        <span class="text-caption text-ink-2">{t.train.name}</span>
        <input placeholder={t.train.types[s.type]} maxlength={60} autocomplete="off" bind:value={s.name} class="field" data-testid="session-name" />
      </label>
      {#if !isNew}<div class="text-center"><Button variant="danger" onclick={remove} data-testid="session-delete">{t.train.deleteSession}</Button></div>{/if}
    </div>
  {/if}
</Floating>
