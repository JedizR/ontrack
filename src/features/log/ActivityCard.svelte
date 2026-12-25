<!-- An activity on top of the plan: what, how long, how hard, one tap on the kcal it adds. It is saved for that day only,
     as a session marked done: the program does not change. -->
<script lang="ts">
  import Bike from '@lucide/svelte/icons/bike';
  import Floating from '$ui/Floating.svelte';
  import Button from '$ui/Button.svelte';
  import Chip from '$ui/Chip.svelte';
  import Count from '$ui/Count.svelte';
  import Kinds from '$ui/Kinds.svelte';
  import Minutes from '$ui/Minutes.svelte';
  import Segmented from '$ui/Segmented.svelte';
  import { cards } from '$ui/cards.svelte';
  import { haptic } from '$ui/haptics';
  import { SESSION_ICONS } from '$ui/session-icons';
  import { toss } from '$ui/toss';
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
  const TYPES: Record<Kind, Session['type']> = { walk: 'walk', run: 'cardio', ride: 'cardio', strength: 'strength', sport: 'sport', yoga: 'mobility' };

  let kind = $state<Kind>('walk');
  let sport = $state('');   // which one, when it is said
  let minutes = $state(30);
  let intensity = $state<Session['intensity']>('moderate');
  $effect(() => { if (cards.activity) { kind = 'walk'; sport = ''; minutes = 30; intensity = 'moderate'; } });

  const date = $derived(cards.activity);
  const plan = $derived(date ? planFor(db.live('plan'), date) : undefined);
  const session = $derived<Session | null>(date ? { key: 'x', weekday: weekdayOf(date), name: (kind === 'sport' && sport.trim()) || t.activity.kinds[kind], type: TYPES[kind], minutes, intensity } : null);
  /** the sports named before, the last one first */
  const sports = $derived(date ? [...new Set([...db.live('slog')].sort((a, b) => b.updatedAt - a.updatedAt).flatMap((r) => (r.data.extra?.type === 'sport' && r.data.extra.name !== t.activity.kinds.sport ? [r.data.extra.name] : [])))].slice(0, 6) : []);
  const kcal = $derived(plan && session ? Math.round(sessionKcal(session, plan.weightKg)) : 0);

  function add() {
    if (!date || !session) return;
    const day = date, key = `x${Date.now().toString(36)}`; // a key of its own, so two on one day are two records
    const extra = { ...session, key };
    haptic();
    // its drawing takes its dot with it, and becomes the tick, on whichever page is in front
    const icon = document.querySelector<HTMLElement>(`[data-testid="activity-${kind}"] [data-dot]`);
    icon?.style.setProperty('background', 'var(--ink)');
    icon?.closest('[role=radiogroup]')?.querySelector<HTMLElement>('.here')?.style.setProperty('visibility', 'hidden');
    void toss(icon, () => [...document.querySelectorAll<HTMLElement>(`[data-testid="session-${key}"] button, [data-ticks~="${key}"] button`)].find((el) => el.offsetParent) ?? null);
    logSession({ date: day, sessionKey: key, status: 'done', extra });
    cards.activity = null;
    undoToast(t.activity.added(extra.name), () => clearSessionLog(day, key));
  }
</script>

{#snippet footer()}
  <Button variant="primary" size="lg" full disabled={!session} onclick={add} data-testid="activity-add"><span class="num"><Count value={kcal} format={(v) => t.search.add(num(Math.round(v)))} /></span></Button>
{/snippet}

<Floating bind:open={() => cards.activity !== null, (v) => { if (!v) cards.activity = null; }} title={t.activity.title} testid="activity-card" {footer}>
  <div class="short:gap-2.5 flex flex-col gap-5">
    <Kinds value={kind} options={(Object.keys(TYPES) as Kind[]).map((k) => ({ value: k, label: t.activity.kinds[k], icon: k === 'ride' ? Bike : SESSION_ICONS[TYPES[k]] }))} label={t.activity.kind} onpick={(k) => (kind = k)} testid="activity-kind" prefix="activity" />
    {#if kind === 'sport'}
      <div>
        <input type="text" maxlength="60" enterkeyhint="done" autocomplete="off" aria-label={t.sport.name} placeholder={t.sport.hint} bind:value={sport} onkeydown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} class="field" data-testid="activity-name" />
        {#if sports.length}<div class="no-scrollbar -mx-6 mt-2 flex gap-2 overflow-x-auto px-6">{#each sports as s (s)}<Chip onclick={() => (sport = s)} testid="activity-named">{s}</Chip>{/each}</div>{/if}
      </div>
    {/if}
    <Minutes value={minutes} label={t.activity.minutes} unit={t.after.min} onpick={(m) => (minutes = m)} testid="activity-minutes" />
    <div data-testid="activity-effort"><Segmented bind:value={intensity} label={t.activity.effort} options={(['light', 'moderate', 'hard'] as const).map((i) => ({ value: i, label: t.train.intensities[i] }))} /></div>
  </div>
</Floating>
