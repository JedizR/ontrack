// What a program adds to an average day, said wherever one is about to change.
import { eeeByWeekday, U } from '$core/engine';
import type { Session } from '$core/records';

export const perDay = (sessions: Session[], weightKg: number) => Math.round(eeeByWeekday(sessions, weightKg).reduce((a, b) => a + b, 0) / U.daysPerWeek);
