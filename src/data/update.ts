// The service worker, and the word that a new version has taken over this page. The next load is the new one, so Update
// only reloads; until then a chunk this page asks for may be gone from the deploy, and a reload fixes that too.
export function watch(ready: () => void) {
  if (!('serviceWorker' in navigator)) return;
  let had = !!navigator.serviceWorker.controller, stale = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) { stale = true; ready(); } had = true; });
  addEventListener('vite:preloadError', () => { if (stale) location.reload(); });
  navigator.serviceWorker.register('/sw.js').catch((e) => console.error('offline is not ready', e));
}
