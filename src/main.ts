import './app.css';
import { mount } from 'svelte';
import App from './App.svelte';

mount(App, { target: document.getElementById('app')! });

// the end to end tests put data in through the app's own actions
if (import.meta.env.DEV) {
  void Promise.all([import('$data/actions'), import('$data/store.svelte'), import('$data/sync.svelte'), import('$ui/cards.svelte'), import('$data/reads.svelte')]).then(([actions, { db }, { sync }, { cards }, { reads }]) =>
    Object.assign(window, { ontrack: { actions, db, sync, cards, reads } }),
  );
}
