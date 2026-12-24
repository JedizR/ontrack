<!-- Adding a friend: find them by username, or send them your link, which is always there. -->
<script lang="ts">
  import Floating from '$ui/Floating.svelte';
  import Button from '$ui/Button.svelte';
  import Row from '$ui/Row.svelte';
  import Skeleton from '$ui/Skeleton.svelte';
  import { toast } from '$ui/toast.svelte';
  import { acceptFriend, findPeople, requestFriend, type SocialError } from '$data/actions';
  import { friends, linkOf } from '$data/friends.svelte';
  import type { Person } from '$data/backend/types';
  import * as t from '$words';
  import Avatar from './Avatar.svelte';
  import { act } from './say';

  let { open = $bindable(), typed = $bindable(), handle }: { open: boolean; typed: string; /** yours */ handle: string } = $props();

  let found = $state.raw<Person[] | null>(null);
  let error = $state<SocialError | null>(null);
  const query = $derived(typed.trim().replace(/^@/, '').toLowerCase());
  $effect(() => {
    const q = query;
    error = null;
    if (!open || !q) return void (found = null);
    const timer = setTimeout(async () => {
      const r = await findPeople(q);
      if (q !== query) return;
      found = r.ok ? r.value : null;
      error = r.ok ? null : r.error;
    }, 250);
    return () => clearTimeout(timer);
  });

  async function send() {
    const link = { text: t.social.linkText(handle), url: linkOf(handle) };
    if (navigator.share) return void navigator.share(link).catch(() => undefined); // closed without sending
    await navigator.clipboard.writeText(link.url).then(() => toast(t.social.linkCopied), () => undefined);
  }
</script>

<Floating bind:open title={t.social.addFriend} testid="add-friend-card">
  <label class="relative block">
    <span class="sr-only">{t.social.search}</span>
    <span class="text-ink-3 pointer-events-none absolute inset-y-0 left-4 grid place-items-center" aria-hidden="true">@</span>
    <input type="search" bind:value={typed} placeholder={t.social.search} autocapitalize="none" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search" class="field appearance-none pl-10!" {@attach (el) => el.focus({ preventScroll: true })} data-testid="friend-search" />
  </label>
  <div class="mt-3 min-h-15" aria-live="polite" data-testid="search-results">
    {#if error}<p class="text-callout text-ink-2 pt-2" data-testid="search-message">{error === 'offline' ? t.social.offline : t.social.failed}</p>
    {:else if !query}<p class="text-callout text-ink-2 pt-2">{t.social.linkLine}</p>
    {:else if !found}<div class="flex items-center gap-3 py-1.5"><Skeleton class="size-12 rounded-full" /><Skeleton class="h-5 w-32 rounded-xs" /></div>
    {:else}
      {#each found as p (p.id)}
        {@const is = friends.list.find((f) => f.id === p.id)?.status}
        <Row title={p.name} caption={t.social.handle(p.handle)} testid="person">
          {#snippet leading()}<Avatar name={p.name} path={p.photo} size="row" />{/snippet}
          {#snippet trailing()}
            {#if is === 'incoming'}<Button size="sm" variant="primary" onclick={() => act(acceptFriend(p.id), t.social.nowFriends(p.name))} data-testid="person-accept">{t.social.accept}</Button>
            {:else if is}<span class="text-callout text-ink-2 flex-none">{is === 'friend' ? t.social.isFriend : t.social.requested}</span>
            {:else}<Button size="sm" variant="primary" onclick={() => act(requestFriend(p.id), t.social.sentTo(p.name))} data-testid="person-add">{t.social.add}</Button>{/if}
          {/snippet}
        </Row>
      {:else}<p class="text-callout text-ink-2 pt-2" data-testid="search-none">{t.social.noMatch(query)}</p>{/each}
    {/if}
  </div>
  {#snippet footer()}<Button variant={query ? 'neutral' : 'primary'} size="lg" full onclick={send} data-testid="send-link">{t.social.sendLink}</Button>{/snippet}
</Floating>
