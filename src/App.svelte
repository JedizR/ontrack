<script lang="ts">
  import { onMount, tick, type Component } from 'svelte';
  import { toast } from 'svelte-sonner';
  import { prefs, applyTheme, applyLook, applyFontSize, type Tab } from '$data/prefs.svelte';
  import { dur } from '$ui/haptics';
  import { swipe } from '$ui/swipe';
  import * as t from '$words';
  import Header from '$ui/Header.svelte';
  import Dock from '$ui/Dock.svelte';
  import Toasts from '$ui/Toasts.svelte';
  import Today from '$features/today/Today.svelte';
  import { session } from '$data/session.svelte';
  import { sync } from '$data/sync.svelte';
  import { logOpen, sheets } from '$ui/sheets.svelte';
  import { trackKeyboard } from '$ui/keyboard';
  import { view } from '$ui/view.svelte';
  import { dayTitleShort } from '$core/dates';
  import { checkinDueOn } from '$core/progress';
  import { ids } from '$core/records';
  import { picker } from '$ui/picker.svelte';
  import { db } from '$data/store.svelte';
  import { refreshFriends, waiting } from '$data/friends.svelte';
  import { membership } from '$data/membership.svelte';
  import type { SyncState } from '$ui/SyncMark.svelte';

  const TITLES = [t.tabs.today, t.tabs.train, t.tabs.progress];

  // Today ships in the first bundle; the other tabs load once, early, so switching never shows an empty frame
  let Train = $state<Component | null>(null);
  let Progress = $state<Component | null>(null);
  async function loadTab(i: number) {
    if (i === 1 && !Train) Train = (await import('$features/train/Train.svelte')).default;
    if (i === 2 && !Progress) Progress = (await import('$features/progress/Progress.svelte')).default;
  }
  $effect(() => { void loadTab(prefs.tab); });

  // the sign in, account and wheel sheets (and the drawer code under them) load after the first paint, like the tabs
  let SignIn = $state<Component<{ open: boolean; title?: string }> | null>(null);
  let Account = $state<Component<{ open: boolean }> | null>(null);
  let Wheel = $state<Component | null>(null);
  // the Profile page (the person button), which also holds the one Edit profile sheet the food map opens
  let Me = $state<Component | null>(null);
  async function loadSheets() {
    const [s, a, k, m] = await Promise.all([import('$features/signin/SignInSheet.svelte'), import('$features/profile/SettingsSheet.svelte'), import('$ui/WheelSheet.svelte'), import('$features/friends/MeSheet.svelte')]);
    [SignIn, Account, Wheel, Me] = [s.default, a.default, k.default, m.default];
  }
  $effect(() => { if ((sheets.signin || sheets.account || sheets.me || sheets.profile || picker.open) && !SignIn) void loadSheets(); });
  // the logging sheets: Add, Search, Quick add, Meal, How it is calculated and the session menu
  let Log = $state<Component | null>(null);
  const loadLog = async () => { Log ??= (await import('$features/log/LogSheets.svelte')).default; };
  $effect(() => { if (logOpen() && !Log) void loadLog(); });
  // the check-in sheet, from Today's card or Progress
  let Checkin = $state<Component | null>(null);
  const loadCheckin = async () => { Checkin ??= (await import('$features/progress/CheckinSheet.svelte')).default; };
  $effect(() => { if (sheets.checkin && !Checkin) void loadCheckin(); });
  // back from Stripe's Checkout: `?checkout=<session>` is confirmed once signed in, then the address is clean again
  const back = new URLSearchParams(location.search).get('checkout');
  if (back) history.replaceState(history.state, '', location.pathname);
  let returned = back;
  // R5 freemium: the account's plan, read again at each sign in (the confirmation reads it on the way back from
  // Checkout), and when the app comes back after its period ended; the plans sheet, its own chunk
  $effect(() => { if (session.user?.userId) void membership.load(!!returned && returned !== 'cancel'); });
  let Paywall = $state<Component | null>(null);
  $effect(() => { if (sheets.paywall && !Paywall) void import('$features/plans/PaywallSheet.svelte').then((m) => (Paywall = m.default)); });
  $effect(() => {
    if (!returned || !session.user || !db.ready) return;
    const id = returned;
    returned = null;
    if (id !== 'cancel') void membership.confirm(id).then((ok) => {
      if (ok) sheets.paywall = { from: 'welcome' };
      else toast(t.paywall.failed);
    });
  });
  // the owner: the plans after Save the plan, once, on the phone that saved it (never over a Pro account)
  $effect(() => {
    if (!onboarded || !prefs.paywallDue || onboarding) return;
    prefs.paywallDue = false;
    if (!membership.pro) sheets.paywall = { from: 'onboarding' };
  });
  // R5: the goal sheet, from Progress and Profile
  let Goal = $state<Component | null>(null);
  $effect(() => { if (sheets.goal && !Goal) void import('$features/progress/GoalSheet.svelte').then((m) => (Goal = m.default)); });
  const add = () => (db.ready ? (sheets.add = true) : (sheets.signin = true));
  // R2: the check-in waiting is a dot on Progress, where it lives (the bell is gone)
  const checkinDue = $derived.by(() => {
    const p = db.ready ? db.get('profile', 'profile') : undefined;
    return !!p && checkinDueOn(db.live('plan'), p.checkinWeekday, view.today) && !db.get('checkin', ids.checkin(view.today));
  });
  // the food map and friends (S1b): a full screen layer over the shell, its own chunk; MapLibre loads inside it
  let FoodMap = $state<Component | null>(null);
  const loadMap = async () => { FoodMap ??= (await import('$features/friends/FoodMap.svelte')).default; };
  $effect(() => { if (sheets.friends && !FoodMap) loadMap().catch(() => { sheets.friends = false; toast(t.social.mapOffline); }); });
  // the badge: requests waiting, asked once the account has a profile for friends, and again whenever the tab returns
  const social = $derived(db.ready && !!db.get('social', 'social'));
  $effect(() => { if (social && session.user) void refreshFriends(); });

  // First run, and a signed in account with no profile yet, go through onboarding (SCREENS.md section 1). A phone that
  // is signed in but has never pulled shows Today's first load state: the account may already have a plan.
  // While the last user's store opens, the shell: a returning user never sees the landing page flash by.
  const onboarded = $derived(db.ready && !!db.get('profile', 'profile'));
  const pulledOnce = $derived(sync.pulled || (db.ready && db.meta.cursor !== null));
  const onboarding = $derived(db.ready ? !onboarded && pulledOnce && !prefs.draft?.saved : !prefs.lastUser);
  let Onboarding = $state<Component | null>(null);
  $effect(() => {
    if (onboarding && !Onboarding) import('$features/onboarding/Onboarding.svelte').then((m) => (Onboarding = m.default), (e) => console.error('onboarding failed to load', e));
  });
  // L1: before the first question comes the landing page, its own chunk (it replaced Welcome): a signed-out visitor with
  // no draft, one who came back from the first question, or an account with no plan yet. Onboarding loads beside it
  const landing = $derived(onboarding && (prefs.draft?.at ?? 'welcome') === 'welcome');
  let Landing = $state<Component | null>(null);
  $effect(() => {
    if (landing && !Landing) import('$features/landing/Landing.svelte').then((m) => (Landing = m.default), (e) => console.error('the landing page failed to load', e));
  });
  // a draft meets the account after sign in: it becomes the plan, or the account's own plan wins
  $effect(() => {
    if (db.ready && sync.pulledNow && prefs.draft) import('$features/onboarding/settle').then((m) => m.settle(), (e) => console.error('the plan could not be saved', e));
  });

  // U2: a tab stays mounted once opened, so coming back is instant and its arrival motion (Progress's line and bars,
  // the counts) does not replay (DESIGN.md section 10 rule 7). The others wait hidden, out of layout and of reach
  const seen = $state([false, false, false]);
  $effect.pre(() => { seen[prefs.tab] = true; });
  const panes: HTMLElement[] = $state([]);
  // tab changes slide in from the side the finger came from; swiping wraps around
  async function go(i: Tab, d?: 1 | -1) {
    if (i === prefs.tab) return;
    await loadTab(i);
    const dir = d ?? (i > prefs.tab ? 1 : -1);
    prefs.tab = i;
    view.date = view.today; // a past day is a Today view; elsewhere the plus logs to today
    scrollTo({ top: 0 });
    await tick();
    const ms = dur('--d-settle');
    if (ms) panes[i]?.animate([{ translate: `${40 * dir}px 0`, opacity: 0.2 }, { translate: '0 0', opacity: 1 }], { duration: ms, easing: getComputedStyle(document.documentElement).getPropertyValue('--ease-out') });
  }
  let dragX = $state(0);
  let dragging = $state(false);
  const swipeOpts = {
    onDrag: (dx: number) => { dragging = true; dragX = dx * 0.4; },
    onSwipe: (d: 1 | -1) => { dragging = false; dragX = 0; void go(((prefs.tab + d + 3) % 3) as Tab, d); },
    onCancel: () => { dragging = false; dragX = 0; },
  };

  // the header's dot: an expired session and a failing sync both need attention
  const MARK: Record<typeof sync.status, SyncState> = { idle: 'idle', syncing: 'syncing', offline: 'offline', error: 'attention', auth: 'attention' };

  // the iOS keyboard covers the bottom of the page: sheets and the onboarding bar lift by it (R1)
  onMount(() => trackKeyboard());
  onMount(() => {
    applyTheme();
    applyLook();
    applyFontSize();
    void session.boot();
    const preload = setTimeout(() => { void loadTab(1); void loadTab(2); loadSheets().catch(() => undefined); loadLog().catch(() => undefined); }, 800); // a failed preload retries on first open
    // a tab can stay open past midnight: Today follows the calendar when it comes back
    const tick = () => { if (document.visibilityState === 'visible') view.tick(); };
    const back = () => {
      if (document.visibilityState !== 'visible' || !session.user) return;
      if (social) void refreshFriends();
      if (membership.stale) void membership.load();
    };
    document.addEventListener('visibilitychange', tick);
    document.addEventListener('visibilitychange', back);
    const clock = setInterval(() => { tick(); back(); }, 60_000); // a request or an answer from a friend arrives without a reload

    if (import.meta.env.PROD) {
      // U2: a new version has taken over this page (vite.config.ts): the next load is the new one, so Update just reloads.
      // Until then a lazy chunk this page asks for may be gone from the deploy, and a reload fixes that too
      let stale = false;
      window.addEventListener('vite:preloadError', () => { if (stale) location.reload(); });
      import('virtual:pwa-register').then(({ registerSW }) => {
        registerSW({
          onNeedReload() {
            stale = true;
            toast(t.update.ready, { id: 'update', duration: Infinity, action: { label: t.update.action, onClick: () => location.reload() } });
          },
        });
      });
    }
    return () => { clearTimeout(preload); clearInterval(clock); document.removeEventListener('visibilitychange', tick); document.removeEventListener('visibilitychange', back); };
  });
</script>

{#if landing}
  {#if Landing}<Landing />{/if}
{:else if onboarding}
  {#if Onboarding}<Onboarding />{/if}
{:else}
<!-- svh: the height with Safari's toolbars showing, so nothing reflows when they collapse -->
<!-- inert under the food map, a modal layer over the shell -->
<div class="bg-canvas relative mx-auto flex min-h-svh w-full max-w-[480px] flex-col overflow-x-clip" inert={!!FoodMap && sheets.friends}>
  <Header
    title={prefs.tab === 0 && view.past ? dayTitleShort(view.date) : TITLES[prefs.tab]}
    sync={MARK[sync.status]}
    signedIn={!!session.user}
    onaccount={() => (session.user ? (sheets.me = true) : (sheets.signin = true))}
    onfriends={session.user && db.ready ? () => (sheets.friends = true) : undefined}
    requests={waiting()}
  />

  <!-- flex-1: the whole area between header and dock takes swipes, not just the content -->
  <!-- the content ends clear of the dock, which floats 12 above the safe area -->
  <main class="flex-1 px-4 pb-[calc(var(--dock-h)+12px+env(safe-area-inset-bottom)+24px)]" use:swipe={swipeOpts}>
    <div style="transform: translateX({dragX}px); transition: {dragging ? 'none' : 'transform var(--d-settle) var(--ease-out)'}">
      {#each [Today, Train, Progress] as Pane, i (i)}
        {#if seen[i] && Pane}
          {@const on = prefs.tab === i}
          <div bind:this={panes[i]} hidden={!on}><Pane /></div>
        {/if}
      {/each}
    </div>
  </main>

  <Dock tab={prefs.tab} onselect={(i) => void go(i)} onadd={add} {swipeOpts} dots={[false, false, checkinDue && prefs.tab !== 2]} />
</div>
{/if}

{#if SignIn}<SignIn bind:open={sheets.signin} title={onboarding && prefs.draft?.at === 'plan' ? t.signin.save : t.signin.welcomeBack} />{/if}
{#if Account}<Account bind:open={sheets.account} />{/if}
{#if Me}<Me />{/if}
{#if Log}<Log />{/if}
{#if Wheel}<Wheel />{/if}
{#if Checkin}<Checkin />{/if}
{#if Goal}<Goal />{/if}
{#if Paywall}<Paywall />{/if}
{#if FoodMap && sheets.friends}<FoodMap />{/if}
<Toasts />
