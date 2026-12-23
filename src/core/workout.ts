// The muscle map's levels. Pure.
import { V, type Muscle } from './engine';

/** A week's sets per muscle as the map's three steps, by the volume bands (S11): building, in range, high. */
export const weekLevels = (sets: Partial<Record<Muscle, number>>) =>
  Object.fromEntries(Object.entries(sets).filter(([, n]) => n! > 0).map(([m, n]) => [m, n! < V.setsBuilding ? 1 : n! < V.setsRange ? 2 : 3])) as Partial<Record<Muscle, 1 | 2 | 3>>;
