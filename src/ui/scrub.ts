// A finger along a chart: `at` hears which mark is under it, with a tick of haptics each, and null when it lifts. Up and
// down still scrolls the page (`touch-pan-y` on the node). A mouse reads by moving over it.
import { haptic } from './haptics';

export const scrub = (nearest: (x: number) => number | null, at: (i: number | null) => void) => (node: Element) => {
  let was: number | null = null;
  const say = (i: number | null) => { if (i === was) return; if (i !== null) haptic('tick'); at((was = i)); };
  const move = (e: Event) => { const p = e as PointerEvent; if (p.type === 'pointerdown' || p.pointerType === 'mouse' || p.buttons) say(nearest(p.clientX - node.getBoundingClientRect().left)); };
  const up = (e: Event) => { if (e.type !== 'pointerup' || (e as PointerEvent).pointerType !== 'mouse') say(null); };
  for (const t of ['pointerdown', 'pointermove']) node.addEventListener(t, move);
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) node.addEventListener(t, up);
  return () => { for (const t of ['pointerdown', 'pointermove']) node.removeEventListener(t, move); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) node.removeEventListener(t, up); };
};
