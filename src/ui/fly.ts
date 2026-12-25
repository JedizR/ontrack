// A photo leaving where it was taken and landing where it belongs: transform and clip only, so it never drops a frame.
import { reducedMotion } from './haptics';

export async function fly(src: string, from: DOMRect, to: () => HTMLElement | null) {
  if (reducedMotion() || !from.width) return;
  const img = new Image();
  img.src = src;
  img.alt = '';
  img.style.cssText = `position:fixed;left:${from.left}px;top:${from.top}px;width:${from.width}px;height:${from.height}px;object-fit:cover;z-index:65;pointer-events:none;transform-origin:0 0;clip-path:inset(0 round 24px);will-change:transform,clip-path`;
  document.body.append(img);
  await img.decode().catch(() => undefined);
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const el = to();
  if (!el) return void img.animate({ opacity: [1, 0] }, 200).finished.finally(() => img.remove());
  const r = el.getBoundingClientRect();
  el.style.visibility = 'hidden';
  const s = r.width / from.width, crop = Math.max(0, (from.height - r.height / s) / 2);
  const mid = 0.62, mx = (from.left + (from.width * (1 - mid)) / 2 + r.left) / 2, my = Math.min(from.top + 40, (from.top + r.top) / 2 + 30);
  await img.animate([
    { transform: 'none', clipPath: 'inset(0px 0px round 24px)', easing: 'cubic-bezier(.3,0,.3,1)' },
    { offset: 0.42, transform: `translate(${mx - from.left}px, ${my - from.top}px) scale(${mid}) rotate(-4deg)`, clipPath: `inset(${crop * 0.35}px 0px round 32px)`, easing: 'cubic-bezier(.4,0,.1,1)' },
    { transform: `translate(${r.left - from.left}px, ${r.top - from.top - crop * s}px) scale(${s})`, clipPath: `inset(${crop}px 0px round ${from.width / 2}px)` },
  ], { duration: 820, fill: 'forwards' }).finished.catch(() => undefined);
  el.style.visibility = '';
  img.remove();
}
