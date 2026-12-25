<!-- A week before it is used, day by day, Sunday first. A day it would change stands out and says what it was. -->
<script lang="ts">
  import Facts from '$ui/Facts.svelte';
  import { sessionTitle } from '$core/session-title';
  import { num } from '$core/format';
  import type { Session } from '$core/records';
  import * as t from '$words';

  let { sessions, was, testid }: { sessions: Session[]; /** the week it would replace */ was: Session[]; testid?: string } = $props();

  const say = (list: Session[]) => (list.length ? `${list.map((s) => sessionTitle(s)).join(', ')}, ${t.after.minN(num(minutes(list)))}` : t.train.rest);
  const minutes = (list: Session[]) => list.reduce((a, s) => a + s.minutes, 0);
  const rows = $derived([6, 0, 1, 2, 3, 4, 5].map((d) => {
    const now = sessions.filter((s) => s.weekday === d), old = was.filter((s) => s.weekday === d);
    return { d, now, before: was.length && say(now) !== say(old) ? say(old) : null, exercises: now.reduce((a, s) => a + (s.exercises?.length ?? 0), 0) };
  }));
</script>

<ul data-testid={testid}>
  {#each rows as { d, now, before, exercises } (d)}
    {@const same = !!was.length && !before}
    <li class="flex gap-3">
      <span class="text-callout flex h-11 w-12 flex-none items-center justify-center {same ? 'text-ink-3' : 'font-medium'}">{t.train.weekdaysShort[d]}</span>
      <div class="border-line flex min-h-11 min-w-0 flex-1 flex-col justify-center py-2 {d === 6 ? '' : 'border-t'}">
        <p class="flex items-baseline justify-between gap-3">
          <span class="min-w-0 truncate {!now.length ? 'text-ink-3' : same ? 'text-ink-2' : 'font-medium'}">{now.map((s) => sessionTitle(s)).join(', ') || t.train.rest}</span>
          {#if now.length}<span class="text-callout text-ink-2 num flex-none">{t.after.minN(num(minutes(now)))}</span>{/if}
        </p>
        {#if exercises || before}<p class="text-caption text-ink-2"><Facts facts={[!!exercises && t.train.exN(num(exercises)), before && t.train.was(before)]} /></p>{/if}
      </div>
    </li>
  {/each}
</ul>
