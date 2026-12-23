<!-- SCREENS.md section 6: the training row's menu. Skip today returns the day to its rest target (F8). -->
<script lang="ts">
  import Floating from '$ui/Floating.svelte';
  import Button from '$ui/Button.svelte';
  import { cards } from '$ui/cards.svelte';
  import { logSession } from '$data/actions';
  import * as t from '$words';

  function done() {
    const s = cards.session;
    if (s) logSession({ date: s.date, sessionKey: s.key, status: 'done' });
    cards.session = null;
  }
  function skip() {
    const s = cards.session;
    if (s) logSession({ date: s.date, sessionKey: s.key, status: 'skipped' });
    cards.session = null;
  }
</script>

<Floating bind:open={() => cards.session !== null, (v) => { if (!v) cards.session = null; }} title={cards.session?.name ?? ''} layer="base" testid="session-sheet">
  <div class="flex flex-col gap-2">
    <Button full onclick={done} data-testid="session-mark-done">{t.today.done}</Button>
    <Button full onclick={skip} data-testid="session-skip">{t.today.skip}</Button>
  </div>
</Floating>
