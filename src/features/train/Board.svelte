<!-- The week, one day a line, Sunday first. A line opens in place; a session held for a moment lifts and is carried to another
     day, whose own training takes the place it left. Move does the same with a tap. Sessions are marked done, never logged
     set by set. -->
<script lang="ts">
  import { tick, untrack } from 'svelte';
  import GripVertical from '@lucide/svelte/icons/grip-vertical';
  import Plus from '@lucide/svelte/icons/plus';
  import Button from '$ui/Button.svelte';
  import DayPicker from '$ui/DayPicker.svelte';
  import Facts from '$ui/Facts.svelte';
  import Tick from '$ui/Tick.svelte';
  import { cards } from '$ui/cards.svelte';
  import { glide } from '$ui/glide';
  import { haptic } from '$ui/haptics';
  import { grip } from '$ui/grip';
  import { sessionTitle } from '$core/session-title';
  import { toast, undoToast } from '$ui/toast.svelte';
  import { view } from '$ui/view.svelte';
  import { db } from '$data/store.svelte';
  import { changeProgram, clearSessionLog, logSession } from '$data/actions';
  import { weekdayOf } from '$core/dates';
  import { sessionKcal } from '$core/engine';
  import { num } from '$core/format';
  import { ids, type Program, type Session, type SessionLog } from '$core/records';
  import { LIBRARY } from '$core/tables/exercises';
  import { afterKey, boardDays, swapDays, type TrainWeek } from '$core/workout';
  import * as t from '$words';

  let { program, week, first, weightKg, onedit, onadd }: {
    program: Program;
    /** this week as it was planned and done */
    week: TrainWeek;
    /** the first day there was a plan */
    first: string;
    weightKg: number;
    onedit: (s: Session) => void;
    /** a new session on this weekday, every week */
    onadd: (weekday: number) => void;
  } = $props();

  type Item = TrainWeek['days'][number]['items'][number];
  const rows = $derived(boardDays(week, program.sessions, first));
  const ahead = (date: string) => date > view.today;
  const titles = (items: Item[]) => items.map((i) => sessionTitle(i.session)).join(', ');
  const minutes = (items: Item[]) => items.reduce((a, i) => a + i.session.minutes, 0);
  // a plan keeps no exercises: they are the program's, for as long as it has the session
  const exercises = (key: string) => program.sessions.find((s) => s.key === key)?.exercises ?? [];
  // the sessions edited on their own: cardio after a lift goes with it
  const groups = (own: Session[]) => own.filter((s) => !own.some((x) => afterKey(x.key) === s.key)).map((s) => own.filter((x) => x === s || x.key === afterKey(s.key)).map((session): Item => ({ session })));
  const factsOf = ({ session: s, status }: Item) => [status === 'skipped' && t.train.skipped, sessionTitle(s) !== t.train.types[s.type] && t.train.types[s.type], t.train.burns(num(Math.round(sessionKcal(s, weightKg))))];

  // ----- one line open at a time, today's at first -----
  let picked = $state<number | null>(untrack(() => weekdayOf(view.today)));
  let moving = $state(false);
  $effect(() => { const d = weekdayOf(view.today); untrack(() => { picked = d; moving = false; }); });
  let box = $state<HTMLElement>();
  /** a change, and everything on the page it moves slides there; the row touched stays under the finger */
  const flow = (change: () => void, d?: number) => glide(box!.closest('section')!, change, d === undefined ? undefined : `row-${d}`);
  const toggle = (d: number) => void flow(() => { picked = picked === d ? null : d; moving = false; }, d);

  // ----- done -----
  function mark(date: string, items: Item[]) {
    const left = items.filter((i) => i.status !== 'done');
    if (!left.length) {
      const was = items.map((i) => $state.snapshot(db.get('slog', ids.slog(date, i.session.key))) as SessionLog | undefined).filter((l) => !!l);
      for (const l of was) clearSessionLog(date, l.sessionKey);
      // the plan shows its own again; an activity is gone from the day, so it can be brought back
      if (items.some((i) => i.extra)) undoToast(t.train.removed, Object.assign(() => was.forEach(logSession), { of: 'slog' }));
    }
    for (const { session } of left) logSession({ date, sessionKey: session.key, status: 'done' });
  }

  // ----- another day -----
  function move(from: number, to: number) {
    const what = program.sessions.find((s) => s.weekday === from)!, both = program.sessions.some((s) => s.weekday === to), day = t.train.weekdays;
    try {
      const undo = changeProgram({ name: program.name, sessions: swapDays($state.snapshot(program.sessions) as Session[], from, to) });
      undoToast(both ? t.train.swapped(day[from], day[to]) : t.train.moved(sessionTitle(what), day[to]), () => void flow(undo));
      // it opens where it went; a day that kept its own says there from when
      if (rows.find((r) => r.d === to)!.later || (picked === from && from !== weekdayOf(view.today))) picked = to;
    } catch { toast(t.train.tooLarge); }
    moving = false;
  }

  const HOLD = 320, SLACK = 8;
  let held = $state<{ from: number; over: number; dy: number } | null>(null);
  let landed = $state(-1); // the day it was put down on: the card under it goes there, not where it came from
  let press: { d: number; x: number; y: number; at: number } | null = null; // `at` on the page, so a scroll does not move it
  let places: { d: number; top: number; bottom: number }[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  let finger = 0, carried = false;
  function down(e: PointerEvent, d: number, now = false) {
    if (!e.isPrimary) return; // a second finger: one hand carries one day
    carried = false;
    if (e.button || (e.target as Element).closest('[data-still]')) return;
    press = { d, x: e.clientX, y: e.clientY, at: e.clientY + scrollY };
    finger = e.clientY;
    clearTimeout(timer);
    if (now) lift(); else timer = setTimeout(lift, HOLD);
  }
  function lift() {
    if (!press) return;
    places = [...box!.children].map((el, i) => { const r = el.getBoundingClientRect(); return { d: rows[i].d, top: r.top + scrollY, bottom: r.bottom + scrollY }; });
    held = { from: press.d, over: press.d, dy: 0 };
    landed = -1;
    carried = true;
    haptic('firm');
    requestAnimationFrame(edge);
  }
  function carry(e: PointerEvent) {
    if (!press || !e.isPrimary) return;
    finger = e.clientY;
    if (held) follow();
    else if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > SLACK) letGo(); // it was a scroll
  }
  function follow() {
    const dy = finger + scrollY - press!.at, middle = places.find((p) => p.d === held!.from)!.top + 26 + dy;
    const over = (places.find((p) => middle < p.bottom) ?? places.at(-1)!).d;
    if (over !== held!.over) haptic('tick');
    held = { ...held!, dy, over };
  }
  // near the top or the bottom the page comes along
  function edge() {
    if (!held) return;
    const by = finger < 110 ? -7 : finger > innerHeight - 120 ? 7 : 0;
    if (by) { scrollBy(0, by); follow(); }
    requestAnimationFrame(edge);
  }
  function letGo(drop = false) {
    clearTimeout(timer);
    press = null;
    if (!held) return;
    const { from, over } = held;
    setTimeout(() => (carried = false)); // after the click this ends with, where there is one
    if (drop) haptic('soft');
    void flow(() => { held = null; landed = drop ? over : from; if (drop && over !== from) move(from, over); });
  }
  $effect(() => () => clearTimeout(timer));
  const topOf = (d: number) => places.find((p) => p.d === d)?.top ?? 0;
  // the one carried follows the finger; the day it is over gives up its place
  const shift = (d: number) => (!held ? 0 : d === held.from ? held.dy : d === held.over ? topOf(held.from) - topOf(d) : 0);
</script>

<!-- a mouse that carries must not select the words it passes -->
<svelte:document onselectstart={(e) => { if (press) e.preventDefault(); }} />
<svelte:window onpointermove={carry} onpointerup={(e) => { if (e.isPrimary) letGo(true); }} onpointercancel={(e) => { if (e.isPrimary) letGo(); }} />

{#snippet detail(item: Item, date: string)}
  <p class="text-callout text-ink-2 -mt-2 pb-2"><Facts facts={factsOf(item)} /></p>
  {#each exercises(item.session.key) as e, i (i)}
    <p class="border-line text-callout flex min-h-9 items-center justify-between gap-3 border-t"><span class="min-w-0 truncate">{LIBRARY[e.exerciseId]?.name ?? e.exerciseId}</span><span class="text-ink-2 num flex-none">{t.train.short(num(e.sets), num(e.repsMin), num(e.repsMax))}</span></p>
  {/each}
  {#if item.extra && date === view.today}<p class="text-caption text-ink-3 pb-2">{t.train.onlyToday}</p>{/if}
{/snippet}
<!-- a session of the program is edited and moved from its day, for every week -->
{#snippet change(s: Session, first: boolean, d: number)}
  <div class="flex gap-2 pt-1 pb-3" data-still>
    <Button size="sm" onclick={() => onedit(s)} data-testid="train-session">{t.train.editSession}</Button>
    {#if first}<Button size="sm" aria-expanded={moving} onclick={() => void flow(() => (moving = !moving))} data-testid="train-move">{t.train.move}</Button>{/if}
  </div>
  {#if moving && first}<div class="pb-3" data-still><DayPicker value={d} onpick={(to) => { void flow(() => move(d, to)); void tick().then(() => box?.querySelector<HTMLElement>(`[data-testid="train-day-${to}"]`)?.focus({ preventScroll: true })); }} label={t.train.moveTo(sessionTitle(s))} testid="train-move-to" /></div>{/if}
{/snippet}

<ol bind:this={box} class="select-none [-webkit-touch-callout:none]" aria-label={t.train.week} data-testid="train-board" oncontextmenu={(e) => { if (carried) e.preventDefault(); }} onclickcapture={(e) => { if (carried) { e.preventDefault(); e.stopPropagation(); } }} {@attach grip(() => !!held)}>
  {#each rows as { d, date, items, own, before, later }, i (d)}
    {@const open = picked === d}
    {@const now = date === view.today}
    {@const lifted = held?.from === d}
    {@const done = items.length > 0 && items.every((x) => x.status === 'done')}
    {@const mine = own.length > 0 && !later}
    <li class="rise relative flex gap-3 {held ? '' : 'bg-canvas'} {lifted ? 'z-20' : held?.over === d || landed === d ? 'z-10' : ''}" style="--i: {i + 2}" data-glide="row-{d}">
      <div class="flex h-13 w-12 flex-none flex-col items-center justify-center" aria-hidden="true">
        <span class="text-caption leading-none {now ? 'text-ink font-medium' : 'text-ink-3'}">{t.train.weekdaysShort[d]}</span>
        <span class="text-callout num mt-1 leading-none {now ? 'text-ink font-medium' : 'text-ink-2'}">{Number(date.slice(8))}</span>
      </div>
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div class="what relative min-w-0 flex-1" class:lifted class:landed={landed === d} style:translate="0 {shift(d)}px" style:transition={held && !lifted ? undefined : 'none'} data-glide={later ? `kept-${d}` : (own[0]?.key ?? `rest-${d}`)} onpointerdown={(e) => { if (mine) down(e, d); }}>
        <i class="paper" aria-hidden="true"></i>
        {#each open && items.length ? items.map((x) => [x]) : [items] as line, k (k)}
          <div class="relative flex min-h-13 items-center">
            <button type="button" class="flex min-h-13 min-w-0 flex-1 items-center gap-3 text-left {held ? '' : 'active:opacity-60'}" aria-expanded={open} aria-label={`${now ? t.train.dayToday(t.train.weekdays[d]) : t.train.weekdays[d]}, ${titles(line) || t.train.rest}${done ? `, ${t.train.done}` : ''}`} onclick={() => toggle(d)} data-testid={k ? undefined : `train-day-${d}`} data-state={done ? 'done' : items.length ? 'planned' : 'rest'}>
              {#if line.length}
                <span class="min-w-0 flex-1 truncate {before ? 'text-ink-2' : 'font-medium'}">{titles(line)}</span>
                <span class="text-callout text-ink-2 num flex-none">{t.after.minN(num(minutes(line)))}</span>
              {:else}<span class="text-ink-3 flex-1">{t.train.rest}</span>{/if}
            </button>
            {#if !line.length}
              {#if !open}<button type="button" class="press text-ink-3 -mr-2 grid size-11 flex-none place-items-center" aria-label={t.train.addOn(t.train.weekdays[d])} onclick={() => (ahead(date) ? onadd(d) : toggle(d))} data-testid="train-plus-{d}"><Plus size={20} strokeWidth={2} aria-hidden="true" /></button>{/if}
            {:else if ahead(date)}
              <!-- not a day to tick yet: something to take it by -->
              <span class="text-ink-3 -mr-2 grid size-11 flex-none touch-none place-items-center" onpointerdown={(e) => { e.stopPropagation(); down(e, d, true); }} aria-hidden="true" data-testid="train-grip-{d}"><GripVertical size={20} strokeWidth={2} /></span>
            {:else if !before}
              <span class="-mr-2 flex-none" data-still data-ticks={line.map((x) => x.session.key).join(' ')}><Tick done={line.every((x) => x.status === 'done')} label="{titles(line)}, {t.train.done}" onclick={() => mark(date, line)} testid={open ? 'train-session-done' : `train-done-${d}`} /></span>
            {/if}
          </div>
          {#if open && line.length}
            <div class="transition-opacity duration-[var(--d-fade)]" class:opacity-0={lifted || held?.over === d}>
              {@render detail(line[0], date)}
              {#if mine && !before && groups(own).some(([g]) => g.session === own[k])}{@render change(own[k], !k, d)}{/if}
            </div>
          {/if}
        {/each}
        {#if open && (later || before)}
          <div class="transition-opacity duration-[var(--d-fade)]" class:opacity-0={lifted || held?.over === d}>
            {#each own.length ? groups(own) : [[]] as g, k (k)}
              <p class="text-callout text-ink-2 pb-2 {items.length && !k ? 'border-line border-t pt-3' : ''}" data-testid="train-later">{t.train.fromNext(t.train.weekdays[d], before ? '' : g.length ? `${titles(g)}, ${t.after.minN(num(minutes(g)))}` : t.train.rest)}</p>
              {#if g.length}{@render change(g[0].session as Session, !k, d)}{/if}
            {/each}
          </div>
        {/if}
        {#if open && !items.length}
          <div class="flex flex-wrap gap-2 pb-3 transition-opacity duration-[var(--d-fade)]" class:opacity-0={lifted || held?.over === d}>
            {#if !ahead(date)}<Button size="sm" onclick={() => (cards.activity = date)} data-testid="train-activity">{t.train.activity}</Button>{/if}
            {#if !own.length}<Button size="sm" onclick={() => onadd(d)} data-testid="train-rest-add">{t.train.addSession}</Button>{/if}
          </div>
        {/if}
      </div>
    </li>
  {/each}
</ol>

<style>
  .what { transition: translate var(--d-settle) var(--ease-out); }
  /* what is carried is a card for as long as it is */
  .paper { position: absolute; inset: 0 -12px auto -14px; height: 52px; border-radius: var(--r-md); background: var(--surface); box-shadow: var(--float); opacity: 0; scale: 0.97 0.9; }
  .lifted .paper { opacity: 1; scale: 1; transition: opacity var(--d-fade), scale var(--d-settle) var(--ease-land); }
  .landed .paper { animation: down var(--d-settle) var(--ease-out); }
  @keyframes down { from { opacity: 1; scale: 1; } }
</style>
