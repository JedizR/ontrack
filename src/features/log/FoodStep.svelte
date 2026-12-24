<!-- One food of a meal: how much of it there was, on a ruler; what else it may be; its own numbers. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import Repeat from '@lucide/svelte/icons/repeat-2';
  import Trash from '@lucide/svelte/icons/trash-2';
  import Button from '$ui/Button.svelte';
  import Chip from '$ui/Chip.svelte';
  import Count from '$ui/Count.svelte';
  import Disclosure from '$ui/Disclosure.svelte';
  import Facts from '$ui/Facts.svelte';
  import Ruler from '$ui/Ruler.svelte';
  import Stepper from '$ui/Stepper.svelte';
  import { dot } from '$ui/dot';
  import { haptic } from '$ui/haptics';
  import { forgetFood } from '$data/actions';
  import { mealSource } from '$core/day';
  import { foodKey, itemFor, loadFoods, type Food } from '$core/tables/foods';
  import { num } from '$core/format';
  import * as t from '$words';
  import type { MealItem } from '$core/records';
  import { PORTIONS, differ, lineWithMine, scaled, type Line } from './items';

  let { line = $bindable(), whole, onreplace, onremove }: { line: Line; /** how much of the whole meal was eaten */ whole: number; onreplace: () => void; onremove: () => void } = $props();

  const now = $derived(scaled(line, whole));
  const fine = untrack(() => (now.grams ?? 100) < 40);   // a spoon of oil goes gram by gram; it stays as it began, or the line would change under the finger
  let food = $state.raw<Food>();
  const find = async (id: string) => (await loadFoods().catch(() => [])).find((f) => f.id === id);
  $effect(() => { const id = now.foodId; if (!id) return void (food = undefined); void find(id).then((f) => { if (now.foodId === id) food = f; }); });

  type Nutrient = 'kcal' | 'protein' | 'carbs' | 'fat';
  const NUTRIENTS: [Nutrient, number, string, string][] = [['kcal', 10, t.after.kcal, t.quick.calories], ['protein', 0.5, t.after.g, t.quick.protein], ['carbs', 0.5, t.after.g, t.quick.carbs], ['fat', 0.5, t.after.g, t.quick.fat]];
  const weigh = (g: number) => { if (line.base.grams) line.factor = g / line.base.grams / whole; };
  /** the food becomes this person's numbers as it is eaten now; what the table or the reader said is kept to go back to */
  function correct(key: Nutrient, v: number) {
    if (now[key] === v) return;
    line = { base: { ...now, [key]: v, ...(now.grams ? { source: 'yours' } : {}) }, factor: 1 / whole, original: line.original ?? (line.base.source === 'yours' ? undefined : line.base), corrected: true };
  }
  async function useDefault() {
    const l = line, was = now;
    let def: MealItem | undefined = l.original;
    if (!def && was.foodId) { const f = await find(was.foodId); if (f) def = itemFor(f, was.grams ?? f.portions[0].grams); }
    if (!def || line !== l) return; // the table is not here, or the food moved on: nothing is forgotten
    haptic();
    forgetFood(foodKey(was));
    line = { base: def, factor: (def.grams && was.grams ? was.grams / def.grams : 1) / whole };
  }
  /** one of the reader's other guesses, at the same grams */
  async function swap(foodId: string) {
    const f = await find(foodId);
    if (!f) return;
    haptic();
    line = { ...lineWithMine({ ...itemFor(f, now.grams ?? 100), confidence: 'high' }), factor: 1 / whole };
  }
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
</script>

<p class="text-subhead num"><Count value={now.kcal} /> <span class="text-callout text-ink-3 font-normal">{t.after.kcal}</span></p>
<p class="text-callout text-ink-2 mt-0.5"><Facts facts={[t.after.proteinN(num(now.protein)), t.after.carbsN(num(now.carbs)), t.after.fatN(num(now.fat)), t.source[mealSource([now])]]} /></p>

<div class="mt-4">
  {#if line.base.grams}
    <Ruler bind:value={() => now.grams ?? 0, weigh} min={fine ? 1 : 5} max={5000} step={fine ? 1 : 5} unit={t.after.g} label={t.after.grams} testid="item-grams" />
    <div class="no-scrollbar -mx-6 mt-1 flex min-h-11 overflow-x-auto px-3" role="group" aria-label={t.search.portion} {@attach dot()}>
      {#if food}{#each food.portions as p (p.label)}<Chip selected={now.grams === Math.round(p.grams)} onclick={() => weigh(Math.round(p.grams))}>{p.label}</Chip>{/each}
      {:else if !now.foodId}{#each PORTIONS as [key, f] (key)}<Chip selected={line.factor === f} onclick={() => (line.factor = f)}>{t.meal.portions[key]}</Chip>{/each}{/if}
    </div>
  {:else}<Ruler bind:value={() => now.kcal, (v) => correct('kcal', v)} min={0} max={5000} step={10} unit={t.after.kcal} label={t.quick.calories} testid="item-kcal" />{/if}
</div>

{#if line.alts?.length}
  {@const parts = differ([line.base.name, ...line.alts.map((a) => a.name)])}
  <div class="mt-4" data-testid="meal-alts"><p class="text-callout text-ink-2">{t.review.couldBe(parts[0])}</p><div class="mt-2 flex flex-wrap gap-2">{#each line.alts as a, k (a.foodId)}<Chip onclick={() => swap(a.foodId)}>{cap(parts[k + 1])}</Chip>{/each}</div></div>
{/if}

<Disclosure title={t.meal.numbers} class="mt-3" testid="item-correct-open">
  <div class="flex flex-col gap-1" data-testid="item-correct">
    {#each NUTRIENTS as [key, step, unit, label] (key)}<div class="flex flex-wrap items-center gap-x-3"><span class="text-body">{label}</span><div class="ml-auto"><Stepper bind:value={() => now[key], (v) => correct(key, v ?? 0)} {step} min={0} max={10000} {unit} {label} testid="correct-{key}" column /></div></div>{/each}
    {#if now.grams}<p class="text-caption text-ink-2 mt-1">{t.meal.remembered}</p>{/if}
  </div>
</Disclosure>
{#if now.source === 'yours' && (line.original || now.foodId)}<Button variant="plain" class="-ml-5" onclick={useDefault} data-testid="item-default">{t.meal.useDefault}</Button>{/if}
<div class="mt-2 flex flex-wrap gap-2">
  <Button size="sm" onclick={onreplace} data-testid="item-replace"><Repeat size={16} strokeWidth={2} aria-hidden="true" />{t.meal.replace}</Button>
  <Button size="sm" variant="danger" onclick={onremove} data-testid="item-remove"><Trash size={16} strokeWidth={2} aria-hidden="true" />{t.meal.remove}</Button>
</div>
