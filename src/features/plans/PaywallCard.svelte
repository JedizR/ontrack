<!-- The plans, as one calm card: what Pro changes beside what Free has, two prices, and what will be paid over the button.
     Also where Pro is managed, and the welcome back from Checkout. -->
<script lang="ts">
  import Check from '@lucide/svelte/icons/check';
  import Floating from '$ui/Floating.svelte';
  import Button from '$ui/Button.svelte';
  import Row from '$ui/Row.svelte';
  import Words from '$ui/Words.svelte';
  import Burst from '$ui/Burst.svelte';
  import { cards } from '$ui/cards.svelte';
  import { membership } from '$data/membership.svelte';
  import { haptic } from '$ui/haptics';
  import { toast } from '$ui/toast.svelte';
  import { num } from '$core/format';
  import { localDayOf, shortDate } from '$core/dates';
  import { FREE_ADVICE_PER_MONTH, FREE_AI_PER_DAY, PRICES, PRO_AI_PER_DAY, TRIAL_DAYS, type Interval } from '$core/plans';
  import * as t from '$words';

  const p = t.paywall;
  // nothing can be bought inside the iPhone app
  const SITE = 'https://ontrack-black.vercel.app';
  const saving = Math.round((1 - PRICES.year / (PRICES.month * 12)) * 100);
  const days = num(TRIAL_DAYS);
  // kept while the card leaves, so its words do not change on the way out
  let from = $state<NonNullable<typeof cards.paywall>['from']>('onboarding');
  let pick = $state<Interval>('year');
  let failed = $state(false);
  $effect.pre(() => { if (cards.paywall) { from = cards.paywall.from; pick = 'year'; failed = false; } });
  const welcome = $derived(from === 'welcome');
  const b = $derived(membership.current);
  const until = $derived(b.periodEnd ? shortDate(localDayOf(b.periodEnd)) : '');
  // an account can be given Pro without a period or a subscription: it still says that Pro is on
  const status = $derived(!until ? p.on : b.cancelAt ? t.membership.ends(until) : b.trial ? t.membership.trialEnds(until) : t.membership.renews(until));

  const close = () => (cards.paywall = null);
  async function go() {
    haptic();
    failed = false;
    failed = !(await membership.checkout(pick));
  }
  async function change() {
    const cancel = !b.cancelAt;
    toast((await membership.change(cancel ? 'cancel' : 'resume')) ? (cancel ? t.membership.cancelled : t.membership.resumed) : t.membership.failed);
  }
  const openSite = () => window.open(SITE, '_blank', 'noopener');
</script>

{#snippet footer()}
  {#if welcome}
    <Button variant="primary" size="lg" full onclick={close} data-testid="paywall-done">{p.welcomeGo}</Button>
  {:else}
    {#if __NATIVE__}
      <p class="text-callout text-ink-2 mb-3 text-center">{p.web}</p>
      <Button variant="primary" size="lg" full onclick={openSite} data-testid="paywall-site">{p.openSite}</Button>
    {:else}
      {#if failed}<p class="text-callout text-alert mb-2 text-center" role="alert" data-testid="paywall-error">{p.unavailable}</p>{/if}
      <p class="text-callout text-ink-2 num mb-3 text-center text-balance" data-testid="paywall-fine">{p.fine(days, p.baht(num(PRICES[pick])), pick === 'year' ? t.after.aYear : t.after.aMonth)}</p>
      <Button variant="primary" size="lg" full disabled={membership.busy} onclick={go} data-testid="paywall-go">{membership.busy ? p.opening : p.go(days)}</Button>
    {/if}
    <Button variant="plain" size="lg" full class="mt-1" onclick={close} data-testid="paywall-free">{p.free}</Button>
  {/if}
{/snippet}

{#snippet adds(free: boolean)}
  <Row title={p.reads} caption={free ? p.onFree(p.perDay(num(FREE_AI_PER_DAY))) : undefined} value={p.unlimited} />
  <Row title={p.coach} caption={free ? p.onFree(p.perMonth(num(FREE_ADVICE_PER_MONTH))) : undefined} value={p.unlimited} />
{/snippet}

<Floating bind:open={() => cards.paywall !== null, (v) => { if (!v) close(); }} title={p.title} testid="paywall" footer={membership.pro && !welcome ? undefined : footer}>
  {#if welcome}
    <div class="py-4 text-center" data-testid="paywall-welcome">
      <span class="bg-done text-on-done relative mx-auto grid size-16 place-items-center rounded-full"><Check size={32} strokeWidth={2.5} aria-hidden="true" /><Burst /></span>
      <p class="text-heading mt-4 text-balance">{p.welcomeHead}</p>
      <p class="text-callout text-ink-2 mt-2 text-balance">{p.welcomeLine}</p>
    </div>
  {:else if membership.pro}
    <p class="text-body text-ink-2 mb-2" data-testid="paywall-status">{status}</p>
    {@render adds(false)}
    {#if __NATIVE__}
      <p class="text-callout text-ink-2 mt-3">{p.web}</p>
      <Button class="mt-3" onclick={openSite}>{p.openSite}</Button>
    {:else if b.subscription}
      <Button class="mt-3" disabled={membership.busy} onclick={change} data-testid="set-plan-change">{b.cancelAt ? t.membership.resume : t.membership.cancel}</Button>
    {/if}
  {:else}
    <p class="text-body text-ink-2 mb-2 text-balance" data-testid="paywall-hero">{p.heads[from === 'welcome' ? 'onboarding' : from]}</p>
    <!-- close together: on the smallest phone the first price still shows over the button -->
    <div class="-my-2 -space-y-2">{@render adds(true)}</div>
    {#if !__NATIVE__}
      <div class="mt-2"><Words small label={p.plans} options={[
        { id: 'paywall-year', title: `${p.yearly}, ${p.baht(num(PRICES.year))}`, line: `${p.perMonthOf(num(Math.round(PRICES.year / 12)))}. ${p.save(num(saving))}`, on: pick === 'year', pick: () => (pick = 'year') },
        { id: 'paywall-month', title: `${p.monthly}, ${p.baht(num(PRICES.month))}`, on: pick === 'month', pick: () => (pick = 'month') },
      ]} testid="paywall-plans" /></div>
    {/if}
    <p class="text-callout text-ink-2 mt-3">{p.rest(num(PRO_AI_PER_DAY))}</p>
  {/if}
</Floating>
