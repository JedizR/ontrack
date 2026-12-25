// A day being closed: its plates settle on the ring at the hours they were eaten, like marks on a clock, and the ring goes,
// growing small, to its place in the week. Copies of what is on the page, moved and scaled only. A touch ends it at once.
import { timeOf } from '$core/dates';
import { haptic, reducedMotion } from '$ui/haptics';

const PLATE = 30;

export async function seal(meals: { id: string; at: string }[], day: () => HTMLElement | null) {
  const svg = document.querySelector<SVGSVGElement>('[data-testid="meter"] svg'), track = svg?.querySelector('path'), to = day();
  if (!svg || !track || !to || reducedMotion()) return haptic('done');
  if (scrollY > 4) { scrollTo({ top: 0, behavior: 'smooth' }); await new Promise((r) => setTimeout(r, 320)); }
  const box = svg.getBoundingClientRect(), all = track.getTotalLength(), moves: Animation[] = [];
  const group = document.createElement('div');
  group.setAttribute('aria-hidden', 'true');
  group.style.cssText = `position:fixed;left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px;z-index:65;pointer-events:none;will-change:transform`;
  const ring = svg.cloneNode(true) as SVGSVGElement;
  ring.style.opacity = '0';
  group.append(ring);
  document.body.append(group);
  const move = (el: Element, frames: Keyframe[] | PropertyIndexedKeyframes, o: KeyframeAnimationOptions) => { const a = el.animate(frames, { fill: 'both', ...o }); moves.push(a); return a.finished.catch(() => undefined); };
  const skip = () => moves.forEach((a) => a.finish());
  addEventListener('pointerdown', skip, { capture: true });
  try {
    const plates = meals.map(({ id, at }) => ({ el: [...document.querySelectorAll<HTMLElement>(`[data-pic="${id}"]`)].at(-1), at })).filter((p) => p.el).reverse().slice(0, 8);
    await Promise.all(plates.map(({ el, at }, i) => {
      const r = el!.getBoundingClientRect(), [h, m] = timeOf(at).split(':').map(Number), spot = track.getPointAtLength((((h + m / 60) / 24) % 1) * all);
      const copy = el!.cloneNode(true) as HTMLElement, s = PLATE / r.width, x = r.left + r.width / 2 - box.left, y = Math.min(r.top, innerHeight + 30) + r.height / 2 - box.top;
      copy.removeAttribute('data-pic');
      copy.style.cssText = `position:absolute;left:${spot.x - r.width / 2}px;top:${spot.y - r.height / 2}px;margin:0;border-radius:999px;box-shadow:0 0 0 ${3 / s}px var(--canvas)`;
      group.append(copy);
      const dx = x - spot.x, dy = y - spot.y;
      return move(copy, [0, 0.25, 0.5, 0.75, 1].map((k) => ({ offset: k, transform: `translate(${dx * (1 - k) + 26 * Math.sin(Math.PI * k)}px, ${dy * (1 - k)}px) scale(${1 + (s - 1) * k})`, opacity: 1 })), { duration: 460, delay: i * 55, easing: 'cubic-bezier(0.5, 0, 0.1, 1)' }).then(() => haptic('tick'));
    }));
    ring.style.opacity = '1';
    const faded = move(svg, { opacity: [1, 0.12] }, { duration: 200 }), d = to.getBoundingClientRect();
    const dx = d.left + d.width / 2 - (box.left + box.width / 2), dy = d.top + d.height / 2 - (box.top + box.height / 2), s = d.width / box.width;
    await move(group, [{ transform: 'none' }, { offset: 0.3, transform: 'translateY(6px) scale(1.03)', easing: 'cubic-bezier(0.5, 0, 0.15, 1)' }, { offset: 0.92, opacity: 1 }, { transform: `translate(${dx}px, ${dy}px) scale(${s})`, opacity: 0 }], { duration: 640 });
    await faded;
    haptic('done');
    to.animate({ scale: [1, 1.28, 0.96, 1] }, { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    svg.animate({ opacity: [0.12, 1] }, { duration: 420, easing: 'ease-out' });
  } finally {
    removeEventListener('pointerdown', skip, { capture: true });
    moves.forEach((a) => a.cancel());
    group.remove();
  }
}
