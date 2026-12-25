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
    if (!spot || !spot.offsetWidth) { if (!on) { el.getAnimations().forEach((a) => a.cancel()); el.style.scale = '0'; was = null; } return; }
    // laid out, not drawn: a card still growing must not throw the dot off
    let x = spot.offsetWidth / 2, y = spot.offsetHeight / 2;
    for (let n: HTMLElement | null = spot; n && n !== group; n = n.offsetParent as HTMLElement | null) { x += n.offsetLeft; y += n.offsetTop; }
    if (was && was[0] === x && was[1] === y) return;
    const still = jump || !was;
    const w = look === 'behind' ? spot.offsetWidth : el.offsetWidth, h = look === 'behind' ? spot.offsetHeight : el.offsetHeight;
    if (look === 'behind') { el.style.width = `${w}px`; el.style.height = `${h}px`; }
    // set where it goes, then played there from where it is seen now: a CSS transition of the same thing, beside the stretch,
    // is dropped by iOS, and the dot would leave one place and turn up in the other
    const seen = getComputedStyle(el), pulled = new DOMMatrixReadOnly(seen.transform).m41;   // as far as a finger took it
    const at = el.getAnimations().length ? seen.translate : el.style.translate, from = pulled ? `${parseFloat(at) + pulled}px ${at.split(' ')[1] ?? 0}` : at, to = `${x - w / 2}px ${y - h / 2}px`;
    el.getAnimations().forEach((a) => a.cancel());
    el.style.translate = to;
    el.style.scale = '1';
    const ms = still && was ? 0 : dur('--d-move');
    if (ms && was && !jump) {
      const long = Math.abs(x - was[0]) >= Math.abs(y - was[1]), far = Math.hypot(x - was[0], y - was[1]);
      const by = 1 + Math.min(look === 'behind' ? 0.3 : 1.9, far / (look === 'behind' ? 260 : 46)), thin = 1 / Math.sqrt(by);
      if (pulled) { el.style.transition = 'none'; requestAnimationFrame(() => (el.style.transition = '')); }
      const easing = pulled ? 'cubic-bezier(0.22, 1, 0.36, 1)' : 'cubic-bezier(0.5, 0, 0.15, 1)';
      el.animate({ translate: [from, to] }, { duration: ms, easing });
      el.animate([{ scale: '1 1' }, { offset: 0.38, scale: long ? `${by} ${thin}` : `${thin} ${by}` }, { offset: 0.8, scale: long ? '0.94 1.06' : '1.06 0.94' }, { scale: '1 1' }], { duration: ms * 1.15, easing: 'ease-in-out' });
    } else if (ms && !was && !jump) el.animate({ scale: ['0', '1.15', '1'] }, { duration: ms, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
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
