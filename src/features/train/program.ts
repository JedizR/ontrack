import { eeeByWeekday, U } from '$core/engine';
import type { Program, Session } from '$core/records';
import { changeProgram } from '$data/actions';
import { toast, undoToast } from '$ui/toast.svelte';
import * as t from '$words';

/** What a program adds to an average day, said wherever one is about to change. */
export const perDay = (sessions: Session[], weightKg: number) => Math.round(eeeByWeekday(sessions, weightKg).reduce((a, b) => a + b, 0) / U.daysPerWeek);
/** A ready program's sessions under keys of their own: its "a" on Monday is not the "a" of the program before it, ticked today. */
export const freshKeys = (sessions: Session[]) => sessions.map((s) => ({ ...s, key: crypto.randomUUID().slice(0, 8) }));
/** The week becomes this one, with its undo. False when it is larger than a record may be: the controls keep every other value inside it. */
export function use(program: Program, message: string): boolean {
  try {
    undoToast(message, changeProgram(program));
    return true;
  } catch {
    toast(t.train.tooLarge);
    return false;
  }
}
