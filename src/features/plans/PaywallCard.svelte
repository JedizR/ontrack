<!-- The plans, as one calm card: what Pro adds, two prices, a free trial and a way to stay free. Also where Pro is
     managed, and the welcome back from Checkout. -->
<script lang="ts">
  import Check from '@lucide/svelte/icons/check';
  import Floating from '$ui/Floating.svelte';
  import Button from '$ui/Button.svelte';
  import Burst from '$ui/Burst.svelte';
  import { cards } from '$ui/cards.svelte';
  import { membership } from '$data/membership.svelte';
  import { haptic } from '$ui/haptics';
  import { toast } from '$ui/toast.svelte';
  import { num } from '$core/format';
  import { localDayOf, shortDate } from '$core/dates';
  import { PRICES, TRIAL_DAYS, type Interval } from '$core/plans';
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
  const status = $derived(b.cancelAt ? t.membership.ends(until) : b.trial ? t.membership.trialEnds(until) : until ? t.membership.renews(until) : '');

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
  {:else if membership.pro}
    <Button size="lg" full onclick={close} data-testid="paywall-done">{p.done}</Button>
  {:else}
    {#if __NATIVE__}
      <Button variant="primary" size="lg" full onclick={openSite} data-testid="paywall-site">{p.openSite}</Button>
    {:else}
      <Button variant="primary" size="lg" full disabled={membership.busy} onclick={go} data-testid="paywall-go">{membership.busy ? p.opening : p.go(days)}</Button>
    {/if}
    <Button variant="plain" size="lg" full class="mt-1" onclick={close} data-testid="paywall-free">{p.free}</Button>
  {/if}
{/snippet}

<Floating bind:open={() => cards.paywall !== null, (v) => { if (!v) close(); }} title={p.title} testid="paywall" {footer}>
  {#if welcome}
    <div class="py-4 text-center" data-testid="paywall-welcome">
      <span class="bg-done text-on-done relative mx-auto grid size-16 place-items-center rounded-full"><Check size={32} strokeWidth={2.5} aria-hidden="true" /><Burst /></span>
      <p class="text-heading mt-4 text-balance">{p.welcomeHead}</p>
      <p class="text-callout text-ink-2 mt-2 text-balance">{p.welcomeLine}</p>
    </div>
  {:else if membership.pro}
    <p class="text-body" data-testid="paywall-status">{status}</p>
    {#if __NATIVE__}
      <p class="text-callout text-ink-2 mt-2">{p.web}</p>
      <Button class="mt-3" onclick={openSite}>{p.openSite}</Button>
    {:else if b.subscription}
      <Button class="mt-3" disabled={membership.busy} onclick={change} data-testid="set-plan-change">{b.cancelAt ? t.membership.resume : t.membership.cancel}</Button>
    {/if}
  {:else}
    <p class="text-subhead text-balance" data-testid="paywall-hero">{p.heads[from === 'welcome' ? 'onboarding' : from]}</p>
    <ul class="mt-3 flex flex-col gap-2">
      {#each p.adds as line (line)}<li class="text-body flex items-center gap-3"><Check class="flex-none" size={20} strokeWidth={2} aria-hidden="true" />{line}</li>{/each}
    </ul>
    {#if __NATIVE__}
      <p class="text-callout text-ink-2 mt-4">{p.web}</p>
    {:else}
      <div class="mt-5 grid grid-cols-2 gap-2" role="radiogroup" aria-label={p.plans} data-testid="paywall-plans">
        {#each ['year', 'month'] as const as k (k)}
          {@const on = pick === k}
          <button type="button" role="radio" aria-checked={on} class="press flex min-w-0 flex-col items-start rounded-md p-3 text-left {on ? 'bg-ink text-canvas' : 'bg-surface-2'}" onclick={() => { if (!on) { haptic(); pick = k; } }} data-testid="paywall-{k}">
            <span class="text-callout">{k === 'year' ? p.yearly : p.monthly}</span>
            <span class="text-heading num">{p.baht(num(PRICES[k]))}</span>
            <span class="text-caption num opacity-70">{k === 'year' ? p.perMonthOf(num(Math.round(PRICES.year / 12))) : t.after.aMonth}</span>
            {#if k === 'year'}<span class="text-caption font-medium" data-testid="paywall-save">{p.save(num(saving))}</span>{/if}
          </button>
        {/each}
      </div>
      <p class="text-caption text-ink-2 mt-3" data-testid="paywall-fine">{p.fine(days, p.baht(num(PRICES[pick])), pick === 'year' ? t.after.aYear : t.after.aMonth)}</p>
      {#if failed}<p class="text-callout text-alert mt-2" role="alert" data-testid="paywall-error">{p.unavailable}</p>{/if}
    {/if}
  {/if}
</Floating>
