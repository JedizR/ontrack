<!-- Shared meals, one at a time: the photo, who and when, and that meal's own nutrition. Yours can stop being shared here. -->
<script lang="ts">
  import X from '@lucide/svelte/icons/x';
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import Floating from '$ui/Floating.svelte';
  import Button from '$ui/Button.svelte';
  import Facts from '$ui/Facts.svelte';
  import { undoToast } from '$ui/toast.svelte';
  import { shareMeal, unshareMeal } from '$data/actions';
  import { me, whoOf } from '$data/friends.svelte';
  import type { SharedMeal } from '$data/backend/types';
  import { addDays, localDayOf, shortDate, timeOf, today } from '$core/dates';
  import { num } from '$core/format';
  import * as t from '$words';
  import Avatar from './Avatar.svelte';
  import Photo from './Photo.svelte';

  let { meals = $bindable() }: { meals: SharedMeal[] | null } = $props();

  let i = $state(0);
  $effect(() => { if (!meals) i = 0; });
  const m = $derived(meals?.[i]);
  const who = $derived(m && whoOf(m.owner));

  function when(iso: string) {
    const day = localDayOf(iso), time = timeOf(iso), now = today();
    return day === now ? t.social.today(time) : day === addDays(now, -1) ? t.social.yesterday(time) : t.social.on(shortDate(day), time);
  }
  function unshare() {
    if (!m) return;
    const { mealId, lat, lng } = m;
    unshareMeal(mealId);
    undoToast(t.social.unshared, () => { shareMeal(mealId, { lat, lng }); });
    meals = null;
  }
  const icon = 'press active:bg-surface-2 disabled:text-ink-3 grid size-11 place-items-center rounded-full disabled:opacity-40';
</script>

<Floating bind:open={() => !!meals, (v) => { if (!v) meals = null; }} title={m?.title || t.social.sharedMeal} bare testid="pin-card">
  {#if m && who}
    <div class="relative p-2.5 pb-0">
      {#key m.mealId}<Photo meal={m} alt={m.title} coming={t.social.photoComing} class="aspect-[4/3] w-full rounded-lg" />{/key}
      <button type="button" class="press text-snow absolute top-4.5 right-4.5 grid size-11 place-items-center rounded-full bg-black/40" aria-label={t.sheet.close} onclick={() => (meals = null)} data-testid="card-close"><X size={22} strokeWidth={2} /></button>
    </div>
    <div class="px-5 pt-4 pb-5">
      <div class="flex items-center gap-3" data-testid="pin-who">
        <Avatar name={who.initial} path={who.path} local={who.local} />
        <div class="min-w-0 flex-1"><p class="text-body truncate font-medium">{who.name}</p><p class="text-callout text-ink-2 num">{when(m.takenAt)}</p></div>
        {#if meals && meals.length > 1}
          <button type="button" class={icon} aria-label={t.social.previous} disabled={i === 0} onclick={() => i--} data-testid="pin-previous"><ChevronLeft size={22} strokeWidth={2} /></button>
          <span class="text-callout text-ink-2 num" data-testid="pin-page">{t.social.page(num(i + 1), num(meals.length))}</span>
          <button type="button" class={icon} aria-label={t.social.next} disabled={i === meals.length - 1} onclick={() => i++} data-testid="pin-next"><ChevronRight size={22} strokeWidth={2} /></button>
        {/if}
      </div>
      <h2 class="text-heading mt-4">{m.title || t.social.sharedMeal}</h2>
      <p class="text-callout text-ink-2 mt-1" data-testid="pin-nutrition"><Facts facts={[t.after.kcalN(num(Math.round(m.kcal))), t.after.proteinN(num(m.protein)), t.after.carbsN(num(m.carbs)), t.after.fatN(num(m.fat))]} /></p>
      {#if m.owner === me()}<Button full class="mt-5" onclick={unshare} data-testid="pin-unshare">{t.social.unshare}</Button>{/if}
    </div>
  {/if}
</Floating>
