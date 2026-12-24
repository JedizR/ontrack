<!-- Sign in: Google, or an email and its six digit code, both finishing in this tab. The iPhone app has only the code:
     Google refuses to sign in from inside an app. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import Floating from '$ui/Floating.svelte';
  import Button from '$ui/Button.svelte';
  import { pop } from '$ui/haptics';
  import * as t from '$words';
  import { session } from '$data/session.svelte';
  import { sendEmailCode, signInWithGoogle, verifyEmailCode } from '$data/actions';
  import type { FailKind } from '$data/backend/types';

  let { open = $bindable(false), saving = false }: { open?: boolean; /** answers wait to become a plan */ saving?: boolean } = $props();

  const CODE_LENGTH = 6, RESEND_S = 30, CODE_LIFE_MS = 10 * 60_000;
  const MESSAGES: Partial<Record<FailKind, string>> = { network: t.signin.offline, rate_limited: t.signin.rateLimited, bad_request: t.signin.badEmail };

  let step = $state<'email' | 'code'>('email');
  let email = $state(''), code = $state(''), error = $state('');
  let busy = $state(false), shake = $state(false), google = $state(false);
  let wait = $state(0);
  let sentAt = 0;
  let field = $state<HTMLInputElement>();
  const validEmail = $derived(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()));

  // every open starts at the email step; whether Google is offered depends on the project
  $effect(() => {
    if (!open) return;
    untrack(() => { step = 'email'; code = error = ''; busy = false; });
    if (!__NATIVE__) void session.backend?.auth.googleEnabled().then((on) => (google = on));
  });
  $effect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => (wait -= 1), 1000);
    return () => clearTimeout(id);
  });

  async function run<T>(call: () => Promise<T>): Promise<T | null> {
    if (busy) return null;
    if (navigator.onLine === false) { error = t.signin.offline; return null; }
    busy = true;
    error = '';
    const r = await call();
    busy = false;
    return r;
  }
  async function send(again = false) {
    if (!validEmail) return;
    const r = await run(() => sendEmailCode(email.trim()));
    if (r === null) return;
    if (r !== 'ok') return void (error = MESSAGES[r] ?? t.signin.failed);
    sentAt = Date.now();
    wait = RESEND_S;
    code = '';
    step = 'code';
    if (again) error = t.signin.sentAgain;
  }
  async function verify() {
    const r = await run(() => verifyEmailCode(email.trim(), code));
    if (r === null) return;
    if (r === 'ok') return void (open = false);
    if (r !== 'wrong_code') return void (error = MESSAGES[r] ?? t.signin.failed);
    // the provider cannot tell a mistyped code from an old one; the clock can
    error = Date.now() - sentAt > CODE_LIFE_MS ? t.signin.expired : t.signin.wrongCode;
    code = '';
    shake = true;
    field?.focus();
  }
  // no maxlength: it would cut a pasted "123 456" before the space is taken out
  function typed(e: Event & { currentTarget: HTMLInputElement }) {
    code = e.currentTarget.value = e.currentTarget.value.replace(/\D/g, '').slice(0, CODE_LENGTH);
    if (code.length === CODE_LENGTH) void verify();
  }
  async function withGoogle() {
    const r = await run(signInWithGoogle); // leaves the page when it works
    if (r !== null && r !== 'ok') error = MESSAGES[r] ?? t.signin.failed;
  }
</script>

{#snippet footer()}
  {#if step === 'email'}
    <Button variant="primary" size="lg" full disabled={!validEmail || busy} onclick={() => send()} data-testid="signin-send">{busy ? t.signin.sending : t.signin.sendCode}</Button>
  {:else}
    <Button variant="primary" size="lg" full disabled={code.length < CODE_LENGTH || busy} onclick={verify} data-testid="signin-verify">{busy ? t.signin.checking : t.shell.signIn}</Button>
  {/if}
{/snippet}

<Floating bind:open title={saving ? t.signin.save : t.signin.welcomeBack} {step} {footer} testid="signin-sheet" onback={step === 'code' && !busy ? () => { step = 'email'; error = ''; } : undefined} backLabel={t.signin.otherEmail}>
  {#if step === 'email'}
    <p class="text-callout text-ink-2">{t.signin.lead}</p>
    {#if google}
      <Button size="lg" full class="mt-4" onclick={withGoogle} disabled={busy} data-testid="signin-google"><img src="/google.svg" alt="" class="size-5" />{t.signin.google}</Button>
      <p class="text-caption text-ink-3 my-2 text-center">{t.signin.or}</p>
    {/if}
    <form class={google ? '' : 'mt-4'} onsubmit={(e) => { e.preventDefault(); void send(); }}>
      <input type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" enterkeyhint="send" aria-label={t.signin.email} placeholder={t.signin.email} bind:value={email} class="field" data-testid="signin-email" />
    </form>
  {:else}
    <p class="text-body break-words">{t.signin.codeSent(email.trim())}</p>
    <!-- one field over six places: a pasted or suggested code lands in it whole -->
    <div class="relative mt-3 mb-1 {shake ? 'animate-shake' : ''}" onanimationend={(e) => { if (e.target === e.currentTarget) shake = false; }}>
      <div class="text-title num grid grid-cols-6 gap-2.5" aria-hidden="true">
        {#each Array.from({ length: CODE_LENGTH }, (_, i) => i) as i (i)}
          <span class="grid h-12 place-items-center border-b-2 transition-colors duration-[var(--d-settle)] {i === Math.min(code.length, CODE_LENGTH - 1) && !busy ? 'border-ink' : 'border-line-strong'}">{#if code[i]}<span in:pop>{code[i]}</span>{/if}</span>
        {/each}
      </div>
      <input bind:this={field} {@attach (el) => el.focus({ preventScroll: true })} value={code} oninput={typed} type="text" inputmode="numeric" autocomplete="one-time-code" enterkeyhint="done" aria-label={t.signin.code} readonly={busy} class="absolute inset-0 w-full bg-transparent text-transparent caret-transparent outline-none selection:bg-transparent" data-testid="signin-code" />
    </div>
  {/if}
  <p class="text-callout mt-2 min-h-5 {error === t.signin.sentAgain ? 'text-ink-2' : 'text-alert'}" role="alert" data-testid="signin-error">{error}</p>
  {#if step === 'code'}
    <Button variant="plain" size="sm" class="-ml-4" disabled={wait > 0 || busy} onclick={() => send(true)} data-testid="signin-resend">{wait > 0 ? t.signin.sendAgainIn(String(wait)) : t.signin.sendAgain}</Button>
  {/if}
  <div class="text-caption text-ink-2" data-testid="signin-legal">
    <p>{t.signin.legal}</p>
    <div class="flex gap-4">
      {#each [['/terms.html', t.settings.terms], ['/privacy.html', t.settings.privacy]] as [href, label] (href)}
        <a {href} target="_blank" rel="noopener" class="inline-flex min-h-11 items-center underline">{label}</a>
      {/each}
    </div>
  </div>
</Floating>
