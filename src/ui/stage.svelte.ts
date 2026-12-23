// What floats over the page. Every floating card joins the stack: the page behind recedes and stops answering, the top
// card takes Escape and Android's back, and each card grows out of the place the finger last touched.
import { reducedMotion } from './haptics';

class Stack {
  list = $state<symbol[]>([]);
  get open() { return this.list.length > 0; }
  /** how many cards sit on top of this one */
  above(id: symbol) { const at = this.list.indexOf(id); return at < 0 ? 0 : this.list.length - 1 - at; }
  add(id: symbol) { this.list.push(id); }
  drop(id: symbol) { this.list = this.list.filter((x) => x !== id); }
}
export const stack = new Stack();

/** where the finger last was */
export const tap = { x: 0, y: 0 };
if (typeof addEventListener === 'function') addEventListener('pointerdown', (e) => { tap.x = e.clientX; tap.y = e.clientY; }, { capture: true, passive: true });

/** a damped spring, 0 to 1: a card settles, it never bounces */
export const spring = (t: number) => 1 - Math.exp(-7.2 * t) * (Math.cos(4.2 * t) + 1.55 * Math.sin(4.2 * t)) * (1 - t);

/** Out of the tapped place and back into it. Reduced motion: a fade. */
export function grow(node: HTMLElement, { out = false } = {}) {
  if (reducedMotion()) return { duration: 160, css: (t: number) => `opacity: ${t}` };
  const r = node.getBoundingClientRect();
  // a full screen opens as a circle from the finger, and closes back into it
  if (r.height >= innerHeight - 2) {
    const x = (tap.x || innerWidth / 2) - r.left, y = (tap.y || innerHeight) - r.top, R = Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y));
    return { duration: out ? 320 : 520, easing: (t: number) => (out ? t : 1 - (1 - t) ** 4), css: (t: number) => `clip-path: circle(${Math.max(0, t) * R}px at ${x}px ${y}px)` };
  }
  const dx = tap.x ? tap.x - (r.left + r.width / 2) : 0;
  const dy = tap.y ? Math.min(tap.y, innerHeight) - (r.top + r.height / 2) : r.height / 2;
  return out
    ? { duration: 220, easing: (t: number) => t * (2 - t), css: (t: number, u: number) => `transform: translate(${dx * u * 0.25}px, ${u * 90}px) scale(${1 - u * 0.12}); opacity: ${Math.min(1, t * 1.4)}` }
    : { duration: 520, easing: spring, css: (t: number, u: number) => `transform: translate(${dx * u * 0.6}px, ${dy * u * 0.6}px) scale(${0.45 + 0.55 * t}); opacity: ${Math.min(1, t * 2.2)}` };
}

/** Lifts a node out of the page to the layer everything floats in. */
export const float = (node: HTMLElement) => { document.getElementById('float')?.appendChild(node); };
