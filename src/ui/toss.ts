// What was tapped flies to where it now belongs: a chip to the day's list, a number to its row. A copy goes, in one arc, and
// the place it lands gives a little. Transform and opacity only.
import { tick } from 'svelte';
import { haptic, reducedMotion } from './haptics';

/** Call it as the thing is saved; `to` is looked up once the page has made room for it. */
export async function toss(from: Element | null | undefined, to: () => HTMLElement | null) {
  const a = from?.getBoundingClientRect();
  if (!from || !a?.width || reducedMotion()) return;
  const ghost = from.cloneNode(true) as HTMLElement;
  ghost.removeAttribute('data-testid');
  ghost.setAttribute('aria-hidden', 'true');
  ghost.style.cssText += `;position:fixed;left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px;margin:0;z-index:65;pointer-events:none;will-change:transform,opacity`;
  document.body.append(ghost);
  const left = (from as HTMLElement).style;   // it has gone: there is only one of it
  left.visibility = 'hidden';
  const landed = () => { ghost.remove(); left.visibility = ''; };
  await tick();
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const el = to(), r = el?.getBoundingClientRect();
  if (!el || !r?.width) return void ghost.animate({ opacity: [1, 0] }, 200).finished.finally(landed);
  // out of sight: it leaves towards where it went
  const dx = r.left + r.width / 2 - (a.left + a.width / 2), dy = Math.max(-innerHeight, Math.min(innerHeight, r.top + r.height / 2 - (a.top + a.height / 2)));
  const s = Math.max(0.12, Math.min(1, r.height / a.height, r.width / a.width)), up = Math.min(90, 30 + Math.abs(dy) * 0.12), n = 20;
  el.style.visibility = 'hidden';
  const frames = Array.from({ length: n + 1 }, (_, i) => {
    const k = i / n, e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
    return { offset: k, transform: `translate(${dx * e}px, ${dy * e - up * Math.sin(Math.PI * k)}px) scale(${1 + 0.06 * Math.sin(Math.PI * Math.min(1, k * 2.5)) + (s - 1) * e}) rotate(${-5 * Math.sin(Math.PI * k)}deg)`, opacity: k < 0.86 ? 1 : 1 - (k - 0.86) / 0.14 };
  });
  await ghost.animate(frames, { duration: 520, fill: 'forwards' }).finished.catch(() => undefined);
  landed();
  el.style.visibility = '';
  haptic('soft');
  el.animate({ scale: [0.55, 1.1, 0.98, 1] }, { duration: 380, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
}
