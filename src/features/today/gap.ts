// What to eat for the protein still missing: the coach picks three of the foods that fit, those eaten most often first. A
// chunk of its own, because most mornings never need it.
import { askCoach } from '$data/coach';
import { gapCandidates, gapFacts } from '$core/coach-facts';
import { recentFoods } from '$core/day';
import type { Food } from '$core/tables/foods';
import type { Meal } from '$core/records';

export function gapAsk({ foods, meals, kcalLeft, proteinLeft, date }: { foods: Food[]; meals: Meal[]; kcalLeft: number; proteinLeft: number; date: string }) {
  const times = new Map<string, number>();
  for (const m of meals) for (const it of m.items) if (it.foodId) times.set(it.foodId, (times.get(it.foodId) ?? 0) + 1);
  const candidates = gapCandidates({ foods, recent: recentFoods(meals, 40), kcalLeft }).sort((a, b) => (times.get(b.id) ?? 0) - (times.get(a.id) ?? 0));
  if (candidates.length < 3) return null;
  return { key: `${date}:${Math.round(proteinLeft / 10)}:${candidates.map((c) => c.id).join()}`, ask: () => askCoach({ kind: 'gap', facts: gapFacts({ kcalLeft, proteinLeft }), localDate: date, candidates }) };
}
