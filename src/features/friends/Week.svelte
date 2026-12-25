<!-- This week: who logged on which days. Effort only, for people who show theirs, and nobody has a place in a list. -->
<script lang="ts">
  import Row from '$ui/Row.svelte';
  import Switch from '$ui/Switch.svelte';
  import { view } from '$ui/view.svelte';
  import { friends, me, showMyDays, whoOf } from '$data/friends.svelte';
  import { board, weekOf } from '$core/friends';
  import { num } from '$core/format';
  import * as t from '$words';
  import Avatar from './Avatar.svelte';
  import { say } from './say';

  let { people }: { people: string[] } = $props();

  const on = $derived(!!friends.weeks?.[me()]);
  const groups = $derived(on ? board(people.map(whoOf), friends.weeks!, weekOf(view.today)) : []);
  const DAYS = 'grid w-31.5 flex-none grid-cols-7 justify-items-center', N = 'text-body num w-4 flex-none text-right font-medium';
</script>

<section aria-labelledby="week-title" data-testid="board">
  <div class="flex items-end gap-3">
    <h3 id="week-title" class="text-subhead flex-1">{t.social.week}</h3>
    {#if on}<div class="{DAYS} text-caption text-ink-3 mr-7" aria-hidden="true">{#each [6, 0, 1, 2, 3, 4, 5] as d (d)}<span>{t.week.letters[d]}</span>{/each}</div>{/if}
  </div>
  <ul>
    {#each groups as g (g.n)}
      {#each g.rows as p (p.id)}
        <li class="flex min-h-15 items-center gap-3" aria-label={t.social.weekRow(p.name, num(g.n))} data-testid="board-row">
          <Avatar name={p.initial} path={p.path} local={p.local} size="row" />
          <span class="text-body min-w-0 flex-1 truncate font-medium" aria-hidden="true">{p.name}</span>
          <span class={DAYS} aria-hidden="true">{#each p.days as day, i (i)}<i class="size-2.5 rounded-full {day ? 'bg-ink' : 'bg-track'}"></i>{/each}</span>
          <span class={N} aria-hidden="true">{num(g.n)}</span>
        </li>
      {/each}
    {/each}
  </ul>
  <label class="block"><Row title={t.social.showDays} caption={t.social.showDaysLine}>{#snippet trailing()}<Switch bind:checked={() => on, (v) => void showMyDays(v).then(say)} label={t.social.showDays} testid="show-days" />{/snippet}</Row></label>
</section>
