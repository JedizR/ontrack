// Stored in kg and cm; shown and typed in the user's units (docs/ARCHITECTURE.md). Conversions are exact definitions.
import { num } from './format';
import * as t from '$words';

export type Units = 'metric' | 'imperial';
const KG_PER_LB = 0.45359237;
const CM_PER_IN = 2.54;
const IN_PER_FT = 12;

/** A US cup, the volume the food table weighs its "1 cup" portion at: millilitres to grams for a drink. */
export const ML_PER_CUP = 236.6;

export const kgToLb = (kg: number) => kg / KG_PER_LB;
export const lbToKg = (lb: number) => lb * KG_PER_LB;
export const ftInToCm = (ft: number, inches: number) => (ft * IN_PER_FT + inches) * CM_PER_IN;
/** whole inches, for a ruler */
export const cmToIn = (cm: number) => Math.round(cm / CM_PER_IN);
export function cmToFtIn(cm: number) {
  const total = Math.round(cm / CM_PER_IN);
  return { ft: Math.floor(total / IN_PER_FT), inches: total % IN_PER_FT };
}

/** A weight in the user's units, "72.5 kg" or "159.8 lb". */
export const weightText = (kg: number, u: Units, decimals = 1) =>
  u === 'metric' ? `${num(kg, decimals)} ${t.after.kg}` : `${num(kgToLb(kg), decimals)} ${t.after.lb}`;
/** How far a weight is from another as the two are shown, "0.4 kg"; null when they read the same. */
export function weightGap(kg: number, than: number, u: Units) {
  const shown = (k: number) => Math.round((u === 'metric' ? k : kgToLb(k)) * 10), d = shown(kg) - shown(than);
  return d ? { less: d < 0, text: `${num(Math.abs(d) / 10, 1)} ${u === 'metric' ? t.after.kg : t.after.lb}` } : null;
}
/** So far from the last weigh-in that it was more likely mistyped: past a twentieth of it, and a hundredth more a week since. */
export const oddWeight = (kg: number, than: number, days: number) => Math.abs(kg - than) > than * (0.05 + days / 700);
/** A height in the user's units, "175 cm" or "5 ft 9 in". */
export function heightText(cm: number, u: Units) {
  if (u === 'metric') return `${num(cm, 0)} ${t.after.cm}`;
  const { ft, inches } = cmToFtIn(cm);
  return t.units.ftIn(String(ft), String(inches));
}

/** A height in whole inches as it is written, 5'9", and read back from 5'9, "5 9" or 69; a small number alone is feet. */
export const feet = (inches: number) => `${Math.floor(inches / IN_PER_FT)}'${inches % IN_PER_FT}"`;
export function readFeet(text: string) {
  const [a, b] = text.match(/\d+/g)?.map(Number) ?? [];
  return a === undefined ? NaN : b === undefined && a > 8 ? a : a * IN_PER_FT + (b ?? 0);
}
