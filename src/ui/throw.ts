// A card under a finger. It follows in every direction and turns a little, as paper held at its edge does; let go fast or
// far from home and it is thrown, else it springs back. A place (a full screen) follows one way only, the way back.
import { haptic } from './haptics';

/** where a thrown thing was let go, and which way it was going, a pixel a millisecond */
export type Flung = { x: number; y: number; vx: number; vy: number; turn: number };
type Opts = {
  /** false: it is not to go, and springs back */
  onthrow: (f: Flung) => void | false;
  /** one way only: a place goes back to the right, the camera down */
  only?: () => 'right' | 'down' | undefined;
  /** may a finger that lands here, going this way, take the card? */
  may?: (on: Element, dx: number, dy: number) => boolean;
};
// what already answers to a finger moving over it
const OWN = 'input, textarea, [role="slider"], [data-no-drag]', SIDEWAYS = '.overflow-x-auto, [data-no-swipe]';
const FAR = 104, FAST = 0.55;

/** a place under a finger grows smaller, as something held a little further away */
export const held = (d: number) => 1 - Math.min(0.16, Math.abs(d) / 1500);

export const throwable = ({ onthrow, only = () => undefined, may = () => true }: Opts) => (node: HTMLElement) => {
  let from: { x: number; y: number; low: boolean; on: Element } | null = null, has = false, x = 0, y = 0, turn = 0;
  let last: { x: number; y: number; t: number }[] = [];
  const put = () => { node.style.translate = `${x}px ${y}px`; if (only()) { node.style.scale = `${held(x + y)}`; node.style.borderRadius = `${Math.min(48, (x + y) / 2)}px`; } else node.style.rotate = `${turn}deg`; };
  const home = () => { x = y = turn = 0; node.style.transition = node.style.translate = node.style.rotate = node.style.scale = node.style.borderRadius = ''; };

  function start(e: TouchEvent) {
    if (has && e.touches.length > 1) { has = false; home(); }
    const on = e.target as Element;
    if (e.touches.length !== 1 || on.closest(OWN)) return void (from = null);
    const p = e.touches[0], r = node.getBoundingClientRect();
    from = { x: p.clientX, y: p.clientY, low: p.clientY > r.top + r.height / 2, on };
  }
  function move(e: TouchEvent) {
    if (!from) return;
    const p = e.touches[0], dx = p.clientX - from.x, dy = p.clientY - from.y;
    if (!has) {
      if (Math.abs(dx) < 9 && Math.abs(dy) < 9) return;
      const flat = Math.abs(dx) > Math.abs(dy);
      const way = only();
      if ((flat && from.on.closest(SIDEWAYS)) || (way === 'right' && (!flat || dx < 0)) || (way === 'down' && (flat || dy < 0)) || !may(from.on, dx, dy)) return void (from = null);
      has = true;
      from.x = p.clientX;   // taken up here, so it does not jump the nine pixels
      from.y = p.clientY;
      last = [];
      node.style.transition = 'none';
      return e.preventDefault();
    }
    e.preventDefault();
    const way = only();
    x = way === 'down' ? 0 : way ? Math.max(0, dx) : dx;
    y = way === 'right' ? 0 : way ? Math.max(0, dy) : dy;
    turn = way ? 0 : Math.max(-9, Math.min(9, x / 18)) * (from.low ? -0.6 : 1);
    last = [...last.slice(-4), { x, y, t: e.timeStamp }];
    put();
  }
  function end(e: TouchEvent) {
    from = null;
    if (!has) return;
    has = false;
    const a = last[0], ms = a ? Math.max(1, e.timeStamp - a.t) : 1, vx = a ? (x - a.x) / ms : 0, vy = a ? (y - a.y) / ms : 0;
    // thrown the way it already went: a flick back home is a change of mind
    const off = Math.hypot(x, y), fast = Math.hypot(vx, vy) > FAST && vx * x + vy * y > 0 && off > 18;
    if (!fast && off < FAR) return home();
    haptic('firm');
    if (onthrow({ x, y, vx, vy, turn }) === false) home();
  }
  const cancel = () => { from = null; if (has) { has = false; home(); } };
  node.addEventListener('touchstart', start, { passive: true });
  node.addEventListener('touchmove', move, { passive: false });   // it has to be able to stop the page's own scroll
  node.addEventListener('touchend', end);
  node.addEventListener('touchcancel', cancel);
  return () => { node.removeEventListener('touchstart', start); node.removeEventListener('touchmove', move); node.removeEventListener('touchend', end); node.removeEventListener('touchcancel', cancel); };
};

/** The rest of a throw: straight on, at the finger's speed, until it has left the screen. */
export function away(node: HTMLElement, f: Flung) {
  const r = node.getBoundingClientRect(), speed = Math.max(1.7, Math.min(4, Math.hypot(f.vx, f.vy)));
  const by = Math.hypot(f.vx, f.vy) > 0.2 ? [f.vx, f.vy] : [f.x, f.y], size = Math.hypot(by[0], by[1]) || 1, ux = by[0] / size, uy = by[1] / size;
  const gone = Math.min(ux > 0 ? (innerWidth - r.left) / ux : ux < 0 ? r.right / -ux : Infinity, uy > 0 ? (innerHeight - r.top) / uy : uy < 0 ? r.bottom / -uy : Infinity) + 60;
  return { duration: Math.max(160, Math.min(380, gone / speed)), css: (_: number, u: number) => `translate: ${f.x + ux * gone * u}px ${f.y + uy * gone * u}px; rotate: ${f.turn * (1 + 1.4 * u)}deg` };
}
