// Instant start. Leaving the app keeps Today as it looks; index.html paints that before any script has loaded, and the live
// page takes its place once the store is open. Only for the same day and the same build; signing out removes it.
const KEY = 'ot-snap';

/** the page on screen came from a snapshot: it is already there, so nothing arrives a second time */
export const snapped = typeof document !== 'undefined' && !!document.getElementById('snap');

export function keep(day: string) {
  const css = document.querySelector('link[rel="stylesheet"]')?.getAttribute('href');
  const page = document.getElementById('app')?.cloneNode(true) as HTMLElement | undefined;
  if (!css || !page) return;
  const live = document.querySelectorAll<HTMLElement>('#app .overflow-x-auto');
  page.querySelectorAll<HTMLElement>('.overflow-x-auto').forEach((e, i) => { e.dataset.left = String(live[i].scrollLeft); }); // where a strip stands is not in its markup
  for (const img of page.querySelectorAll('img[src^="blob:"]')) img.removeAttribute('src'); // a blob ends with its page
  try { localStorage.setItem(KEY, JSON.stringify({ day, css, html: page.innerHTML })); } catch { /* no room: the next start is an ordinary one */ }
}
/** the camera's last view, a few hundred bytes, for its next opening */
export function glimpse(set?: string) {
  try { if (set !== undefined) localStorage.setItem('ot-glimpse', set); return localStorage.getItem('ot-glimpse') ?? ''; } catch { return ''; }
}
export const forget = () => { try { localStorage.removeItem(KEY); localStorage.removeItem('ot-glimpse'); } catch { /* no storage */ } };

/** The live page is ready: swap, and pass on a tap that landed on the snapshot. */
export function swap() {
  const snap = document.getElementById('snap');
  if (!snap) return;
  const app = document.getElementById('app')!;
  app.style.cssText = '';
  snap.remove();
  const hit = snap.dataset.tap ? app.querySelectorAll<HTMLElement>(`[data-testid="${snap.dataset.tap}"]`) : [];
  if (hit.length === 1) hit[0].click(); // one of a list: there is no telling which was meant
}
