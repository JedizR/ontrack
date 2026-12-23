<!-- A shared meal's photo: yours from the phone, a friend's from the server. Before it has uploaded, a camera, and `coming` under it. -->
<script lang="ts">
  import Camera from '@lucide/svelte/icons/camera';
  import Skeleton from '$ui/Skeleton.svelte';
  import { me } from '$data/friends.svelte';
  import type { SharedMeal } from '$data/backend/types';
  import { photoUrl } from './photos';

  let { meal, class: cls = '', alt = '', coming = '' }: { meal: SharedMeal; class?: string; alt?: string; coming?: string } = $props();
</script>

{#await photoUrl(meal.owner === me() ? { local: meal.mealId } : { path: meal.photo })}<Skeleton class={cls} />
{:then url}
  {#if url}<img src={url} {alt} class="object-cover {cls}" data-testid="shared-photo" />
  {:else}<span class="bg-track text-ink-2 grid place-content-center justify-items-center gap-2 {cls}" data-testid="shared-photo-coming"><Camera size={coming ? 28 : 20} strokeWidth={1.9} aria-hidden="true" />{#if coming}<span class="text-callout">{coming}</span>{/if}</span>{/if}
{/await}
