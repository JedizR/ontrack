<!-- How friends see you: photo, name, handle, and whether they see your program. A new handle is checked with the server;
     the rest saves offline. The profile screen mounts it; `cards.profile` opens it. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import Floating from '$ui/Floating.svelte';
  import Button from '$ui/Button.svelte';
  import Row from '$ui/Row.svelte';
  import Switch from '$ui/Switch.svelte';
  import { cards } from '$ui/cards.svelte';
  import { toast } from '$ui/toast.svelte';
  import { handleFree, saveSocial, syncNow } from '$data/actions';
  import { db } from '$data/store.svelte';
  import { HANDLE } from '$core/records';
  import * as t from '$words';
  import Avatar from './Avatar.svelte';

  let name = $state(''), handle = $state(''), show = $state(false);
  /** undefined keeps the photo, null removes it, a Blob replaces it */
  let photo = $state<Blob | null>();
  let preview = $state<string | null>(null);
  let check = $state<'idle' | 'free' | 'taken' | 'bad' | 'offline'>('idle');
  let error = $state(''), saving = $state(false);
  let picker: HTMLInputElement;

  const was = $derived(db.get('social', 'social'));
  const open = $derived(!!cards.profile);
  const tidy = $derived(handle.trim().replace(/^@/, '').toLowerCase());
  const valid = $derived(!!name.trim() && HANDLE.test(tidy) && check !== 'taken');
  const hasPhoto = $derived(photo === undefined ? !!was?.photo : !!photo);
  const note = $derived({ idle: t.social.handleRule, free: t.social.available, taken: t.social.taken, bad: t.social.badHandle, offline: t.social.handleOffline }[check]);

  function setPhoto(p?: Blob | null) {
    if (preview) URL.revokeObjectURL(preview);
    photo = p;
    preview = p ? URL.createObjectURL(p) : null;
  }
  $effect(() => {
    if (open) untrack(() => { name = was?.name ?? ''; handle = was?.handle ?? ''; show = !!was?.showProgram; error = ''; setPhoto(); });
  });
  // a changed handle is checked after a pause; a character it cannot hold is said at once
  $effect(() => {
    const h = tidy;
    check = /[^a-z0-9_]/.test(h) ? 'bad' : 'idle';
    if (!open || h === was?.handle || !HANDLE.test(h)) return;
    const timer = setTimeout(async () => {
      const r = await handleFree(h);
      if (h === tidy) check = r.ok ? (r.value ? 'free' : 'taken') : r.error === 'offline' ? 'offline' : 'idle';
    }, 400);
    return () => clearTimeout(timer);
  });

  async function save() {
    saving = true;
    error = '';
    const r = await saveSocial({ handle: tidy, name, showProgram: show }, photo);
    saving = false;
    if (r === 'taken') return void (check = 'taken');
    if (r !== 'ok') return void (error = r === 'offline' ? t.social.handleOffline : r === 'bad_request' ? t.social.badPhoto : t.social.actionFailed);
    cards.profile = null;
    toast(t.social.saved);
    void syncNow(); // friends can find the new handle as soon as it reaches the server
  }
</script>

<Floating bind:open={() => open, (v) => { if (!v) cards.profile = null; }} title={t.social.profile} testid="profile-card">
  <div class="flex items-center gap-4">
    {#if preview}<img src={preview} alt="" class="size-24 flex-none rounded-full object-cover" data-testid="profile-preview" />
    {:else}<Avatar name={name || '?'} local={photo === null ? null : was?.photo} size="xl" />{/if}
    <div class="flex flex-wrap items-center">
      <Button size="sm" onclick={() => picker.click()} data-testid="profile-photo">{hasPhoto ? t.social.changePhoto : t.social.addPhoto}</Button>
      {#if hasPhoto}<Button variant="plain" size="sm" onclick={() => setPhoto(null)} data-testid="profile-photo-remove">{t.social.removePhoto}</Button>{/if}
    </div>
    <input bind:this={picker} type="file" accept="image/*" hidden onchange={(e) => { const f = e.currentTarget.files?.[0]; if (f) setPhoto(f); e.currentTarget.value = ''; }} data-testid="profile-photo-input" />
  </div>
  <label class="mt-5 block"><span class="text-caption text-ink-2 mb-1.5 block">{t.social.name}</span><input type="text" maxlength="40" autocomplete="given-name" enterkeyhint="next" bind:value={name} placeholder={t.social.nameHint} class="field" data-testid="profile-name" /></label>
  <label class="mt-4 block">
    <span class="text-caption text-ink-2 mb-1.5 block">{t.social.handleLabel}</span>
    <span class="relative block"><span class="text-ink-3 pointer-events-none absolute inset-y-0 left-4 grid place-items-center" aria-hidden="true">@</span><input type="text" maxlength="21" autocapitalize="none" autocomplete="username" autocorrect="off" spellcheck="false" enterkeyhint="done" bind:value={handle} placeholder={t.social.handleHint} class="field pl-10!" aria-describedby="profile-note" data-testid="profile-handle" /></span>
  </label>
  <p id="profile-note" class="text-caption mt-1.5 {check === 'taken' || check === 'bad' ? 'text-alert' : check === 'free' ? 'text-done-ink' : 'text-ink-2'}" aria-live="polite" data-testid="profile-note">{note}</p>
  <label class="mt-3 block"><Row title={t.social.showProgram} caption={t.social.showProgramLine}>{#snippet trailing()}<Switch bind:checked={show} label={t.social.showProgram} testid="profile-program" />{/snippet}</Row></label>
  <p class="text-caption text-ink-2 mt-2">{t.social.findable}</p>
  <p class="text-callout text-alert mt-3 empty:hidden" role="alert" data-testid="profile-error">{error}</p>
  {#snippet footer()}<Button variant="primary" size="lg" full disabled={!valid || saving} onclick={save} data-testid="profile-save">{t.social.save}</Button>{/snippet}
</Floating>
