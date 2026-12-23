<!-- A training session's menu: done, or skip it today, which returns the day to its rest target. -->
<script lang="ts">
  import Floating from '$ui/Floating.svelte';
  import Button from '$ui/Button.svelte';
  import { cards } from '$ui/cards.svelte';
  import { logSession } from '$data/actions';
  import * as t from '$words';

  function mark(status: 'done' | 'skipped') {
    const s = cards.session;
    if (s) logSession({ date: s.date, sessionKey: s.key, status });
    cards.session = null;
  }
</script>

<Floating bind:open={() => cards.session !== null, (v) => { if (!v) cards.session = null; }} title={cards.session?.name ?? ''} testid="session-card">
  <div class="flex flex-col gap-2">
    <Button variant="primary" size="lg" full onclick={() => mark('done')} data-testid="session-mark-done">{t.today.done}</Button>
    <Button size="lg" full onclick={() => mark('skipped')} data-testid="session-skip">{t.today.skip}</Button>
  </div>
</Floating>
