// Press and hold: the thing under the finger lifts after a moment, with a knock, and the tap it would have been is dropped.
import { haptic } from './haptics';

export const hold = (onhold: () => void) => (node: HTMLElement) => {
  let timer: ReturnType<typeof setTimeout> | undefined, x = 0, y = 0, held = false;
  const drop = () => { clearTimeout(timer); node.style.scale = ''; };
  const lift = () => { drop(); held = true; haptic('firm'); onhold(); };
  const start = (e: TouchEvent) => {
    drop();
    held = false;
    if (e.touches.length !== 1) return;
    ({ clientX: x, clientY: y } = e.touches[0]);
    timer = setTimeout(lift, 420);
  };
  const move = (e: TouchEvent) => { if (Math.hypot(e.touches[0].clientX - x, e.touches[0].clientY - y) > 8) drop(); };
  // a finger still down when it lifts would click on the way up
  const click = (e: MouseEvent) => { if (held) { held = false; e.preventDefault(); e.stopPropagation(); } };
  const menu = (e: Event) => { e.preventDefault(); if (!held && !matchMedia('(pointer: coarse)').matches) lift(); };   // the other mouse button
  node.style.setProperty('-webkit-touch-callout', 'none');
  node.style.userSelect = node.style.webkitUserSelect = 'none';
  node.addEventListener('touchstart', start, { passive: true });
  node.addEventListener('touchmove', move, { passive: true });
  node.addEventListener('touchend', drop);
  node.addEventListener('touchcancel', drop);
  node.addEventListener('click', click, true);
  node.addEventListener('contextmenu', menu);
  return () => { drop(); node.removeEventListener('touchstart', start); node.removeEventListener('touchmove', move); node.removeEventListener('touchend', drop); node.removeEventListener('touchcancel', drop); node.removeEventListener('click', click, true); node.removeEventListener('contextmenu', menu); };
};
