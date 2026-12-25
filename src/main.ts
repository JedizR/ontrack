import './app.css';
import { mount } from 'svelte';
import App from './App.svelte';
import { start } from '$data/native';
import { cards, noCards } from '$ui/cards.svelte';
import { picker } from '$ui/picker.svelte';
import { view } from '$ui/view.svelte';
import { prefs } from '$data/prefs.svelte';

mount(App, { target: document.getElementById('app')! });
// the widgets, the icon's menu and the nudge each open their place, from today: what is open goes first
if (__NATIVE__) {
  const to = (open: () => void) => () => { noCards(); picker.finish(null); view.tick(); view.date = view.today; open(); };
  start({
    camera: to(() => { cards.add = true; }),
    write: to(() => { cards.write = {}; }),
    weigh: to(() => { void import('$features/log/weigh').then((m) => m.weighIn(view.today)); }),
    train: to(() => { prefs.tab = 1; }),
    progress: to(() => { prefs.tab = 2; }),
  });
}

// the end to end tests put data in through the app's own actions
if (import.meta.env.DEV) {
  void Promise.all([import('$data/actions'), import('$data/store.svelte'), import('$data/sync.svelte'), import('$ui/cards.svelte'), import('$data/reads.svelte')]).then(([actions, { db }, { sync }, { cards }, { reads }]) =>
    Object.assign(window, { ontrack: { actions, db, sync, cards, reads } }),
  );
}
