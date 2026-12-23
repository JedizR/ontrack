// Measures motion: reads every element of a scene in each frame, and says what is wrong with how it moved.
import type { Page } from '@playwright/test';

/** what is read in each frame: its place, its size, its words, a path's line, or `style`, one computed property */
export type What = 'x' | 'y' | 'w' | 'h' | 'opacity' | 'text' | 'shape' | 'style';
export type Move = {
  el: string;
  what: What;
  css?: string;
  /** it ends where it began (a shake, a press) */
  back?: true;
  /** it is not on screen at the end */
  gone?: true;
  /** it goes on for as long as there is something to wait for */
  loops?: true;
};
export type Track = (string | null)[];
export type Take = { times: number[]; tracks: Track[]; running: string[] };

/** Starts reading, before the tap that sets it off. */
export const roll = (page: Page, moves: Move[]) => page.evaluate((moves) => {
  const w = window as unknown as { take?: { times: number[]; tracks: (string | null)[][]; on: boolean } };
  if (w.take) w.take.on = false;
  const take = (w.take = { times: [] as number[], tracks: moves.map(() => [] as (string | null)[]), on: true });
  // one element is followed until it leaves; when another takes its place, that one's own life is what counts
  const nodes: (Element | null)[] = moves.map(() => null);
  const read = (m: (typeof moves)[number], i: number) => {
    if (!nodes[i]?.isConnected && !(m.gone && nodes[i])) {
      const next = document.querySelector(m.el);
      if (nodes[i] && next) take.tracks[i].fill(null);
      nodes[i] = next ?? nodes[i];
    }
    const el = nodes[i];
    if (!el?.isConnected || !el.checkVisibility(m.what === 'text' ? {} : { opacityProperty: m.what !== 'opacity', visibilityProperty: true })) return null;
    if (m.what === 'text') return el.textContent;
    if (m.what === 'shape') return el.getAttribute('d');
    if (m.what === 'opacity' || m.what === 'style') return getComputedStyle(el).getPropertyValue(m.what === 'style' ? m.css! : 'opacity');
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height) return null;
    return String({ x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height }[m.what]);
  };
  // a late frame shows in one clock or the other, its stamp or when it was really drawn: the longer gap counts
  let stamp = 0, drawn = 0, clock = 0;
  const frame = (now: number) => {
    if (!take.on) return;
    const real = performance.now();
    clock += stamp ? Math.max(now - stamp, real - drawn) : 0;
    [stamp, drawn] = [now, real];
    take.times.push(clock);
    moves.forEach((m, i) => { const v = read(m, i); take.tracks[i].push(v); });
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}, moves);

/** Stops, and lists what is still going that should have ended. */
export const cut = (page: Page): Promise<Take> => page.evaluate(() => {
  const take = (window as unknown as { take: { times: number[]; tracks: (string | null)[][]; on: boolean } }).take;
  take.on = false;
  const running = document.getAnimations()
    .filter((a) => a.playState === 'running' && a.timeline === document.timeline && a.effect?.getComputedTiming().endTime !== Infinity)
    .map((a) => (a as CSSAnimation).animationName ?? (a as CSSTransition).transitionProperty ?? 'script');
  return { times: take.times, tracks: take.tracks, running };
});

const LEAST: Record<What, number> = { x: 2, y: 2, w: 2, h: 2, opacity: 0.25, text: 1, shape: 1, style: 0.02 };
const numbers = (s: string) => (s.replace(/(\d),(?=\d{3})/g, '$1').match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number);

/** What is wrong with a track, or null: it has to start, pass through places in between, never leap, and come to rest. */
export function judge(m: Move, track: Track, times?: number[]): string | null {
  const seen = track.filter((v) => v !== null), when = times?.filter((_, i) => track[i] !== null);
  if (!seen.length) return 'was never on screen';
  if (m.gone && track.at(-1) !== null) return 'is still there at the end';
  if (!m.gone && track.at(-1) === null) return 'is gone at the end';
  // of all the numbers in it, the one that travels furthest
  const sets = seen.map(numbers), size = Math.max(...sets.map((s) => s.length)), full = sets.filter((s) => s.length === size), whole = full.length === sets.length;
  let best: number[] = [], range = 0;
  for (let i = 0; i < size; i++) {
    const one = full.map((s) => s[i]), r = Math.max(...one) - Math.min(...one);
    if (r > range) [best, range] = [one, r];
  }
  const moves = best.filter((v, i) => v !== best[i - 1]);
  const path = `: ${moves.slice(0, 24).map((v) => +v.toFixed(2)).join(' ')}`;
  if (range < LEAST[m.what]) return `did not move${path}`;
  if (new Set(best).size < 5) return `switches instead of moving${path}`;
  const leap = Math.max(...best.slice(1).map((v, i) => (when && whole && when[i + 1] - when[i] > 34 ? 0 : Math.abs(v - best[i]))));
  // round and round starts over, which is not a leap; nor is a frame the computer was late with
  if (!m.loops && leap > 0.6 * range) return `leaps ${Math.round((leap / range) * 100)}% of its way in one frame${path}`;
  if (m.loops || m.gone) return null;
  const end = best.slice(-4), off = Math.abs(best.at(-1)! - best[0]);
  if (Math.max(...end) - Math.min(...end) > 0.01 * range) return `has not come to rest${path}`;
  if (m.back && off > 0.05 * range) return `does not come back${path}`;
  if (!m.back && track[0] !== null && off < 0.3 * range) return `ends where it began${path}`;
  return null;
}
