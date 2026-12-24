<!-- A meal held down on the day, lifted off the page: its plate, and what people do to a meal most. One tap does it and the
     card leaves; the toast has the way back. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import CalendarDays from '@lucide/svelte/icons/calendar-days';
  import Repeat from '@lucide/svelte/icons/repeat-2';
  import Trash from '@lucide/svelte/icons/trash-2';
  import Act from '$ui/Act.svelte';
  import Count from '$ui/Count.svelte';
  import DaySelect from '$ui/DaySelect.svelte';
  import Floating from '$ui/Floating.svelte';
  import FoodMark from '$ui/FoodMark.svelte';
  import Plate from '$ui/Plate.svelte';
  import Segmented from '$ui/Segmented.svelte';
  import { cards } from '$ui/cards.svelte';
  import { dayName } from '$ui/day-name';
  import { dur, haptic } from '$ui/haptics';
  import { toss } from '$ui/toss';
  import { undoToast } from '$ui/toast.svelte';
  import { view } from '$ui/view.svelte';
  import { db } from '$data/store.svelte';
  import { reads } from '$data/reads.svelte';
  import { deleteMeal, logAgain, saveMeal } from '$data/actions';
  import { photoOf, times, titleOf, totals } from '$core/day';
  import { atTime, stampOn, timeOf } from '$core/dates';
  import * as t from '$words';
  import type { Meal } from '$core/records';
  import Thumb from './Thumb.svelte';
  import { PARTS } from './items';

  let meal = $state.raw<Meal | null>(null), as = $state.raw<Meal | null>(null) /* it was when lifted: every portion is one of that */, part = $state<string>('all'), plate = $state<HTMLElement>();
  $effect(() => {
    const id = cards.lift;
    untrack(() => {
      const m = id && db.get('meal', id);
      if (!m) return void (cards.lift = null);
      meal = as = $state.snapshot(m) as Meal;
      part = PARTS.find(([, k]) => Math.abs(k - (m.part ?? 1)) < 0.01)?.[0] ?? '';
    });
  });
  const pic = $derived(cards.lift && meal ? photoOf(cards.lift, meal) : undefined);

  function done(text: string, undo: () => void) { cards.lift = null; undoToast(text, undo); }
  function again() {
    const id = logAgain(cards.lift!, meal!, view.today, stampOn(view.today));
    haptic();
    reads.fresh = id;
    view.date = view.today;
    void toss(plate, () => document.querySelector(`[data-pic="${id}"]`));
    done(t.add.logged(titleOf(meal!)), () => { deleteMeal(id); });
  }
  /** the number counts to what was eaten, then the card goes */
  function eat(to: string) {
    const id = cards.lift!, was = as!, k = PARTS.find(([p]) => p === to)![1], by = k / (was.part ?? 1), { part: _p, ...rest } = was;
    meal = by === 1 ? was : { ...rest, items: was.items.map((i) => times(i, by)), ...(k === 1 ? {} : { part: k }) };
    saveMeal(meal, id);
    undoToast(t.toast.changesSaved, () => { saveMeal(was, id); });
    setTimeout(() => { if (cards.lift === id) cards.lift = null; }, dur('--d-count') + 150);
  }
  function move(date: string) {
    const id = cards.lift!, was = meal!;
    if (date === was.date) return;
    saveMeal({ ...was, date, at: atTime(date, timeOf(was.at)) }, id);
    done(t.meal.movedTo(dayName(date)), () => { saveMeal(was, id); });
  }
</script>

<Floating bind:open={() => cards.lift !== null, (v) => { if (!v) cards.lift = null; }} title={meal ? titleOf(meal) : t.meal.title} bare testid="lift-card">
  {#if meal}
    <div class="flex flex-col items-center px-6 pt-7 pb-6">
      <div class="short:size-28 relative size-36 flex-none rounded-full" bind:this={plate}>
        <Plate><FoodMark items={meal.items} title={meal.title} mark={meal.mark} size={64} /></Plate>
        {#if pic}<Thumb id={pic} class="absolute inset-0 size-full rounded-full" />{/if}
      </div>
      <h2 class="text-heading mt-4 line-clamp-2 text-center break-words">{titleOf(meal) || t.source.manual}</h2>
      <p class="text-body num text-ink-2 mt-1"><Count value={Math.round(totals(meal.items).kcal)} /> {t.after.kcal}</p>
      {#if meal.method !== 'supplement'}<div class="mt-3 w-full"><Segmented bind:value={part} label={t.meal.howMuch} options={PARTS.map(([value]) => ({ value: value as string, label: t.meal.parts[value] }))} onchange={eat} /></div>{/if}
      <div class="mt-4 grid w-full grid-cols-3 gap-1">
        <Act label={t.meal.again} long={t.add.again(titleOf(meal))} onclick={again} testid="lift-again"><Repeat size={21} strokeWidth={2} /></Act>
        <Act label={t.meal.otherDay}>{#snippet over()}<DaySelect value={meal!.date} onpick={move} testid="lift-day" />{/snippet}<CalendarDays size={21} strokeWidth={2} /></Act>
        <Act label={t.meal.delete} long={t.meal.deleteLong} danger onclick={() => { haptic('firm'); done(t.toast.mealDeleted, deleteMeal(cards.lift!)); }} testid="lift-delete"><Trash size={21} strokeWidth={2} /></Act>
      </div>
    </div>
  {/if}
</Floating>
