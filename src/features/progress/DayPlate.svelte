<!-- A day as a plate, and a small copy of Today's ring: its photo, else a disc as large as what was eaten, ink on the way and
     green once the target is reached. What is past the target runs round the rim in violet. Nothing logged is nothing there. -->
<script lang="ts">
  import Thumb from '$features/log/Thumb.svelte';
  import { NEAR } from '$core/day';
  import type { DayStats } from '$core/progress';

  let { day, photo, label, today = false }: { day: DayStats | null; /** the meal whose photo it is */ photo?: string; /** its number, or its letter, under it */ label?: string; today?: boolean } = $props();
  const reached = $derived(!!day && (day.onTrack || day.intake >= day.target));
  const over = $derived(day && day.target > 0 && day.intake - day.target >= NEAR ? Math.min(1, day.intake / day.target - 1) : 0);
  // the disc's area is the share eaten, never too small to see
  const size = $derived(!day || reached ? 58 : Math.max(16, 58 * Math.sqrt(Math.min(1, day.intake / Math.max(1, day.target)))));
</script>

<span class="grid w-full justify-items-center gap-1" aria-hidden="true">
  <span class="relative block aspect-square w-full max-w-11">
    {#if day?.items}
      {#if photo}
        <Thumb id={photo} class="absolute inset-[9%] size-[82%] rounded-full">{#snippet fallback()}<i class="border-line-strong absolute inset-[5%] rounded-full border"></i>{/snippet}</Thumb>
      {:else}
        <i class="border-line-strong absolute inset-[5%] rounded-full border"></i><i class="absolute rounded-full {reached ? 'bg-done' : 'bg-ink'}" style:inset="{(100 - size) / 2}%"></i>
      {/if}
      {#if over}<svg viewBox="0 0 44 44" fill="none" class="absolute inset-0 size-full -rotate-90"><circle cx="22" cy="22" r="19.8" pathLength="1" stroke="var(--over)" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="{over} 2" data-testid="plate-over" /></svg>{/if}
      {#if photo && reached}<i class="bg-done ring-(--card,var(--canvas)) absolute right-0 bottom-0 size-3 rounded-full ring-2"></i>{/if}
    {/if}
  </span>
  {#if label}<span class="text-caption num grid h-[1.55em] min-w-[1.55em] place-items-center rounded-full {today ? 'bg-ink text-canvas font-medium' : day?.items ? 'text-ink' : 'text-ink-3'}">{label}</span>{/if}
</span>
