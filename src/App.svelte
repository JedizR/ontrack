<script lang="ts">
  // The shell: which place is on screen, which cards can come up, and what a first visit sees instead. Everything but
  // Today is its own chunk, fetched once the first screen is up.
  import { onMount, tick, type Component } from 'svelte';
  import { toast } from '$ui/toast.svelte';
  import { applyFontSize, applyTheme, prefs, type Tab } from '$data/prefs.svelte';
  import { dur, haptic } from '$ui/haptics';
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
  import { checkinWhen } from '$core/checkin-when';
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
  // the installed app, from Xcode or added to the Home Screen, has no landing page: it opens on a welcome of its own
  // (?welcome shows it in a browser)
  const welcome = __NATIVE__ || matchMedia('(display-mode: standalone)').matches || new URLSearchParams(location.search).has('welcome');
  const landing = $derived(onboarding && !welcome && (prefs.draft?.at ?? 'welcome') === 'welcome');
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
    return !!p && checkinWhen(db.live('plan'), p.checkinWeekday, view.today, db.live('checkin').map((r) => r.data.date)).due;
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
  /** come back to, a place stands as it was left: what came in one by one the first time does not come in again */
  const asLeft = (i: number) => { for (const a of panes[i]?.getAnimations({ subtree: true }) ?? []) if (a instanceof CSSAnimation && a.effect?.getTiming().iterations === 1) a.finish(); };
  async function go(i: Tab, d?: 1 | -1) {
    if (rest) await arrive();   // a swipe still on its way lands first
    if (i === prefs.tab) return void scrollTo({ top: 0, behavior: 'smooth' });
    if (i && !(await load(i === 1 ? 'train' : 'progress'))) return;
    const dir = d ?? (i > prefs.tab ? 1 : -1), before = !!panes[i];
    prefs.tab = i;
    view.date = view.today; // a past day is a view of Today; everywhere else the plus logs to today
    scrollTo({ top: 0 });
    await tick();
    if (before) asLeft(i);
    panes[i]?.animate([{ transform: `translateX(${32 * dir}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: dur('--d-settle'), easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
  }
  // under a finger the next place comes in beside this one, and the dock's dot goes along; there is nothing past the ends
  let dragX = $state(0), dragging = $state(false), width = $state(390), top = $state(0);
  let beside = $state<Tab | null>(null), going = $state<Tab | null>(null);
  let track = $state<HTMLElement>(), rest: ReturnType<typeof setTimeout> | undefined;
  async function arrive() {
    clearTimeout(rest);
    rest = undefined;
    dragging = true;
    if (going !== null) { prefs.tab = going; view.date = view.today; scrollTo({ top: 0 }); }
    [dragX, beside, going] = [0, null, null];
    await tick();
    void track?.offsetWidth;   // seen where it is, so that it does not travel there
    dragging = false;
  }
  const swipeOpts = {
    onDrag: (dx: number) => {
      if (rest) void arrive();
      const to = prefs.tab + (dx < 0 ? 1 : -1), there = to === 0 || (to === 1 && !!loaded.train) || (to === 2 && !!loaded.progress);
      if (there && beside !== to) { const before = !!panes[to]; [beside, top] = [to as Tab, scrollY]; seen[to] = true; if (before) void tick().then(() => asLeft(to)); }
      if (!there) beside = null;
      dragging = true;
      dragX = there ? Math.max(-width, Math.min(width, dx)) : dx * 0.18;
    },
    onSwipe: (d: 1 | -1) => {
      if (beside === null) {   // past an end, or a place that has not loaded yet
        const to = prefs.tab + d;
        swipeOpts.onCancel();
        return void (to in TITLES && go(to as Tab, d));
      }
      haptic('tick');
      [dragging, going, dragX] = [false, beside, -d * width];
      rest = setTimeout(arrive, dur('--d-move'));
    },
    onCancel: () => { dragging = false; dragX = 0; rest = setTimeout(arrive, dur('--d-move')); },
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
    <Header title={(going ?? prefs.tab) === 0 && view.past ? dayTitleShort(view.date) : TITLES[going ?? prefs.tab]} sync={MARK[sync.status]} signedIn={!!session.user} onaccount={() => (session.user ? (cards.me = true) : (cards.signin = true))} onfriends={session.user && db.ready ? () => (cards.friends = true) : undefined} requests={waiting()} />
    <main class="flex-1 px-5 pb-[calc(var(--dock-h)+env(safe-area-inset-bottom)+40px)]" use:swipe={swipeOpts}>
      <div class="relative" bind:this={track} bind:clientWidth={null, (w: number) => (width = w + 40)} style:transform={dragX ? `translateX(${dragX}px)` : undefined} style:transition={dragging ? 'none' : 'transform var(--d-move) var(--ease-out)'}>
        {#each [Today, loaded.train, loaded.progress] as Pane, i (i)}
          {#if seen[i] && Pane}<div bind:this={panes[i]} hidden={prefs.tab !== i && beside !== i} class={beside === i ? 'absolute inset-x-0' : ''} style={beside === i ? `top: ${top}px; transform: translateX(${i > prefs.tab ? width : -width}px)` : ''}><Pane /></div>{/if}
        {/each}
      </div>
    </main>
    <Dock tab={going ?? prefs.tab} pull={going === null && beside !== null ? -dragX / width : 0} pulling={dragging} onselect={(i) => void go(i)} onadd={() => (db.ready ? (cards.add = true) : (cards.signin = true))} {swipeOpts} dots={[false, false, checkinDue && prefs.tab !== 2]} away={stack.open} />
  </div>
{/if}

{#if loaded.signin}{@const SignIn = loaded.signin as Component<{ open: boolean; saving: boolean }>}<SignIn bind:open={cards.signin} saving={onboarding && prefs.draft?.at === 'plan'} />{/if}
{#each ['me', 'friends', 'log', 'checkin', 'goal', 'paywall', 'ruler'] as const as part (part)}
  {#if loaded[part]}{@const Part = loaded[part]}<Part />{/if}
{/each}
<!-- the table every card lies on, one for all of them, so going from card to card never shows the page -->
<div class="veil pointer-events-none fixed inset-0 z-40 transition-opacity duration-[var(--d-settle)] {stack.open ? '' : 'opacity-0 delay-150'}" aria-hidden="true" data-testid="veil"></div>
<Toasts />
