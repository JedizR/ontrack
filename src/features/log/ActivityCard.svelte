<!-- An activity on top of the plan: what, how long, how hard, one tap on the kcal it adds. It is saved for that day only,
     as a session marked done: the program does not change. -->
<script lang="ts">
  import type { Component } from 'svelte';
  import Footprints from '@lucide/svelte/icons/footprints';
  import HeartPulse from '@lucide/svelte/icons/heart-pulse';
  import Bike from '@lucide/svelte/icons/bike';
  import Dumbbell from '@lucide/svelte/icons/dumbbell';
  import Volleyball from '@lucide/svelte/icons/volleyball';
  import Flower from '@lucide/svelte/icons/flower-2';
  import Floating from '$ui/Floating.svelte';
  import Button from '$ui/Button.svelte';
  import Kinds from '$ui/Kinds.svelte';
  import Minutes from '$ui/Minutes.svelte';
  import Segmented from '$ui/Segmented.svelte';
  import { cards } from '$ui/cards.svelte';
  import { haptic } from '$ui/haptics';
  import { undoToast } from '$ui/toast.svelte';
  import { db } from '$data/store.svelte';
  import { logSession, clearSessionLog } from '$data/actions';
  import { planFor } from '$core/day';
  import { weekdayOf } from '$core/dates';
  import { num } from '$core/format';
  import { sessionKcal } from '$core/engine';
  import * as t from '$words';
  import type { Session } from '$core/records';

  type Kind = keyof typeof t.activity.kinds;
  const KINDS: { key: Kind; type: Session['type']; icon: Component<{ size?: number; strokeWidth?: number }> }[] = [
    { key: 'walk', type: 'walk', icon: Footprints },
    { key: 'run', type: 'cardio', icon: HeartPulse },
    { key: 'ride', type: 'cardio', icon: Bike },
    { key: 'strength', type: 'strength', icon: Dumbbell },
    { key: 'sport', type: 'sport', icon: Volleyball },
    { key: 'yoga', type: 'mobility', icon: Flower },
  ];

  let kind = $state<Kind>('walk');
  let minutes = $state(30);
  let intensity = $state<Session['intensity']>('moderate');
  $effect(() => { if (cards.activity) { kind = 'walk'; minutes = 30; intensity = 'moderate'; } });

  const date = $derived(cards.activity);
  const plan = $derived(date ? planFor(db.live('plan'), date) : undefined);
  const session = $derived<Session | null>(date ? { key: 'x', weekday: weekdayOf(date), name: t.activity.kinds[kind], type: KINDS.find((k) => k.key === kind)!.type, minutes, intensity } : null);
  const kcal = $derived(plan && session ? Math.round(sessionKcal(session, plan.weightKg)) : 0);

  function add() {
    if (!date || !session) return;
    const day = date, key = `x${Date.now().toString(36)}`; // a key of its own, so two on one day are two records
    const extra = { ...session, key };
    haptic();
    logSession({ date: day, sessionKey: key, status: 'done', extra });
    cards.activity = null;
    undoToast(t.activity.added(extra.name), () => clearSessionLog(day, key));
  }
</script>

{#snippet footer()}
  <Button variant="primary" size="lg" full disabled={!session} onclick={add} data-testid="activity-add">{t.search.add(num(kcal))}</Button>
{/snippet}

<Floating bind:open={() => cards.activity !== null, (v) => { if (!v) cards.activity = null; }} title={t.activity.title} testid="activity-card" {footer}>
  <div class="flex flex-col gap-5">
    <Kinds value={kind} options={KINDS.map((k) => ({ value: k.key, label: t.activity.kinds[k.key], icon: k.icon }))} label={t.activity.kind} onpick={(k) => (kind = k)} testid="activity-kind" prefix="activity" />
    <Minutes value={minutes} label={t.activity.minutes} unit={t.after.min} onpick={(m) => (minutes = m)} testid="activity-minutes" />
    <div data-testid="activity-effort"><Segmented bind:value={intensity} label={t.activity.effort} options={(['light', 'moderate', 'hard'] as const).map((i) => ({ value: i, label: t.train.intensities[i] }))} /></div>
  </div>
</Floating>
