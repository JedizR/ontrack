// Horizontal swipe to change tab (used on the page and on the bottom bar).
// Intent is decided from the first ~10px of movement, so vertical scrolling is never hijacked.
import type { Action } from 'svelte/action';

export interface SwipeOpts {
  onDrag: (dx: number) => void;
  /** 1 = finger moved left (go to the next tab), -1 = moved right (previous tab) */
  onSwipe: (direction: 1 | -1) => void;
  onCancel: () => void;
  /** px of travel that counts as a swipe; a flick needs less */
  commit?: number;
}

/** px a ms, over the last of it, from which a short swipe is a flick */
const FLICK = 0.35;

// things that own horizontal gestures themselves
const BLOCKED = 'input, textarea, select, [role="slider"], .overflow-x-auto, [data-no-swipe]';

export const swipe: Action<HTMLElement, SwipeOpts> = (node, initial) => {
  let opts = initial;
  let sx = 0;
  let sy = 0;
  let mode: 'off' | 'pending' | 'h' | 'v' = 'off';
  let path: [time: number, dx: number][] = [];

  // under a card: not this one's finger. A row in the card itself still answers
  const covered = () => !node.closest('#float') && !!document.querySelector('#float > *');

  const start = (e: TouchEvent) => {
    if (mode === 'h') opts.onCancel(); // a second finger mid-drag must not leave the page shifted
    mode = 'off';
    if (e.touches.length !== 1) return;
    if (covered()) return;
    // an element that owns its horizontal gesture blocks swipes on the ones around it, but not its own
    const owner = (e.target as Element | null)?.closest?.(BLOCKED);
    if (owner && owner !== node) return;
    sx = e.touches[0].clientX;
    sy = e.touches[0].clientY;
    mode = 'pending';
    path = [];
  };
  const move = (e: TouchEvent) => {
    if (mode === 'off' || mode === 'v') return;
    const dx = e.touches[0].clientX - sx;
    const dy = e.touches[0].clientY - sy;
    if (mode === 'pending') {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      mode = covered() ? 'off' : Math.abs(dx) > Math.abs(dy) * 1.3 ? 'h' : 'v';   // held, it may have lifted into a card since
      if (mode !== 'h') return;
    }
    path = [...path.filter(([t]) => e.timeStamp - t < 80), [e.timeStamp, dx]];
    opts.onDrag(dx);
  };
  const end = (e: TouchEvent) => {
    const was = mode;
    mode = 'off';
    if (was !== 'h') return;
    const dx = e.changedTouches[0].clientX - sx;
    const [t, from] = path[0] ?? [e.timeStamp, dx], speed = (dx - from) / Math.max(8, e.timeStamp - t);
    // let go while it was on its way back, it goes back
    if (speed * dx < 0 && Math.abs(speed) > FLICK && opts.commit !== 0) opts.onCancel();
    else if (Math.abs(dx) >= (opts.commit ?? 56) || (Math.abs(dx) > 16 && Math.abs(speed) > FLICK)) opts.onSwipe(dx < 0 ? 1 : -1);
    else opts.onCancel();
  };
  const cancel = () => {
    if (mode === 'h') opts.onCancel();
    mode = 'off';
  };

  node.addEventListener('touchstart', start, { passive: true });
  node.addEventListener('touchmove', move, { passive: true });
  node.addEventListener('touchend', end, { passive: true });
  node.addEventListener('touchcancel', cancel, { passive: true });
  return {
    update: (next) => { opts = next; },
    destroy() {
      node.removeEventListener('touchstart', start);
      node.removeEventListener('touchmove', move);
      node.removeEventListener('touchend', end);
      node.removeEventListener('touchcancel', cancel);
    },
  };
};
