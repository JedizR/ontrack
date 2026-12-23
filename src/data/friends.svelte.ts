// Friends as the server last answered: who they are, what they share, and which days they show. The header's dot, the
// friends place and the profile read this one copy.
import { untrack } from 'svelte';
import { friendWeeks, listFriends, mapMeals, showWeek, type SocialError } from './actions';
import type { Friend, SharedMeal } from './backend/types';
import { db } from './store.svelte';
import { SERVER } from './native';
import { session } from './session.svelte';
import { sync } from './sync.svelte';
import { titleOf, totals } from '$core/day';
import { today } from '$core/dates';
import { weekOf } from '$core/friends';
import { HANDLE } from '$core/records';
import * as t from '$words';

export const friends = $state({
  list: [] as Friend[],
  status: 'idle' as 'idle' | 'loading' | 'ready' | SocialError,
  /** what the server holds of the meals you all share, newest first; `shared()` has yours from this phone */
  meals: [] as SharedMeal[],
  /** the days each person who shows them logged this week, by id; yours is there while you show yours. null: no board (yet) */
  weeks: null as Record<string, string[]> | null,
  /** the handle in a friend's link, until it is used */
  invited: invitation(),
});

/** A friend's link is /?friend=nan_eats. It is kept until the friends place opens, through a sign-up if it takes one. */
function invitation(): string | null {
  if (typeof location === 'undefined') return null;
  try {
    const handle = new URLSearchParams(location.search).get('friend');
    if (handle && HANDLE.test(handle)) {
      localStorage.setItem('ot-friend', handle);
      history.replaceState(history.state, '', location.pathname);
    }
    return localStorage.getItem('ot-friend');
  } catch { return null; } // no storage
}
export const linkOf = (handle: string) => `${__NATIVE__ ? SERVER : location.origin}/?friend=${handle}`;
export function useInvite() {
  const handle = friends.invited;
  friends.invited = null;
  try { localStorage.removeItem('ot-friend'); } catch { /* no storage */ }
  return handle;
}

export const me = () => session.user?.userId ?? '';
/** What waits for you: requests, and a link you opened. */
export const waiting = () => friends.list.filter((f) => f.status === 'incoming').length + (friends.invited ? 1 : 0);

let run = 0; // an answer older than the latest ask is dropped
let noBoard = false;
export async function refreshFriends() {
  const mine = ++run;
  // called from effects: reading the status here must not make them run again
  untrack(() => { if (friends.status !== 'ready') friends.status = 'loading'; });
  const [r, w] = await Promise.all([listFriends(), noBoard ? null : friendWeeks()]);
  if (mine !== run) return;
  if (r.ok) friends.list = r.value;
  friends.status = r.ok ? 'ready' : r.error;
  if (w?.ok) { friends.weeks = w.value; noBoard = !w.value; }
}

let asked = 0;
/** shortcut: one query for the whole world, the newest 500; ask for the box in view once friends share more than that */
export async function refreshMeals() {
  const mine = ++asked;
  const r = await mapMeals({ south: -90, west: -180, north: 90, east: 180 });
  if (mine === asked && r.ok) friends.meals = r.value;
}

/** Every shared meal, newest first. Yours come from the phone: at once, offline, and gone the moment you stop sharing. */
export function shared(): SharedMeal[] {
  const mine = db.live('meal').filter((r) => r.data.share && r.data.thumb).map(({ id, data: m }): SharedMeal => {
    const { kcal, protein, carbs, fat } = totals(m.items);
    return { owner: me(), mealId: id, ...m.share!, takenAt: m.at, title: titleOf(m), kcal, protein, carbs, fat, photo: null };
  });
  return [...mine, ...friends.meals.filter((m) => m.owner !== me())].sort((a, b) => b.takenAt.localeCompare(a.takenAt));
}

/** Who someone is on screen: a name, the name their initial comes from, and a photo on the server or on this phone. */
export type Who = { id: string; name: string; initial: string; path: string | null; local: string | null };
export function whoOf(id: string): Who {
  const s = db.get('social', 'social'), f = friends.list.find((p) => p.id === id);
  return id === me() ? { id, name: t.social.you, initial: s?.name ?? t.social.you, path: null, local: s?.photo ?? null } : { id, name: f?.name ?? '', initial: f?.name ?? '', path: f?.photo ?? null, local: null };
}

// ----- the board: your days, for the friends who show theirs -----
function myDays() {
  const logged = new Set(db.live('meal').map((r) => r.data.date));
  return weekOf(today()).filter((d) => logged.has(d));
}
/** On or off: at once here, and back as it was when the server could not be told. */
export async function showMyDays(on: boolean): Promise<SocialError | null> {
  const was = friends.weeks, days = myDays();
  run++; // an answer from before this is out of date
  friends.weeks = on ? { [me()]: days } : {};
  const r = await showWeek(on ? days : null);
  if (!r.ok) friends.weeks = was;
  void refreshFriends();
  return r.ok ? null : r.error;
}
// your row follows your days: a day's first meal, its last one deleted, a new week. Only once this phone holds the
// account's meals, so a new phone never sends an empty week; what fails goes again after the next refresh
if (typeof window !== 'undefined') $effect.root(() => {
  $effect(() => {
    const id = me(), sent = friends.weeks?.[id];
    if (!sent || !sync.pulledNow) return;
    const days = myDays();
    if (days.join() !== sent.join()) untrack(() => void showWeek(days).then((r) => { if (r.ok && friends.weeks?.[id]) friends.weeks[id] = days; }));
  });
});
