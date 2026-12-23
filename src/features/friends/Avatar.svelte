<!-- A person: their profile photo, or the first letter of their name. The grey is a track, which stays grey inside a box. -->
<script lang="ts">
  import { photoUrl } from './photos';

  let { name, path, local, size = 'md', class: cls = '' }: { name: string; path?: string | null; local?: string | null; size?: 'sm' | 'md' | 'row' | 'lg' | 'xl'; class?: string } = $props();
  const SIZE = { sm: 'size-6 text-caption', md: 'size-10 text-callout', row: 'size-13 text-body', lg: 'size-18 text-heading', xl: 'size-24 text-title' };
  const initial = $derived(name.trim().charAt(0).toUpperCase());
</script>

<span class="bg-track text-ink-2 grid flex-none place-items-center overflow-hidden rounded-full font-medium {SIZE[size]} {cls}" aria-hidden="true" data-testid="avatar-person">
  {#await photoUrl({ path, local })}{initial}{:then url}{#if url}<img src={url} alt="" class="size-full object-cover" />{:else}{initial}{/if}{/await}
</span>
