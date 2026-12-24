// What floats over the page. Every card joins the stack: the page goes under a grey table and stops answering, the top card
// takes Escape and Android's back, and one round button, the plus itself, puts it away.
import { reducedMotion } from './haptics';
import { away, held, type Flung } from './throw';

class Stack {
  list = $state<symbol[]>([]);
  /** crosses on screen: while there is one it stands in for the dock's plus, until it has rolled home */
  crosses = $state(0);
  get open() { return this.list.length > 0; }
  /** how many cards sit on top of this one */
  above(id: symbol) { const at = this.list.indexOf(id); return at < 0 ? 0 : this.list.length - 1 - at; }
  add(id: symbol) { this.list.push(id); }
  drop(id: symbol) { this.list = this.list.filter((x) => x !== id); }
}
export const stack = new Stack();

/** where the finger last was */
export const tap = { x: 0, y: 0 };
/** What a finger last touched, and where it stood: what opens next opens out of it, and goes back into it. */
export type Origin = { el: Element | null; x: number; y: number; w: number; h: number; round: number };
const last = { at: -1e9, from: null as Origin | null };
function standing(el: Element): Origin {
  const r = el.getBoundingClientRect();
  return { el, x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, round: Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, r.width / 2, r.height / 2) };
}
if (typeof addEventListener === 'function') addEventListener('pointerdown', (e) => {
  const el = (e.target as Element).closest?.('button, a, [role="button"], [data-origin]');
  [tap.x, tap.y] = [e.clientX, e.clientY];
  last.at = performance.now();
  last.from = el ? standing(el) : { el: null, x: e.clientX, y: e.clientY, w: 44, h: 44, round: 22 };
}, { capture: true, passive: true });
/** for something opening now; nothing was touched when a link or a clock opened it */
export const origin = () => (performance.now() - last.at < 2500 ? last.from : null);
/** where it stands by the time it is gone back to; nowhere when it has left the page or the screen */
function home(o: Origin | null): Origin | null {
  if (!o?.el?.isConnected) return null;
  const now = standing(o.el);
  return now.w && now.y > 0 && now.y < innerHeight ? now : null;
}

/** a damped spring, 0 to 1: a card settles, it never bounces */
export const spring = (t: number) => 1 - Math.exp(-7.2 * t) * (Math.cos(4.2 * t) + 1.55 * Math.sin(4.2 * t)) * (1 - t);
/** the same from a standstill, with weight: it can be seen to set off, goes a hair past its place, and settles there */
export const land = (t: number) => (t >= 1 ? 1 : 1 - Math.exp(-8.6 * t) * (Math.cos(6.9 * t) + 1.246 * Math.sin(6.9 * t)));
/** from a standstill, quickly, and long to rest */
const glide = (t: number) => (1 - (1 + 8 * t) * Math.exp(-8 * t)) / 0.99698;
/** let go of: it falls */
const fall = (t: number) => t ** 1.6;
/** back where it came from: off at once, and caught softly */
const back = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const linear = (t: number) => t;
/** rolling: off slowly, along, and to a stop */
const roller = (t: number) => (t < 0.4 ? 3.125 * t * t : 1 - (0.5 / 0.216) * (1 - t) ** 3);
const still = { duration: 160, css: (t: number) => `opacity: ${t}` };

/** what was gone back into gives a little, a wide row less than a button */
const caught = (o: Origin | null, after: number) => { if (o?.el) setTimeout(() => o.el!.animate({ scale: [1, 1 + Math.min(0.1, 7 / o.w), 1] }, { duration: 300, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }), after); };

/** A card springs out of what was touched, in a small arc and turned a little, and goes back into it. Thrown, it goes on
    the way it was thrown. Only moved, turned and scaled, so it is drawn by the screen itself. */
export function deal(node: HTMLElement, { out = false, from = null, thrown = null, next = false, late = 0 }: { out?: boolean; from?: Origin | null; thrown?: Flung | null; /** it was under the one just thrown */ next?: boolean; late?: number } = {}) {
  if (reducedMotion()) return still;
  if (out && thrown) return away(node, thrown);
  if (next) return { duration: 420, easing: spring, css: (_: number, u: number) => `transform: translate(${7 * u}px, ${-13 * u}px) rotate(${3 * u}deg) scale(${1 - 0.04 * u})` };
  const r = node.getBoundingClientRect(), o = out ? home(from) : from;
  if (!o) {
    const down = innerHeight - r.top + 48;
    return out ? { duration: 280, easing: fall, css: (_: number, u: number) => `transform: translateY(${down * u}px) rotate(${3 * u}deg)` }
      : { duration: 680, delay: late, easing: linear, css: (t: number) => `transform: translateY(${down * (1 - land(t))}px) rotate(${3 * (1 - land(t * 0.82))}deg)` };
  }
  const dx = o.x - (r.left + r.width / 2), dy = o.y - (r.top + r.height / 2), small = Math.max(0.14, Math.min(0.36, Math.sqrt((o.w * o.h) / (r.width * r.height)))), lean = Math.max(-7, Math.min(7, dx / 22 || 3));
  const put = (x: number, y: number, s: number, a: number, see: number) => `transform: translate(${dx * x}px, ${dy * y}px) rotate(${a}deg) scale(${small + (1 - small) * s}); opacity: ${Math.min(1, see)}`;
  if (out) {
    caught(o, 250);
    return { duration: 320, easing: linear, css: (_: number, u: number) => { const p = back(u); return put(p, back(Math.min(1, u * 1.08)), 1 - p, lean * p, (1 - u) * 3.4); } };
  }
  return { duration: 640, delay: late, easing: linear, css: (t: number) => { const p = land(t), q = land(Math.min(1, t * 1.16)); return put(1 - q, 1 - p, p, lean * (1 - land(t * 0.8)), t * 22); } };
}

/** A place opens as a window: from the button that was touched, in its shape, until it is the screen; what is in it comes
    nearer meanwhile. It closes back into the button, from wherever a finger has taken it. */
export function enter(node: HTMLElement, { out = false, from = null, thrown = null, late = 0 }: { out?: boolean; from?: Origin | null; thrown?: Flung | null; /** it has much to set up first: until then it is the button */ late?: number } = {}) {
  if (reducedMotion()) return still;
  const W = node.offsetWidth, H = node.offsetHeight, left = (innerWidth - W) / 2, at = out ? home(from) : from;
  const o = at ? { ...at, x: at.x - left } : { x: W / 2, y: H + 40, w: 60, h: 60, round: 30 };
  const taken = thrown ? { x: thrown.x, y: thrown.y, s: held(thrown.x + thrown.y) } : null;
  // a row is wider than the page would be from further away: it opens at its own width, and its words fade under it
  const far = Math.max(0.66, Math.min(1, o.w / W)), row = far > 0.66;
  // `across` and `down` are how open it is, `near` how close what is in it has come
  const css = (across: number, down: number, near: number) => {
    const k = far + (1 - far) * near, l = (o.x - o.w / 2) * (1 - across), r = W - (W - o.x - o.w / 2) * (1 - across), t = (o.y - o.h / 2) * (1 - down), b = H - (H - o.y - o.h / 2) * (1 - down);
    // the window is cut in the page's own measure, and the page is scaled round the button
    const X = (v: number) => o.x + (v - o.x) / k, Y = (v: number) => o.y + (v - o.y) / k, p = Math.min(across, down);
    const round = Math.max(0, Math.min((r - l) / 2, (b - t) / 2, o.round * (1 - p) + 190 * p * (1 - p)));
    return `transform: translate(${(o.x - W / 2) * (1 - k)}px, ${(o.y - H / 2) * (1 - k)}px) scale(${k}); clip-path: inset(${Y(t)}px ${W - X(r)}px ${H - Y(b)}px ${X(l)}px round ${round / k}px)`;
  };
  if (!out) return { duration: 620, delay: late, easing: linear, css: (t: number) => `${css(glide(Math.min(1, t * 1.12)), glide(t), glide(t))}${row ? `; opacity: ${Math.min(1, t * 7)}` : ''}` };
  caught(at, 340);
  return { duration: 400, easing: linear, css: (_: number, u: number) => {
    const p = 1 - back(u), see = Math.min(1, (1 - u) * 7);
    return `${css(1 - back(Math.min(1, u * 1.1)), p, p)}; opacity: ${at && !row ? 1 : see}${taken ? `; translate: ${taken.x * p}px ${taken.y * p}px; scale: ${1 - (1 - taken.s) * p}` : ''}`;
  } };
}

/** The plus rolls from its place in the dock to the middle and stands there as a cross; and home again. It rolls only when no
    other cross is there already: a card on a card keeps the one it has. */
export const roll = (_: HTMLElement, { out = false } = {}) => () => {
  if (reducedMotion() || (out ? stack.open : stack.crosses > 1)) return { duration: 0 };
  const from = Math.min(innerWidth, 480) / 2 - 50;
  return { duration: out ? 360 : 520, easing: roller, css: (t: number, u: number) => `transform: translateX(${from * u}px) rotate(${-45 - 315 * t}deg)` };
};

/** Lifts a node out of the page to the layer everything floats in. */
export const float = (node: HTMLElement) => { document.getElementById('float')?.appendChild(node); };
