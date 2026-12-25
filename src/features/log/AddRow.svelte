<!-- Something to eat in a list: the plus puts it on the day, the row opens it first. Its plate is on the axis, its words on the
     text line, and the plate is what flies to the day (`plateOf`). -->
<script lang="ts" module>
  export const plateOf = (e: Event) => (e.currentTarget as Element).closest('[data-row]')?.querySelector('[data-plate]');
</script>
<script lang="ts">
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import Plus from '@lucide/svelte/icons/plus';
  import Facts from '$ui/Facts.svelte';
  import FoodMark from '$ui/FoodMark.svelte';
  import Plate from '$ui/Plate.svelte';
  import { haptic } from '$ui/haptics';
  import * as t from '$words';
  import type { MealItem } from '$core/records';
  import Thumb from './Thumb.svelte';

  let { title, items = [], pic, mark, facts, onopen, onadd, testid }: {
    title: string;
    /** what is in it, for its drawing */
    items?: MealItem[];
    /** the meal whose photo it shows */
    pic?: string;
    mark?: string;
    facts: (string | false)[];
    onopen: () => void;
    /** without it the row can only be opened */
    onadd?: (e: Event) => void;
    /** the row's; the plus has the same with `-add` */
    testid: string;
  } = $props();
</script>

<div class="flex items-center gap-1" data-row>
  <button type="button" class="active:bg-surface-2 -ml-3 flex min-h-16 min-w-0 flex-1 items-center gap-3 rounded-md py-2 pl-3 text-left transition-colors duration-[var(--d-press)]" onclick={() => { haptic('tick'); onopen(); }} data-testid={testid}>
    <span class="relative size-12 flex-none rounded-full" data-plate><Plate><FoodMark {items} {title} {mark} /></Plate>{#if pic}<Thumb id={pic} class="absolute inset-0 size-full rounded-full" />{/if}</span>
    <span class="min-w-0 flex-1"><span class="text-body line-clamp-2 block leading-[1.3] font-medium">{title}</span><span class="text-callout text-ink-2 num mt-0.5 block"><Facts {facts} /></span></span>
  </button>
  {#if onadd}<button type="button" class="press bg-surface-2 active:bg-surface-3 -mr-1 grid size-11 flex-none place-items-center rounded-full" aria-label={t.add.again(title)} onclick={onadd} data-testid="{testid}-add"><Plus size={20} strokeWidth={2.25} /></button>
  {:else}<ChevronRight size={20} strokeWidth={2} class="text-ink-3 mr-2 flex-none" aria-hidden="true" />{/if}
</div>
