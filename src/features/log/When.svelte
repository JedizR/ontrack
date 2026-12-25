<!-- When it was eaten, on one line: the day and the time, each the phone's own picker under a grey button. -->
<script lang="ts">
  import DaySelect from '$ui/DaySelect.svelte';
  import { dayName } from '$ui/day-name';
  import { view } from '$ui/view.svelte';
  import * as t from '$words';

  let { date = $bindable(), time = $bindable(), testid }: { date: string; time: string; testid: string } = $props();
  const pill = 'bg-surface-2 active:bg-surface-3 has-focus-visible:ring-ink text-callout relative inline-flex min-h-11 items-center rounded-full px-4 font-medium has-focus-visible:ring-2';
</script>

<div class="flex min-h-13 flex-wrap items-center gap-x-3 gap-y-1">
  <span class="text-body">{t.meal.eaten}</span>
  <span class="ml-auto flex gap-2">
    <span class={pill}>{dayName(date, view.today)}<DaySelect value={date} onpick={(d) => (date = d)} testid="{testid}-day" /></span>
    <span class="{pill} num">{time}<input type="time" class="absolute inset-0 size-full cursor-pointer opacity-0" aria-label={t.meal.time} value={time} onchange={(e) => { if (/^\d\d:\d\d$/.test(e.currentTarget.value)) time = e.currentTarget.value; else e.currentTarget.value = time; }} data-testid="{testid}-time" /></span>
  </span>
</div>
