<!-- A step of the session card: find an exercise by name or muscle. -->
<script lang="ts">
  import Chip from '$ui/Chip.svelte';
  import Row from '$ui/Row.svelte';
  import { dot } from '$ui/dot';
  import { EXERCISES } from '$core/tables/exercises';
  import { MUSCLES, type Muscle } from '$core/engine';
  import * as t from '$words';

  let { onpick }: { onpick: (exerciseId: string) => void } = $props();

  let q = $state('');
  let muscle = $state<Muscle | null>(null);
  const list = $derived(EXERCISES.filter((e) => (!muscle || e.primary.includes(muscle)) && e.name.toLowerCase().includes(q.trim().toLowerCase())));
</script>

<div data-testid="exercise-picker">
  <input type="search" autocomplete="off" spellcheck="false" aria-label={t.train.search} placeholder={t.train.search} bind:value={q} class="field appearance-none [&::-webkit-search-cancel-button]:appearance-none" data-testid="exercise-search" />
  <div class="no-scrollbar -mx-5 mt-2 flex overflow-x-auto px-2" role="group" aria-label={t.train.muscle} {@attach dot()} data-no-drag>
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
