// F6: one weigh-in a day, on a ruler in the user's units that starts at the last weigh-in. Logging again replaces that
// day's value. What it says is how far it is from the one before, while the ruler moves and once it is kept.
import { dayName } from '$ui/day-name';
import { undoToast } from '$ui/toast.svelte';
import { toss } from '$ui/toss';
import { haptic } from '$ui/haptics';
import { db } from '$data/store.svelte';
import { picker } from '$ui/picker.svelte';
import { logWeight } from '$data/actions';
import { daysBetween } from '$core/dates';
import { kgToLb, lbToKg, oddWeight, weightGap, weightText } from '$core/units';
import * as t from '$words';
import { LIMITS, START, weightRange } from '$core/draft';

export async function weighIn(date: string) {
  const units = db.get('profile', 'profile')?.units ?? 'metric';
  const metric = units === 'metric';
  const all = db.live('weight').map((r) => r.data).filter((w) => w.date <= date).sort((a, b) => a.date.localeCompare(b.date));
  const last = all.at(-1), before = all.filter((w) => w.date < date).at(-1);
  const { min, max } = weightRange(units);
  const kgOf = (v: number) => (metric ? v : lbToKg(v));
  const shown = Math.round((metric ? (last?.kg ?? START.weightKg) : kgToLb(last?.kg ?? START.weightKg)) * 10) / 10;
  /** "0.4 kg less than Monday" */
  const against = (kg: number, than = before) => {
    if (!than) return null;
    const gap = weightGap(kg, than.kg, units), day = dayName(than.date);
    return gap ? t.weigh[gap.less ? 'less' : 'more'](gap.text, day) : t.weigh.same(day);
  };
  const v = await picker.ask({
    title: t.weigh.title,
    value: Math.min(max, Math.max(min, shown)),
    min,
    max,
    decimals: 1,
    unit: metric ? t.after.kg : t.after.lb,
    hint: (v) => against(kgOf(v)) ?? t.weigh.hint,
    saveLabel: (v) => t.weigh.save(weightText(kgOf(v), units)),
    odd: (v) => {
      const kg = kgOf(v), than = before ?? last;
      return than && oddWeight(kg, than.kg, daysBetween(than.date, date)) ? { ask: t.weigh.odd(against(kg, than)!), yes: t.weigh.sure(weightText(kg, units)) } : null;
    },
    range: () => t.body.weightRange(weightText(LIMITS.weightKg[0], units, 0), weightText(LIMITS.weightKg[1], units, 0)),
  });
  if (v === null) return;
  const kg = Math.round(kgOf(v) * 100) / 100;
  haptic('done');
  void toss(document.querySelector('[data-testid="picker-ruler"] label'), () => document.querySelector('[data-testid="weigh"] [data-land]'));
  const undo = logWeight(date, kg);
  undoToast(against(kg) ?? t.weigh.saved(weightText(kg, units)), undo);
}
