<script lang="ts">
  // The shell: which place is on screen, which cards can come up, and what a first visit sees instead. Everything but
  // Today is its own chunk, fetched once the first screen is up.
  import { onMount, tick, type Component } from 'svelte';
  import { toast } from '$ui/toast.svelte';
  import { applyFontSize, applyTheme, prefs, type Tab } from '$data/prefs.svelte';
  import { dur } from '$ui/haptics';
  import { swipe } from '$ui/swipe';
  import * as t from '$words';
  import Header from '$ui/Header.svelte';
  import Dock from '$ui/Dock.svelte';
  import Toasts from '$ui/Toasts.svelte';
  import { cards, logOpen, noCards } from '$ui/cards.svelte';
  import { stack } from '$ui/stage.svelte';
  import { trackKeyboard } from '$ui/keyboard';
  import { view } from '$ui/view.svelte';
  import { forget, keep, swap } from '$ui/snap';
  import { picker } from '$ui/picker.svelte';
  import type { SyncState } from '$ui/SyncMark.svelte';
  import { session } from '$data/session.svelte';
  import { sync } from '$data/sync.svelte';
  import { reads } from '$data/reads.svelte';
  import { db } from '$data/store.svelte';
  import { friends, refreshFriends, waiting } from '$data/friends.svelte';
  import { membership } from '$data/membership.svelte';
  import { dayTitleShort } from '$core/dates';
  import { checkinDueOn } from '$core/progress';
  import { ids } from '$core/records';
  import Today from '$features/today/Today.svelte';

  // ----- what loads, and when: a part is fetched the first time it is needed, and quietly ahead of that -----
  type Part = keyof typeof PARTS;
  const PARTS = {
    train: () => import('$features/train/Train.svelte'),
    progress: () => import('$features/progress/Progress.svelte'),
    log: () => import('$features/log/LogCards.svelte'),
    ruler: () => import('$ui/RulerCard.svelte'),
    me: () => import('$features/profile/Me.svelte'),
    friends: () => import('$features/friends/Friends.svelte'),
    signin: () => import('$features/signin/SignInCard.svelte'),
    checkin: () => import('$features/progress/CheckinCard.svelte'),
    goal: () => import('$features/progress/GoalCard.svelte'),
    paywall: () => import('$features/plans/PaywallCard.svelte'),
    onboarding: () => import('$features/onboarding/Onboarding.svelte'),
    landing: () => import('$features/landing/Landing.svelte'),
  };

  let loaded = $state.raw<Partial<Record<Part, Component>>>({});
  async function load(part: Part, ahead = false) {
    if (loaded[part]) return true;
    try { const m = (await PARTS[part]()) as { default: Component }; loaded = { ...loaded, [part]: m.default }; return true; }
    catch (e) {
      console.error(`${part} did not load`, e);
      if (!ahead) { noCards(); picker.finish(null); toast(t.toast.notLoaded); }
      return false;
    }
  }
  $effect(() => { if (prefs.tab) void load(prefs.tab === 1 ? 'train' : 'progress'); });
  $effect(() => { if (logOpen()) void load('log'); });
  $effect(() => { if (picker.open) void load('ruler'); });
  $effect(() => { if (cards.me || cards.account || cards.profile) void load('me'); });
  $effect(() => { if (cards.friends) void load('friends'); });
  $effect(() => { if (cards.signin) void load('signin'); });
  $effect(() => { if (cards.checkin) void load('checkin'); });
  $effect(() => { if (cards.goal) void load('goal'); });
  $effect(() => { if (cards.paywall) void load('paywall'); });

  // ----- a first visit: the landing page, then the questions. A returning visitor never sees either flash by -----
  const onboarded = $derived(db.ready && !!db.get('profile', 'profile'));
  const pulled = $derived(sync.pulled || (db.ready && db.meta.cursor !== null));
  const onboarding = $derived(db.ready ? !onboarded && pulled && !prefs.draft?.saved : !prefs.lastUser);
  const landing = $derived(onboarding && (prefs.draft?.at ?? 'welcome') === 'welcome');
  $effect(() => { if (landing) void load('landing'); });
  $effect(() => { if (onboarding) void load('onboarding'); });
  // answers given before signing in meet the account: they become the plan, or the account's own plan wins
  $effect(() => { if (db.ready && sync.pulledNow && prefs.draft) import('$features/onboarding/settle').then((m) => m.settle(), (e) => console.error('the plan could not be saved', e)); });

  // ----- the plan this account is on -----
  $effect(() => { if (session.user?.userId) void membership.load(!!returned && returned !== 'cancel'); });
  // back from Checkout: confirmed once signed in, then the address is clean again
  const back = new URLSearchParams(location.search).get('checkout');
  if (back) history.replaceState(history.state, '', location.pathname);
  let returned = back;
  $effect(() => {
    if (!returned || !session.user || !db.ready) return;
    const id = returned;
    returned = null;
    if (id !== 'cancel') void membership.confirm(id).then((ok) => { if (ok) cards.paywall = { from: 'welcome' }; else toast(t.paywall.failed); });
  });
  $effect(() => {
    if (!onboarded || !prefs.paywallDue || onboarding) return;
    prefs.paywallDue = false;
    if (!membership.pro) cards.paywall = { from: 'onboarding' };
  });

  // ----- places -----
  const TITLES = [t.tabs.today, t.tabs.train, t.tabs.progress];
  const checkinDue = $derived.by(() => {
    const p = db.ready ? db.get('profile', 'profile') : undefined;
    return !!p && checkinDueOn(db.live('plan'), p.checkinWeekday, view.today) && !db.get('checkin', ids.checkin(view.today));
  });
  const social = $derived(db.ready && !!db.get('social', 'social'));
  $effect(() => { if (social && session.user) { void refreshFriends(); void load('friends', true); } });
  // a friend's link opens the friends place, once, after whatever is up already
  let shown = false;
  $effect(() => { if (friends.invited && onboarded && !onboarding && session.user && !stack.open && !shown) { shown = true; cards.friends = true; } });
  // Today as it was left is what the next start paints first (snap.ts)
  $effect(() => { if (db.ready || session.ready || onboarding) void tick().then(swap); });
  $effect(() => { if (session.ready && !db.ready) forget(); });
  // plates that were waiting when the app last closed
  $effect(() => { if (session.ready && db.ready) { void reads.resume(); return () => reads.clear(); } });

  // a place stays once opened, so coming back is instant; the others wait out of layout and out of reach
  const seen = $state([false, false, false]);
  $effect.pre(() => { seen[prefs.tab] = true; });
  const panes: HTMLElement[] = $state([]);
  async function go(i: Tab, d?: 1 | -1) {
    if (i === prefs.tab) return void scrollTo({ top: 0, behavior: 'smooth' });
    if (i && !(await load(i === 1 ? 'train' : 'progress'))) return;
    const dir = d ?? (i > prefs.tab ? 1 : -1);
    prefs.tab = i;
    view.date = view.today; // a past day is a view of Today; everywhere else the plus logs to today
    scrollTo({ top: 0 });
    await tick();
    panes[i]?.animate([{ transform: `translateX(${32 * dir}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: dur('--d-settle'), easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
  }
  let dragX = $state(0), dragging = $state(false);
  const swipeOpts = {
    onDrag: (dx: number) => { dragging = true; dragX = dx * 0.35; },
    // the next place comes in from where the finger was going; what the finger moved is put back unseen
    onSwipe: (d: 1 | -1) => void go(((prefs.tab + d + 3) % 3) as Tab, d).then(() => { dragX = 0; return tick(); }).then(() => (dragging = false)),
    onCancel: () => { dragging = false; dragX = 0; },
  };
  const MARK: Record<typeof sync.status, SyncState> = { idle: 'idle', syncing: 'syncing', offline: 'offline', error: 'attention', auth: 'attention' };

  onMount(() => trackKeyboard());
  onMount(() => {
    applyTheme();
    applyFontSize();
    void session.boot();
    const ahead = setTimeout(() => { for (const p of ['log', 'ruler', 'train', 'progress', 'me'] as const) void load(p, true); }, 700);
    // a tab can stay open past midnight, and a friend's answer can arrive without a reload
    const wake = () => {
      if (document.visibilityState !== 'visible') { if (onboarded && !onboarding && !prefs.tab && !stack.open && !view.past) keep(view.today); return; }
      view.tick();
      if (!session.user) return;
      if (social) void refreshFriends();
      if (membership.stale) void membership.load();
    };
    document.addEventListener('visibilitychange', wake);
    const clock = setInterval(wake, 60_000);
    if (import.meta.env.PROD && !__NATIVE__) void import('$data/update').then((m) => m.watch(() => toast(t.update.ready, { id: 'update', duration: Infinity, action: { label: t.update.action, onClick: () => location.reload() } })));
    return () => { clearTimeout(ahead); clearInterval(clock); document.removeEventListener('visibilitychange', wake); };
  });
</script>

{#if landing}
  {#if loaded.landing}{@const Landing = loaded.landing}<Landing />{/if}
{:else if onboarding}
  {#if loaded.onboarding}{@const Onboarding = loaded.onboarding}<Onboarding />{/if}
{:else}
  <!-- svh: the height with Safari's bars showing, so nothing moves when they go -->
  <div class="bg-canvas relative mx-auto flex min-h-svh w-full max-w-[480px] flex-col overflow-x-clip" inert={stack.open} data-testid="shell">
    <Header title={prefs.tab === 0 && view.past ? dayTitleShort(view.date) : TITLES[prefs.tab]} sync={MARK[sync.status]} signedIn={!!session.user} onaccount={() => (session.user ? (cards.me = true) : (cards.signin = true))} onfriends={session.user && db.ready ? () => (cards.friends = true) : undefined} requests={waiting()} />
    <main class="stage flex-1 px-5 pb-[calc(var(--dock-h)+env(safe-area-inset-bottom)+40px)]" data-behind={stack.open || undefined} use:swipe={swipeOpts}>
      <div style="transform: translateX({dragX}px); transition: {dragging ? 'none' : 'transform var(--d-settle) var(--ease-out)'}">
        {#each [Today, loaded.train, loaded.progress] as Pane, i (i)}
          {#if seen[i] && Pane}<div bind:this={panes[i]} hidden={prefs.tab !== i}><Pane /></div>{/if}
        {/each}
      </div>
    </main>
    <Dock tab={prefs.tab} onselect={(i) => void go(i)} onadd={() => (db.ready ? (cards.add = true) : (cards.signin = true))} {swipeOpts} dots={[false, false, checkinDue && prefs.tab !== 2]} away={stack.open} />
  </div>
{/if}

{#if loaded.signin}{@const SignIn = loaded.signin as Component<{ open: boolean; title?: string }>}<SignIn bind:open={cards.signin} title={onboarding && prefs.draft?.at === 'plan' ? t.signin.save : t.signin.welcomeBack} />{/if}
{#each ['me', 'friends', 'log', 'checkin', 'goal', 'paywall', 'ruler'] as const as part (part)}
  {#if loaded[part]}{@const Part = loaded[part]}<Part />{/if}
{/each}
<Toasts />

<style>
  /* the page steps back while a card is up, from the middle of what is on screen */
  .stage { transform-origin: 50% calc(var(--y, 0px) + 45svh); transition: scale var(--d-move) var(--spring), opacity var(--d-settle) var(--ease-out); }
  .stage[data-behind] { scale: 0.965; }
</style>
