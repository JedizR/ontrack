// Editing a meal's items on its card: each line keeps the item as it came and a factor,
// so grams, portion chips and the stepper scale calories and macros from the original numbers, never compounding.
import { db } from '$data/store.svelte';
import { times } from '$core/day';
import { foodKey, withMine } from '$core/tables/foods';
import type { MealItem } from '$core/records';

/** `original`: the item as the table or the model gave it, before the user's own numbers (F15), so they can be undone.
 * `corrected`: the user changed its numbers here, so saving remembers them. */
/** `alts`: what the AI thinks it may also be, offered as one tap swaps until the line is changed by hand */
export type Line = { base: MealItem; factor: number; original?: MealItem; corrected?: true; alts?: { foodId: string; name: string; kcal: number }[] };
export const lineOf = (base: MealItem): Line => ({ base, factor: 1 });
/** A new item's line with the user's remembered numbers for its food, when there are any (F15). */
export function lineWithMine(item: MealItem): Line {
  const mine = item.grams ? db.get('food', foodKey(item)) : undefined;
  return mine ? { base: withMine(item, mine.per100), factor: 1, original: item } : lineOf(item);
}

/** `whole`: how much of the whole meal, on top of the line's own factor */
export const scaled = ({ base, factor }: Line, whole = 1): MealItem => times(base, factor * whole);

/** How much of the plate was eaten: a third, half, all, double. */
export const PARTS = [['third', 1 / 3], ['half', 0.5], ['all', 1], ['double', 2]] as const;
/** What a meal keeps after `by` of it: how much of the plate as it was read, for reading it again. "All" is always the meal as
 *  it is now: foods are kept in whole numbers, so half and back would come out a kcal off. */
export const partOf = (m: { part?: number }, by: number) => (by === 1 && !m.part ? {} : { part: Math.min(1000, Math.max(0.001, (m.part ?? 1) * by)) });

/** Half, Same, One and a half, Double. */
export const PORTIONS = [['half', 0.5], ['same', 1], ['more', 1.5], ['double', 2]] as const;

/** what tells dish names apart, the words left once the words they all start and end with are taken off ("Pad kra
 * pao crispy pork with rice", "Pad kra pao tofu with rice" give "crispy pork" and "tofu"); a whole name when nothing
 * would be left. For the Review's alternatives, so a chip says only what would change. */
export function differ(names: string[]): string[] {
  const words = names.map((n) => n.split(' '));
  const short = Math.min(...words.map((w) => w.length));
  const same = (pick: (w: string[]) => string) => words.every((w) => pick(w).toLowerCase() === pick(words[0]).toLowerCase());
  let i = 0;
  while (i < short && same((w) => w[i])) i++;
  let j = 0;
  while (j < short - i && same((w) => w[w.length - 1 - j])) j++;
  return words.map((w, k) => w.slice(i, w.length - j).join(' ') || names[k]);
}
