import { tick } from 'svelte';
import { dur } from './haptics';

/**
 * Makes a change, and lets everything it moved slide from where it was to where it is, by transform alone: the page is laid
 * out once, and what is below a thing that opened moves off it. What moves says who it is with [data-glide]; one inside
 * another moves only by what its parent does not. `keep`: the one that was touched, which stays where it is on the screen as
 * far as the page can scroll.
 */
export async function glide(box: HTMLElement, change: () => void, keep?: string) {
  const all = () => [...box.querySelectorAll<HTMLElement>('[data-glide]')];
  const was = new Map(all().map((el) => [el.dataset.glide, el.getBoundingClientRect().top]));
  change();
  await tick();
  const kept = keep && box.querySelector(`[data-glide="${keep}"]`);
  if (kept) scrollBy(0, kept.getBoundingClientRect().top - was.get(keep)!);
  const by = new Map<Element, number>(all().map((el) => [el, (was.get(el.dataset.glide) ?? NaN) - el.getBoundingClientRect().top]));
  for (const [el, dy] of by) {
    const own = dy - (by.get(el.parentElement?.closest('[data-glide]') as Element) || 0);
    if (Math.abs(own) > 0.5) el.animate({ translate: [`0 ${own}px`, '0 0'] }, { duration: dur('--d-settle'), easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
  }
}
