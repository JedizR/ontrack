<!-- Settings, one calm place: who you are, then a row for each thing with how it is set now beside it, so most questions are
     answered without a tap. A row opens one page inside the same card, never two; what is one tap to change changes in its row. -->
<script lang="ts">
  import { tick, untrack, type Snippet } from 'svelte';
  import { quintOut } from 'svelte/easing';
  import { fade, fly, scale } from 'svelte/transition';
  import ALargeSmall from '@lucide/svelte/icons/a-large-small';
  import Bell from '@lucide/svelte/icons/bell';
  import CalendarCheck from '@lucide/svelte/icons/calendar-check';
  import CircleHelp from '@lucide/svelte/icons/circle-question-mark';
  import Dumbbell from '@lucide/svelte/icons/dumbbell';
  import FolderDown from '@lucide/svelte/icons/folder-down';
  import Infinite from '@lucide/svelte/icons/infinity';
  import Lock from '@lucide/svelte/icons/lock';
  import LogOut from '@lucide/svelte/icons/log-out';
  import PersonStanding from '@lucide/svelte/icons/person-standing';
  import Target from '@lucide/svelte/icons/target';
  import Utensils from '@lucide/svelte/icons/utensils';
  import Floating from '$ui/Floating.svelte';
  import Button from '$ui/Button.svelte';
  import Count from '$ui/Count.svelte';
  import DayPicker from '$ui/DayPicker.svelte';
  import Facts from '$ui/Facts.svelte';
  import Row from '$ui/Row.svelte';
  import Segmented from '$ui/Segmented.svelte';
  import Switch from '$ui/Switch.svelte';
  import { cards } from '$ui/cards.svelte';
  import { dur } from '$ui/haptics';
  import { view } from '$ui/view.svelte';
  import { toast } from '$ui/toast.svelte';
  import Avatar from '$features/friends/Avatar.svelte';
  import ProfileCard from '$features/friends/ProfileCard.svelte';
  import { say } from '$features/friends/say';
  import BodyPage from './BodyPage.svelte';
  import Science from './Science.svelte';
  import * as t from '$words';
  import { num } from '$core/format';
  import { V } from '$core/engine';
  import { moves } from '$core/replan';
  import { heightText, weightText } from '$core/units';
  import { addDays, localDayOf, shortDate, yearOf, type DayEnd } from '$core/dates';
  import { thaiByLanguage } from '$core/tables/foods';
  import type { Profile } from '$core/records';
  import { dayOn } from '$data/day';
  import { db } from '$data/store.svelte';
  import { sync } from '$data/sync.svelte';
  import { session } from '$data/session.svelte';
  import { membership } from '$data/membership.svelte';
  import { prefs, type FontSize, type Theme } from '$data/prefs.svelte';
  import { friends, me, refreshFriends, showMyDays, waiting } from '$data/friends.svelte';
  import { lunch } from '$data/native';
  import { reads } from '$data/reads.svelte';
  import { deleteAccount, exportAll, exportMeals, saveSettings, saveSocial, signOut, syncNow } from '$data/actions';

  const s = t.settings;
  const TITLES = { main: t.profile.title, body: s.body, food: s.food, reminders: s.reminders, look: s.look, photos: s.photos, data: s.data, about: s.about };
  type Step = keyof typeof TITLES;
  const open = $derived(cards.me || cards.account);
  let step = $state<Step>('main');
  let busy = $state(false), unsent = $state(false), picking = $state(false);
  let deleting = $state(false), typed = $state(''), error = $state('');
  let page = $state<BodyPage | null>(null);

  // ----- how everything is set now -----
  const social = $derived(db.get('social', 'social'));
  const profile = $derived(db.get('profile', 'profile'));
  const sessions = $derived(db.get('program', 'program')?.sessions ?? []);
  const meals = $derived(db.live('meal'));
  const email = $derived(session.user?.email ?? '');
  const days = $derived(new Set(meals.map((m) => m.data.date)).size); // what was logged, never what was missed
  const count = $derived(friends.list.filter((f) => f.status === 'friend').length);
  const requests = $derived(waiting());
  // the number Today shows. A goal changed today counts from tomorrow, so then the row says tomorrow's, at once
  const goal = $derived.by(() => {
    const now = dayOn(view.today), next = dayOn(addDays(view.today, 1));
    return now && next && moves(now.plan, next.plan) ? { ...next, when: t.after.kcalTomorrow } : now && { ...now, when: t.after.kcalToday };
  });
  const kg = $derived(db.live('weight').map((r) => r.data).filter((w) => w.date <= view.today).sort((a, b) => a.date.localeCompare(b.date)).at(-1)?.kg ?? goal?.plan.weightKg);
  const program = $derived(db.get('program', 'program')?.name || (sessions.length ? s.daysAWeek(num(new Set(sessions.map((x) => x.weekday)).size)) : s.noTraining));
  const gaining = $derived(goal?.plan.goal === 'gain');   // easy foods are only offered then
  const reminders = $derived([prefs.remind.checkin, gaining && prefs.remind.easy, __NATIVE__ && prefs.remind.lunch].filter(Boolean).length);
  const shared = $derived(meals.filter((m) => m.data.share && m.data.thumb).length);
  const pro = $derived.by(() => {
    const b = membership.current, until = b.periodEnd ? shortDate(localDayOf(b.periodEnd)) : '';
    return !membership.pro ? t.membership.free : !until ? t.membership.on : b.cancelAt ? t.membership.ends(until) : b.trial ? t.membership.trialEnds(until) : t.membership.renews(until);
  });
  const offline = $derived(sync.status === 'offline');
  const matches = $derived(!!email && typed.trim().toLowerCase() === email.toLowerCase());
  const HOURS = [0, 2, 3, 4].map((value) => ({ value: value as DayEnd, label: value ? `0${value}:00` : s.midnight }));
  const THEMES: { value: Theme; label: string }[] = [{ value: 'system', label: t.prefs.system }, { value: 'light', label: t.prefs.light }, { value: 'dark', label: t.prefs.dark }];
  const SIZES: { value: FontSize; label: string }[] = [{ value: 'system', label: t.prefs.system }, { value: 'm', label: t.prefs.m }, { value: 'l', label: t.prefs.l }, { value: 'xl', label: t.prefs.xl }];
  const evening = `${V.easyAdds.fromHour}:00`;

  $effect(() => { if (open) untrack(() => { step = 'main'; busy = unsent = picking = deleting = false; typed = error = ''; }); });
  // the friends list is the server's: ask when the page opens
  $effect(() => { if (open && social) untrack(() => void refreshFriends()); });

  function go(to: Step) {
    picking = false;
    step = to;
  }

  // ----- changing things -----
  const set = (c: Partial<Profile>) => { if (profile) saveSettings({ ...$state.snapshot(profile), ...c }); };
  const setRemind = (c: Partial<typeof prefs.remind>) => (prefs.remind = { ...prefs.remind, ...c });
  // the row turns into its seven days, and back once one is picked
  let back: ReturnType<typeof setTimeout>;
  let row = $state<HTMLElement>();
  function picked() {
    clearTimeout(back);
    back = setTimeout(async () => { picking = false; await tick(); row?.querySelector<HTMLElement>('[data-testid=set-checkin]')?.focus({ preventScroll: true }); }, 650);
  }
  $effect(() => () => clearTimeout(back));
  async function showProgram(on: boolean) {
    if (!social) return;
    const r = await saveSocial({ handle: social.handle, name: social.name, showProgram: on });
    if (r === 'ok') void syncNow(); else toast(t.social.actionFailed);
  }
  function train() {
    cards.me = cards.account = false;
    prefs.tab = 1;
  }
  async function leave(force = false) {
    busy = true;
    // reloads the app when it works; stops here when changes could not be sent
    if ((!force && reads.waiting) || (await signOut(force)) === 'unsent') unsent = true;
    busy = false;
  }
  async function remove() {
    if (!matches || busy) return;
    busy = true;
    error = '';
    if ((await deleteAccount()) !== 'ok') error = t.account.deleteFailed;
    busy = false;
  }
  async function share(f: typeof exportAll) { if ((await f()) === 'saved') toast(s.exported); }
  const report = () => (location.href = `mailto:${import.meta.env.VITE_SUPPORT_EMAIL ?? ''}?subject=${encodeURIComponent(s.reportSubject)}&body=${encodeURIComponent(s.reportBody(__APP_VERSION__, navigator.userAgent))}`);
  const openPage = (path: string) => window.open(path, '_blank', 'noopener');
  const fact = 'grid min-h-14 content-center text-left';
</script>

<!-- the icon on the axis, the words on the text line, how it is set now at the gutter; at large text that drops below -->
{#snippet setting(Icon: typeof Bell, title: string, value: Snippet | string, onclick: () => void, testid: string)}
  <button type="button" class="active:bg-surface-2 -mx-3 flex min-h-14 w-[calc(100%+1.5rem)] items-center gap-3 rounded-md px-3 text-left transition-colors duration-[var(--d-press)]" {onclick} data-testid={testid}>
    <span class="grid w-12 flex-none place-items-center"><Icon size={22} strokeWidth={1.9} aria-hidden="true" /></span>
    <span class="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 py-2">
      <span class="text-body font-medium">{title}</span>
      <span class="text-callout num text-ink-2 min-w-0 break-words">{#if typeof value === 'function'}{@render value()}{:else}{value}{/if}</span>
    </span>
  </button>
{/snippet}
<!-- the label makes the whole row the switch -->
{#snippet toggle(title: string, on: boolean, onchange: (v: boolean) => void, testid: string, caption?: string)}
  <label class="block">
    <Row {title} {caption}>{#snippet trailing()}<Switch checked={on} label={title} {onchange} {testid} />{/snippet}</Row>
  </label>
{/snippet}
{#snippet choice(label: string, control: Snippet, line?: string)}
  <section><h3 class="text-subhead">{label}</h3>{#if line}<p class="text-callout text-ink-2 mt-0.5">{line}</p>{/if}<div class="mt-2">{@render control()}</div></section>
{/snippet}

<!-- the payoff over the action, once there is something to save -->
{#snippet footer()}
  {#if page}
    {@const target = page.target()}
    <div in:fly|global={{ y: 48, duration: dur('--d-move'), easing: quintOut }}>
      <p class="text-callout text-ink-2 num mb-2 text-center" aria-live="polite" data-testid="set-target">
        {#if target}{s.newTarget} <b class="text-ink font-medium"><Count value={target.kcal} /></b> {target.unit}{:else}{s.targetSame}{/if}
      </p>
      <Button variant="primary" size="lg" full onclick={() => page?.save()} data-testid="set-save">{page.label()}</Button>
    </div>
  {/if}
{/snippet}

<!-- the page under a row -->
{#snippet under()}
  {#if step === 'body'}
    <BodyPage bind:this={page} done={() => go('main')} />
  {:else if step === 'food'}
    <div class="flex flex-col gap-7">
      {#if profile}
        {#snippet units()}<Segmented label={s.units} value={profile!.units} onchange={(v) => set({ units: v })} options={[{ value: 'metric', label: t.body.metric }, { value: 'imperial', label: t.body.imperial }]} />{/snippet}
        {@render choice(s.units, units)}
      {/if}
      {#snippet hours()}<Segmented label={s.dayEnds} value={prefs.dayEnds} onchange={(v) => { prefs.dayEnds = v; view.tick(); }} options={HOURS} />{/snippet}
      {@render choice(s.dayEnds, hours, s.dayEndsLine)}
      {@render toggle(s.thai, prefs.thai ?? thaiByLanguage(), (v) => (prefs.thai = v), 'set-thai', s.thaiLine)}
    </div>
  {:else if step === 'reminders'}
    <p class="text-callout text-ink-2 mb-3">{__NATIVE__ ? s.remindersLineApp : s.remindersLine}</p>
    {#if __NATIVE__}{@render toggle(t.lunch.row, prefs.remind.lunch, async (v) => { if ((await lunch(v)) !== v) toast(t.lunch.denied); }, 'set-remind-lunch', t.lunch.rowLine)}{/if}
    {@render toggle(s.remindCheckin, prefs.remind.checkin, (v) => setRemind({ checkin: v }), 'set-remind-checkin', profile && s.remindCheckinLine(t.train.weekdays[profile.checkinWeekday]))}
    {#if gaining}{@render toggle(s.remindEasy, prefs.remind.easy, (v) => setRemind({ easy: v }), 'set-remind-easy', s.remindEasyLine(evening))}{/if}
  {:else if step === 'look'}
    <div class="flex flex-col gap-7">
      {#snippet theme()}<Segmented label={t.prefs.theme} bind:value={() => prefs.theme, (v) => (prefs.theme = v)} options={THEMES} />{/snippet}
      {#snippet size()}<Segmented label={t.prefs.textSize} bind:value={() => prefs.fontSize, (v) => (prefs.fontSize = v)} options={SIZES} />{/snippet}
      {@render choice(t.prefs.theme, theme)}
      {@render choice(t.prefs.textSize, size)}
      <p class="text-callout text-ink-2">{s.autoLine}</p>
    </div>
  {:else if step === 'photos'}
    <p class="text-body mb-4">{s.privacyLine}</p>
    <Row title={s.sharedMeals} value={t.social.mapCount(num(shared))} onclick={() => (cards.friends = true)} chevron testid="set-shared" />
    {#if social}
      {#if friends.weeks}{@render toggle(t.social.showDays, !!friends.weeks[me()], (v) => void showMyDays(v).then(say), 'set-show-days', t.social.showDaysLine)}{/if}
      {@render toggle(t.social.showProgram, !!social.showProgram, showProgram, 'set-show-program', t.social.showProgramLine)}
    {/if}
    <Row title={s.policy} onclick={() => openPage('/privacy.html')} chevron testid="set-privacy" />
  {:else if step === 'data'}
    <Row title={t.account.backup} caption={offline ? s.offlineLine : db.pending > 0 ? t.account.waiting(num(db.pending)) : t.account.backedUp} wrap testid="set-backup">
      {#snippet trailing()}
        {#if db.pending > 0 && !offline}<Button size="sm" disabled={sync.status === 'syncing'} onclick={() => syncNow()} data-testid="set-sync">{s.syncNow}</Button>{/if}
      {/snippet}
    </Row>
    <Row title={s.exportAll} caption={s.exportAllLine} onclick={() => share(exportAll)} testid="set-export-all" />
    <Row title={s.exportMeals} caption={s.exportMealsLine} onclick={() => share(exportMeals)} testid="set-export-meals" />
    <Button variant="danger" class="mt-6 -ml-5" disabled={busy} onclick={() => { typed = error = ''; deleting = true; }} data-testid="account-delete">{t.account.delete}</Button>
  {:else if step === 'about'}
    <Row title={s.report} onclick={report} chevron testid="set-report" />
    <Row title={s.terms} onclick={() => openPage('/terms.html')} chevron testid="set-terms" />
    <h3 class="text-heading mt-8 mb-2" data-testid="set-science">{t.science.title}</h3>
    <Science />
  {/if}
{/snippet}

<Floating
  bind:open={() => open, (v) => { if (!v) cards.me = cards.account = false; }}
  title={t.profile.title}
  full
  testid="me-sheet"
  level={step === 'main' ? undefined : { title: TITLES[step], body: under, footer: step === 'body' && page?.ready() ? footer : undefined }}
  onback={step !== 'main' && !busy ? () => go('main') : undefined}
  backLabel={t.account.back}
>
  <div class="flex flex-col gap-5">
    <div>
      <button type="button" class="active:bg-surface-2 -mx-3 flex min-h-16 w-[calc(100%+1.5rem)] items-center gap-3 rounded-md px-3 text-left transition-colors duration-[var(--d-press)]" onclick={() => { cards.profile = {}; }} data-testid="me-edit">
        <Avatar name={social?.name ?? email} local={social?.photo ?? null} size="row" />
        <span class="min-w-0 flex-1">
          <span class="block {social ? 'text-heading truncate' : 'text-subhead break-all'}" data-testid="me-name">{social?.name ?? email}</span>
          <span class="text-callout text-ink-2 block truncate">{social ? t.social.handle(social.handle) : t.profile.noName}</span>
        </span>
        {#if social}<span class="text-callout text-ink-2 flex-none">{t.profile.edit}</span>{/if}
      </button>
      <div class="ml-15 grid grid-cols-3">
        <div class={fact} data-testid="me-days"><span class="text-heading num"><Count value={days} /></span><span class="text-caption text-ink-2">{t.profile.days(days)}</span></div>
        <div class={fact}><span class="text-heading num"><Count value={meals.length} /></span><span class="text-caption text-ink-2">{t.profile.meals(meals.length)}</span></div>
        <button type="button" class="{fact} press" aria-label={[t.social.open, num(count), requests ? t.social.requests(num(requests)) : ''].filter(Boolean).join(', ')} onclick={() => (cards.friends = true)} data-testid="me-friends">
          <span class="text-heading num"><Count value={count} /></span><span class="text-caption text-ink-2">{requests ? t.profile.waiting(num(requests)) : t.profile.friends(count)}</span>
        </button>
      </div>
    </div>

    <div>
      {#if profile && goal}
        {#snippet target()}{#snippet kcal()}<Count value={goal!.target} /> {goal!.when}{/snippet}<Facts facts={[s.goals[goal!.plan.goal], kcal]} />{/snippet}
        {@render setting(Target, s.goal, target, () => { cards.goal = true; }, 'set-goal-open')}
        {#snippet body()}<Facts facts={[heightText(profile!.heightCm, profile!.units), kg !== undefined && weightText(kg, profile!.units), t.after.years(num(yearOf(view.today) - profile!.birthYear))]} />{/snippet}
        {@render setting(PersonStanding, s.body, body, () => go('body'), 'set-profile')}
      {/if}
      {@render setting(Dumbbell, s.training, program, train, 'set-training')}
      {#if profile}
        <div class="grid min-h-14 items-center *:[grid-area:1/1]" bind:this={row}>
          {#if picking}
            <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
            <div class="origin-right" in:scale={{ start: 0.6, duration: dur('--d-move'), easing: quintOut }} out:scale={{ start: 0.6, duration: dur('--d-leave') }} onclick={picked} {@attach (el) => el.querySelector<HTMLElement>('[aria-checked=true]')?.focus({ preventScroll: true })}>
              <p class="text-caption text-ink-2 pt-2">{s.checkinDay}</p>
              <DayPicker value={profile.checkinWeekday} onpick={(d) => set({ checkinWeekday: d })} label={s.checkinDay} testid="set-checkin-day" />
            </div>
          {:else}
            <div transition:fade={{ duration: dur('--d-fade') }}>{@render setting(CalendarCheck, s.checkinDay, t.train.weekdays[profile.checkinWeekday], () => { clearTimeout(back); picking = true; }, 'set-checkin')}</div>
          {/if}
        </div>
      {/if}
    </div>

    <div>
      {#snippet food()}<Facts facts={[profile?.units === 'imperial' ? t.body.imperial : t.body.metric, prefs.dayEnds > 0 && s.dayEndsShort(`0${prefs.dayEnds}:00`)]} />{/snippet}
      {@render setting(Utensils, s.food, food, () => go('food'), 'set-food')}
      {@render setting(Bell, s.reminders, s.remindersOn(num(reminders)), () => go('reminders'), 'set-reminders')}
      {#snippet look()}<Facts facts={[THEMES.find((o) => o.value === prefs.theme)?.label, prefs.fontSize !== 'system' && SIZES.find((o) => o.value === prefs.fontSize)?.label]} />{/snippet}
      {@render setting(ALargeSmall, s.look, look, () => go('look'), 'set-look')}
    </div>

    <div>
      {@render setting(Lock, s.photos, shared ? s.shared(num(shared)) : s.nothingShared, () => go('photos'), 'set-photos')}
      {@render setting(FolderDown, s.data, offline ? s.offline : db.pending > 0 ? s.waiting(num(db.pending)) : s.backedUp, () => go('data'), 'set-data')}
      {@render setting(Infinite, t.paywall.title, pro, () => { cards.paywall = { from: 'settings' }; }, 'set-plan')}
      {@render setting(CircleHelp, s.about, s.version(__APP_VERSION__), () => go('about'), 'set-about')}
    </div>

    <div>
      {@render setting(LogOut, busy ? t.account.signingOut : t.account.signOut, email, () => { if (!busy) void leave(); }, 'account-signout')}
      {#if unsent}
        <div class="ml-15" {@attach (el) => el.closest('.overflow-y-auto')?.scrollTo({ top: 1e5, behavior: 'smooth' })}>
          <p class="text-callout text-alert" role="alert" data-testid="account-unsent">{t.account.unsent(num(db.pending + reads.waiting))}</p>
          <Button variant="danger" class="-ml-5" disabled={busy} onclick={() => leave(true)} data-testid="account-signout-anyway">{t.account.signOutAnyway}</Button>
        </div>
      {/if}
    </div>
  </div>
</Floating>

<Floating bind:open={() => open && deleting, (v) => (deleting = v)} title={t.account.delete} testid="delete-card">
  <p class="text-body">{t.account.deleteLead}</p>
  <form class="mt-5 flex flex-col gap-2" onsubmit={(e) => { e.preventDefault(); void remove(); }}>
    <label for="delete-confirm" class="text-caption text-ink-2">{t.account.deleteConfirm}</label>
    <input id="delete-confirm" type="email" autocomplete="off" autocapitalize="off" spellcheck="false" bind:value={typed} class="field" data-testid="delete-confirm" />
  </form>
  <p class="text-callout text-alert mt-3 empty:hidden" role="alert">{error}</p>
  {#snippet footer()}<Button variant="danger" size="lg" full disabled={!matches || busy} onclick={remove} data-testid="delete-confirm-button">{busy ? t.account.deleting : t.account.delete}</Button>{/snippet}
</Floating>

<ProfileCard />
