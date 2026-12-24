import { eeeByWeekday, U } from '$core/engine';
import type { Program, Session } from '$core/records';
import { today } from '$core/dates';
import { changeProgram, programFrom } from '$data/actions';
import { prefs } from '$data/prefs.svelte';
import { db } from '$data/store.svelte';
import { toast, undoToast } from '$ui/toast.svelte';
import * as t from '$words';

/** What a program adds to an average day, said wherever one is about to change. */
export const perDay = (sessions: Session[], weightKg: number) => Math.round(eeeByWeekday(sessions, weightKg).reduce((a, b) => a + b, 0) / U.daysPerWeek);
/** A ready program's sessions under keys of their own: its "a" on Monday is not the "a" of the program before it, ticked today. */
export const freshKeys = (sessions: Session[]) => sessions.map((s) => ({ ...s, key: crypto.randomUUID().slice(0, 8) }));
/** Today's session is done, so today keeps its plan and a change starts tomorrow. */
export const later = () => programFrom() > today();
/** The week becomes this one, with its undo. False when it is larger than a record may be: the controls keep every other value inside it. */
export function use(program: Program, message = later() ? t.train.savedLater : t.train.saved): boolean {
  const was = db.get('program', 'program'), before = prefs.lastProgram;
  try {
    const undo = changeProgram(program);
    // not one of its sessions is left: a whole program was replaced, and can be had back
    if (was?.sessions.length && !was.sessions.some((s) => program.sessions.some((x) => x.key === s.key))) prefs.lastProgram = was;
    undoToast(message, () => { undo(); prefs.lastProgram = before; });
    return true;
  } catch {
    toast(t.train.tooLarge);
    return false;
  }
}
