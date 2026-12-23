<!-- Where you are, friends, and you. It is the page until something scrolls under it, then a hairline marks its foot. -->
<script lang="ts">
  import User from '@lucide/svelte/icons/user';
  import Users from '@lucide/svelte/icons/users';
  import SyncMark, { type SyncState } from './SyncMark.svelte';
  import { fly } from 'svelte/transition';
  import { dur } from './haptics';
  import * as t from '$words';
  import { num } from '$core/format';

  let { title, sync = 'idle', signedIn = false, onaccount, onfriends, requests = 0 }: { title: string; sync?: SyncState; signedIn?: boolean; onaccount?: () => void; onfriends?: () => void; requests?: number } = $props();
  let scrolled = $state(false);
  const round = 'press active:bg-surface-2 relative grid size-11 flex-none place-items-center rounded-full';
</script>

<svelte:window onscroll={() => (scrolled = scrollY > 4)} />

<header class="bg-canvas sticky top-0 z-30 border-b pt-[env(safe-area-inset-top)] transition-colors duration-[var(--d-settle)] {scrolled ? 'border-line' : 'border-transparent'}" data-testid="header">
  <div class="flex h-[var(--header-h)] items-center gap-1 pr-2.5 pl-5">
    <h1 class="text-title min-w-0 flex-1 truncate">{#key title}<span class="block truncate" in:fly={{ y: 14, duration: dur('--d-settle') }}>{title}</span>{/key}</h1>
    <SyncMark state={sync} />
    {#if onfriends}
      <button type="button" class={round} aria-label={requests ? `${t.social.open}, ${t.social.requests(num(requests))}` : t.social.open} onclick={onfriends} data-testid="friends">
        <Users size={22} strokeWidth={1.9} aria-hidden="true" />
        {#if requests}<span class="bg-done ring-canvas absolute top-1.5 right-1.5 size-2.5 rounded-full ring-2" data-testid="friends-badge"></span>{/if}
      </button>
    {/if}
    <button type="button" class={round} aria-label={signedIn ? t.shell.account : t.shell.signIn} onclick={onaccount} data-testid="avatar"><User size={22} strokeWidth={1.9} aria-hidden="true" /></button>
  </div>
</header>
