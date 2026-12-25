<!-- A step of the session card: find an exercise by name or muscle. In the place of another, it opens on that one's muscle. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import Chip from '$ui/Chip.svelte';
  import Row from '$ui/Row.svelte';
  import { dot } from '$ui/dot';
  import { EXERCISES } from '$core/tables/exercises';
  import { MUSCLES, type Muscle } from '$core/engine';
  import * as t from '$words';

  let { onpick, instead }: { onpick: (exerciseId: string) => void; /** the exercise it takes the place of */ instead?: string } = $props();

  let q = $state('');
  let muscle = $state<Muscle | null>(untrack(() => EXERCISES.find((e) => e.id === instead)?.primary[0] ?? null));
  const list = $derived(EXERCISES.filter((e) => e.id !== instead && (!muscle || e.primary.includes(muscle)) && e.name.toLowerCase().includes(q.trim().toLowerCase())));
  // the muscle it opens on may be past the edge
  const shown = (row: HTMLElement) => { const on = row.querySelector<HTMLElement>('[aria-pressed="true"]')!; row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2; };
</script>

<div data-testid="exercise-picker">
  <input type="search" autocomplete="off" spellcheck="false" aria-label={t.train.search} placeholder={t.train.search} bind:value={q} class="field appearance-none [&::-webkit-search-cancel-button]:appearance-none" data-testid="exercise-search" />
  <div class="no-scrollbar -mx-5 mt-2 flex overflow-x-auto px-2" role="group" aria-label={t.train.muscle} {@attach dot()} {@attach shown} data-no-drag>
    <Chip selected={muscle === null} onclick={() => (muscle = null)}>{t.train.allMuscles}</Chip>
    {#each MUSCLES as m (m)}<Chip selected={muscle === m} onclick={() => (muscle = m)}>{t.train.muscles[m]}</Chip>{/each}
  </div>
  <div class="mt-2">
    {#each list as e (e.id)}
      <Row title={e.name} caption={e.primary.map((m) => t.train.muscles[m]).join(', ')} onclick={() => onpick(e.id)} testid="exercise-option" />
    {:else}
      <p class="text-callout text-ink-2 mt-3">{t.train.noMatch}</p>
    {/each}
  </div>
</div>
