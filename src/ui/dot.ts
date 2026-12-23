// The dot: where you are, or what you picked. A group has one, and it travels to whatever its aria says is picked,
// stretching on the way. `{@attach dot()}` goes on the group; an option may say where on it the dot sits with [data-dot].
import { dur } from './haptics';

const PICKED = '[aria-checked="true"], [aria-pressed="true"], [aria-current="page"]';

/** `under` and `before` are small, beside the words; `behind` is as large as the place it sits on, which then turns to paper */
export const dot = (look: 'under' | 'before' | 'behind' = 'under') => (group: HTMLElement) => {
  const el = document.createElement('i');
  el.className = `here here-${look}`;
  el.setAttribute('aria-hidden', 'true');
  if (getComputedStyle(group).position === 'static') group.style.position = 'relative';
  group.prepend(el);

  let was: [x: number, y: number] | null = null;
  function place(jump: boolean) {
    const on = group.querySelector<HTMLElement>(PICKED), spot = on?.querySelector<HTMLElement>('[data-dot]') ?? on;
    if (!spot || !spot.offsetWidth) { if (!on) { el.style.scale = '0'; was = null; } return; }
    // laid out, not drawn: a card still growing must not throw the dot off
    let x = spot.offsetWidth / 2, y = spot.offsetHeight / 2;
    for (let n: HTMLElement | null = spot; n && n !== group; n = n.offsetParent as HTMLElement | null) { x += n.offsetLeft; y += n.offsetTop; }
    if (was && was[0] === x && was[1] === y) return;
    const still = jump || !was;
    if (still) el.style.transition = 'none';
    if (look === 'behind') { el.style.width = `${spot.offsetWidth}px`; el.style.height = `${spot.offsetHeight}px`; }
    el.style.translate = `calc(${x}px - 50%) calc(${y}px - 50%)`;
    el.style.scale = '1';
    if (still) { void el.offsetWidth; el.style.transition = ''; }
    if (!jump && dur('--d-move')) {
      const long = was ? Math.abs(x - was[0]) >= Math.abs(y - was[1]) : false, far = was ? Math.hypot(x - was[0], y - was[1]) : 0;
      const by = 1 + Math.min(look === 'behind' ? 0.35 : 2.4, far / (look === 'behind' ? 240 : 40));
      el.animate(was ? { scale: ['1', long ? `${by} ${1 / Math.sqrt(by)}` : `${1 / Math.sqrt(by)} ${by}`, '1'] } : { scale: ['0', '1'] }, { duration: dur('--d-move'), easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    }
    was = [x, y];
  }
  place(true);
  const says = new MutationObserver(() => place(false));
  says.observe(group, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-checked', 'aria-pressed', 'aria-current'] });
  const size = new ResizeObserver(() => place(true));
  size.observe(group);
  void document.fonts?.ready.then(() => place(true));
  return () => { says.disconnect(); size.disconnect(); el.remove(); };
};
