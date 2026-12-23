<!-- R5, the owner: change the goal from Progress and Profile, not only Settings (Future Pro's Change goal, MacroFactor's
     live target): the goal, its pace and goal weight, and the target it gives from tomorrow, saved together. -->
<script lang="ts">
  import Floating from '$ui/Floating.svelte';
  import Button from '$ui/Button.svelte';
  import PlanPage from '$features/profile/PlanPage.svelte';
  import { cards } from '$ui/cards.svelte';
  import * as t from '$words';

  let page = $state<PlanPage | null>(null);
</script>

{#snippet footer()}
  {#if page}<Button variant="primary" size="lg" full disabled={!page.ready()} onclick={() => page?.save()} data-testid="goal-save">{page.label()}</Button>{/if}
{/snippet}

<Floating bind:open={cards.goal} title={t.goalSheet.title} {footer} testid="goal-sheet">
  <p class="text-callout text-ink-2 mb-4">{t.goalSheet.lead}</p>
  <!-- a fresh copy of the plan each time it opens -->
  {#if cards.goal}<PlanPage bind:this={page} mode="goal" done={() => (cards.goal = false)} />{/if}
</Floating>
