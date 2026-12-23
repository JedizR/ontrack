<!-- You, as one full screen place: who you are, three facts, and every setting. Rows open steps inside the same card. -->
<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import Floating from '$ui/Floating.svelte';
  import Button from '$ui/Button.svelte';
  import Chip from '$ui/Chip.svelte';
  import Count from '$ui/Count.svelte';
  import Row from '$ui/Row.svelte';
  import Segmented from '$ui/Segmented.svelte';
  import Switch from '$ui/Switch.svelte';
  import { cards } from '$ui/cards.svelte';
  import { view } from '$ui/view.svelte';
  import { toast } from '$ui/toast.svelte';
  import Avatar from '$features/friends/Avatar.svelte';
  import ProfileCard from '$features/friends/ProfileCard.svelte';
  import BodyPage from './BodyPage.svelte';
  import Science from './Science.svelte';
  import * as t from '$words';
  import { num } from '$core/format';
  import { V } from '$core/engine';
  import { kgPerWeek, planFor } from '$core/day';
  import { targetsOf } from '$core/replan';
  import { weightText } from '$core/units';
  import { localDayOf, shortDate } from '$core/dates';
  import { FREE_ADVICE_PER_MONTH, FREE_AI_PER_DAY } from '$core/plans';
  import { thaiByLanguage } from '$core/tables/foods';
  import type { Profile } from '$core/records';
  import { db } from '$data/store.svelte';
  import { sync } from '$data/sync.svelte';
  import { session } from '$data/session.svelte';
  import { membership } from '$data/membership.svelte';
  import { prefs, type FontSize, type Theme } from '$data/prefs.svelte';
  import { friends, refreshFriends, waiting } from '$data/friends.svelte';
  import { lunch } from '$data/native';
  import { deleteAccount, exportAll, exportMeals, saveSettings, signOut, syncNow } from '$data/actions';

  type Step = 'main' | 'profile' | 'checkin' | 'science' | 'delete';
  const open = $derived(cards.me || cards.account);
  let step = $state<Step>('main');
  let busy = $state(false), unsent = $state(false), typed = $state(''), error = $state('');
  let page = $state<BodyPage | null>(null);
  let left = 0; // where the main list was scrolled, to come back to

  const social = $derived(db.get('social', 'social'));
  const profile = $derived(db.get('profile', 'profile'));
  const plan = $derived(planFor(db.live('plan'), view.today));
  const targets = $derived(plan && profile ? targetsOf(plan, profile.sex, profile.calorieMode) : null);
  const pace = $derived(plan && profile && plan.goal !== 'maintain' ? t.profile.perWeek(weightText(kgPerWeek(plan, profile.sex, profile.calorieMode), profile.units)) : undefined);
  const email = $derived(session.user?.email ?? '');
  const name = $derived(social?.name ?? email);
  const count = $derived(friends.list.filter((f) => f.status === 'friend').length);
  const days = $derived(new Set(db.live('meal').map((m) => m.data.date)).size); // what was logged, never what was missed
  const requests = $derived(waiting());
  const matches = $derived(!!email && typed.trim().toLowerCase() === email.toLowerCase());
  const offline = $derived(sync.status === 'offline');
  const planLine = $derived.by(() => {
    const b = membership.current, until = b.periodEnd ? shortDate(localDayOf(b.periodEnd)) : '';
    if (!membership.pro) return t.membership.freeLine(num(FREE_AI_PER_DAY), num(FREE_ADVICE_PER_MONTH));
    return b.cancelAt ? t.membership.ends(until) : b.trial ? t.membership.trialEnds(until) : until ? t.membership.renews(until) : undefined;
  });

  $effect(() => { if (open) untrack(() => { step = 'main'; busy = unsent = false; typed = error = ''; left = 0; }); });
  // the friends list is the server's: ask when the page opens
  $effect(() => { if (open && social) untrack(() => void refreshFriends()); });

  const TITLES: Record<Step, string> = { main: t.profile.title, profile: t.settings.profile, checkin: t.settings.checkinDay, science: t.science.title, delete: t.account.delete };
  let scroller: Element | null = null;
  function go(s: Step) {
    if (step === 'main') left = scroller?.scrollTop ?? 0;
    step = s;
  }
  // a step starts at its top; the main list where it was left
  const place = (node: HTMLElement) => { scroller = node.closest('.overflow-y-auto'); if (scroller) scroller.scrollTop = untrack(() => (step === 'main' ? left : 0)); };
  const set = (c: Partial<Profile>) => { if (profile) saveSettings({ ...$state.snapshot(profile), ...c }); };
  const setRemind = (c: Partial<typeof prefs.remind>) => (prefs.remind = { ...prefs.remind, ...c });
  async function leave(force = false) {
    busy = true;
    // reloads the app when it works; stops here when changes could not be sent
    if ((await signOut(force)) === 'unsent') unsent = true;
    busy = false;
  }
  async function remove() {
    if (!matches || busy) return;
    busy = true;
    error = '';
    if ((await deleteAccount()) !== 'ok') error = t.account.deleteFailed;
    busy = false;
  }
  async function share(f: typeof exportAll) { if ((await f()) === 'saved') toast(t.settings.exported); }
  const report = () => (location.href = `mailto:${import.meta.env.VITE_SUPPORT_EMAIL ?? ''}?subject=${encodeURIComponent(t.settings.reportSubject)}&body=${encodeURIComponent(t.settings.reportBody(__APP_VERSION__, navigator.userAgent))}`);
  const openPage = (path: string) => window.open(path, '_blank', 'noopener');

  const THEMES: { value: Theme; label: string }[] = [{ value: 'system', label: t.prefs.system }, { value: 'light', label: t.prefs.light }, { value: 'dark', label: t.prefs.dark }];
  const SIZES: { value: FontSize; label: string }[] = [{ value: 'system', label: t.prefs.system }, { value: 'm', label: t.prefs.m }, { value: 'l', label: t.prefs.l }, { value: 'xl', label: t.prefs.xl }];
  const hour = `${String(V.easyAdds.fromHour).padStart(2, '0')}:00`;
  const fact = 'press flex min-h-16 min-w-0 flex-col items-center justify-center px-1 text-center';
</script>

{#snippet group(title: string, rows: Snippet, line?: string)}
  <section aria-label={title}>
    <h3 class="text-subhead">{title}</h3>
    {#if line}<p class="text-callout text-ink-2 mt-0.5">{line}</p>{/if}
    <div class="mt-1">{@render rows()}</div>
  </section>
{/snippet}
<!-- the label makes the whole row the switch -->
{#snippet toggle(title: string, on: boolean, onchange: (v: boolean) => void, testid: string, caption?: string)}
  <label class="block">
    <Row {title} {caption}>{#snippet trailing()}<Switch checked={on} label={title} {onchange} {testid} />{/snippet}</Row>
  </label>
{/snippet}
{#snippet choice(label: string, control: Snippet)}
  <div class="py-2"><p class="text-body mb-2 font-medium">{label}</p>{@render control()}</div>
{/snippet}

{#snippet you()}
  {#if profile}
    <Row title={t.settings.goal} caption={pace} value={plan ? t.goal[plan.goal] : ''} onclick={() => { cards.goal = true; }} chevron testid="set-goal-open" />
    {#if targets}
      <Row title={t.settings.target} caption={targets.every === undefined ? t.plan.onRest(num(targets.rest)) : undefined} value={num(targets.every ?? targets.training)} unit={t.after.kcal} onclick={() => (cards.how = true)} chevron testid="set-how" />
    {/if}
    <Row title={t.settings.profile} caption={t.settings.profileLine} onclick={() => go('profile')} chevron testid="set-profile" />
    {@render toggle(t.plan.even, profile.calorieMode === 'even', (v) => set({ calorieMode: v ? 'even' : 'matched' }), 'set-even', t.settings.evenLine)}
    <Row title={t.settings.checkinDay} value={t.train.weekdays[profile.checkinWeekday]} onclick={() => go('checkin')} chevron testid="set-checkin" />
    {#snippet units()}<Segmented label={t.settings.units} value={profile!.units} onchange={(v) => set({ units: v })} options={[{ value: 'metric', label: t.body.metric }, { value: 'imperial', label: t.body.imperial }]} />{/snippet}
    {@render choice(t.settings.units, units)}
  {/if}
  {@render toggle(t.settings.thai, prefs.thai ?? thaiByLanguage(), (v) => (prefs.thai = v), 'set-thai', t.settings.thaiLine)}
{/snippet}
{#snippet reminders()}
  {#if __NATIVE__}{@render toggle(t.lunch.row, prefs.remind.lunch, async (v) => { if ((await lunch(v)) !== v) toast(t.lunch.denied); }, 'set-remind-lunch', t.lunch.rowLine)}{/if}
  {@render toggle(t.settings.remindMeal, prefs.remind.meal, (v) => setRemind({ meal: v }), 'set-remind-meal')}
  {#if prefs.remind.meal}
    <Row title={t.settings.remindMealAt} wrap>
      {#snippet trailing()}<input type="time" aria-label={t.settings.remindMealAt} value={prefs.remind.mealAt} onchange={(e) => { if (/^\d\d:\d\d$/.test(e.currentTarget.value)) setRemind({ mealAt: e.currentTarget.value }); }} class="field num w-auto! min-w-32" data-testid="set-remind-at" />{/snippet}
    </Row>
  {/if}
  {@render toggle(t.settings.remindCheckin, prefs.remind.checkin, (v) => setRemind({ checkin: v }), 'set-remind-checkin')}
  {@render toggle(t.settings.remindEasy, prefs.remind.easy, (v) => setRemind({ easy: v }), 'set-remind-easy', t.settings.remindEasyLine(hour))}
{/snippet}
{#snippet look()}
  {#snippet theme()}<Segmented label={t.prefs.theme} bind:value={() => prefs.theme, (v) => (prefs.theme = v)} options={THEMES} />{/snippet}
  {#snippet size()}
    <div class="flex flex-wrap gap-2" role="group" aria-label={t.prefs.textSize} data-testid="set-text-size">
      {#each SIZES as o (o.value)}<Chip selected={prefs.fontSize === o.value} onclick={() => (prefs.fontSize = o.value)}>{o.label}</Chip>{/each}
    </div>
  {/snippet}
  {@render choice(t.prefs.theme, theme)}
  {@render choice(t.prefs.textSize, size)}
{/snippet}
{#snippet data()}
  <Row title={t.settings.exportAll} caption={t.settings.exportAllLine} onclick={() => share(exportAll)} testid="set-export-all" />
  <Row title={t.settings.exportMeals} caption={t.settings.exportMealsLine} onclick={() => share(exportMeals)} testid="set-export-meals" />
  <Row title={t.account.backup} caption={offline ? t.settings.offline : db.pending > 0 ? t.account.waiting(num(db.pending)) : t.account.backedUp} wrap testid="set-backup">
    {#snippet trailing()}
      {#if db.pending > 0 && !offline}<Button size="sm" disabled={sync.status === 'syncing'} onclick={() => syncNow()} data-testid="set-sync">{t.settings.syncNow}</Button>{/if}
    {/snippet}
  </Row>
{/snippet}
{#snippet membershipRows()}
  <Row title={membership.pro ? t.membership.pro : t.membership.free} caption={planLine} onclick={() => { cards.paywall = { from: 'settings' }; }} chevron testid="set-plan" />
{/snippet}
{#snippet about()}
  <Row title={t.science.title} onclick={() => go('science')} chevron testid="set-science" />
  <Row title={t.settings.privacy} onclick={() => openPage('/privacy.html')} chevron testid="set-privacy" />
  <Row title={t.settings.terms} onclick={() => openPage('/terms.html')} chevron testid="set-terms" />
  <Row title={t.settings.report} onclick={report} chevron testid="set-report" />
  <Row title={t.settings.version} value={__APP_VERSION__} testid="set-version" />
{/snippet}

{#snippet footer()}
  {#if step === 'delete'}
    <Button variant="danger" size="lg" full disabled={!matches || busy} onclick={remove} data-testid="delete-confirm-button">{busy ? t.account.deleting : t.account.delete}</Button>
  {:else if page}
    <Button variant="primary" size="lg" full disabled={!page.ready()} onclick={() => page?.save()} data-testid="set-save">{page.label()}</Button>
  {/if}
{/snippet}

<Floating
  bind:open={() => open, (v) => { if (!v) cards.me = cards.account = false; }}
  title={TITLES[step]}
  full
  {step}
  testid="me-sheet"
  footer={step === 'delete' || step === 'profile' ? footer : undefined}
  onback={step !== 'main' && !busy ? () => go('main') : undefined}
  backLabel={t.account.back}
>
  <div {@attach place}>
    {#if step === 'profile'}
      <BodyPage bind:this={page} done={() => go('main')} />
    {:else if step === 'checkin' && profile}
      <p class="text-callout text-ink-2 mb-4">{t.settings.checkinDayLine}</p>
      <div class="flex flex-wrap gap-2" role="group" aria-label={t.settings.checkinDay} data-testid="set-checkin-day">
        {#each t.train.weekdays as day, i (day)}<Chip selected={profile.checkinWeekday === i} onclick={() => set({ checkinWeekday: i })}>{day}</Chip>{/each}
      </div>
    {:else if step === 'science'}
      <Science />
    {:else if step === 'delete'}
      <p class="text-body">{t.account.deleteLead}</p>
      <form class="mt-5 flex flex-col gap-2" onsubmit={(e) => { e.preventDefault(); void remove(); }}>
        <label for="delete-confirm" class="text-caption text-ink-2">{t.account.deleteConfirm}</label>
        <input id="delete-confirm" type="email" autocomplete="off" autocapitalize="off" spellcheck="false" bind:value={typed} class="field" data-testid="delete-confirm" />
      </form>
      <p class="text-callout text-alert mt-3 min-h-5" role="alert">{error}</p>
    {:else}
      <div class="flex flex-col gap-8">
        <div class="flex flex-col gap-4">
          <div class="flex flex-wrap items-center gap-4">
            <Avatar {name} local={social?.photo ?? null} size="lg" />
            <div class="min-w-0 flex-1 basis-40">
              <p class="{social ? 'text-heading truncate' : 'text-subhead break-all'}" data-testid="me-name">{name}</p>
              <p class="text-callout text-ink-2 truncate">{social ? t.social.handle(social.handle) : t.profile.noHandle}</p>
            </div>
            <Button size="sm" onclick={() => { cards.profile = {}; }} data-testid="me-edit">{social ? t.profile.edit : t.profile.setup}</Button>
          </div>
          <div class="grid grid-cols-3">
            <div class={fact} data-testid="me-days"><span class="text-heading num"><Count value={days} /></span><span class="text-caption text-ink-2">{t.profile.days}</span></div>
            <button type="button" class="{fact} active:bg-surface-2 rounded-md" aria-label={[t.social.open, num(count), requests ? t.social.requests(num(requests)) : ''].filter(Boolean).join(', ')} onclick={() => (cards.friends = true)} data-testid="me-friends">
              <span class="text-heading num"><Count value={count} /></span><span class="text-caption text-ink-2">{requests ? t.profile.waiting(num(requests)) : t.profile.friends}</span>
            </button>
            <button type="button" class="{fact} active:bg-surface-2 rounded-md" onclick={() => { cards.paywall = { from: 'settings' }; }} data-testid="me-pro">
              <span class="text-heading">{membership.pro ? t.paywall.badge : t.profile.free}</span><span class="text-caption text-ink-2">{t.profile.plan}</span>
            </button>
          </div>
        </div>
        {@render group(t.settings.you, you)}
        {@render group(t.settings.reminders, reminders, __NATIVE__ ? undefined : t.settings.remindersLine)}
        {@render group(t.settings.look, look)}
        {@render group(t.settings.data, data)}
        {@render group(t.membership.title, membershipRows)}
        {@render group(t.settings.about, about)}
        <div class="flex flex-col items-center gap-1">
          {#if social}<p class="text-callout text-ink-2 max-w-full truncate">{email}</p>{/if}
          {#if unsent}
            <p class="text-callout text-alert text-center" role="alert" data-testid="account-unsent">{t.account.unsent(num(db.pending))}</p>
            <Button variant="danger" full disabled={busy} onclick={() => leave(true)} data-testid="account-signout-anyway">{t.account.signOutAnyway}</Button>
          {:else}
            <Button full disabled={busy} onclick={() => leave()} data-testid="account-signout">{busy ? t.account.signingOut : t.account.signOut}</Button>
          {/if}
          <Button variant="danger" size="sm" disabled={busy} onclick={() => go('delete')} data-testid="account-delete">{t.account.delete}</Button>
        </div>
      </div>
    {/if}
  </div>
</Floating>

<ProfileCard />
