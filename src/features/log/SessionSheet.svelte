<!-- SCREENS.md section 6: the training row's menu. Skip today returns the day to its rest target (F8). -->
<script lang="ts">
  import Sheet from '$ui/Sheet.svelte';
  import Button from '$ui/Button.svelte';
  import { sheets } from '$ui/sheets.svelte';
  import { logSession } from '$data/actions';
  import * as t from '$words';

  function done() {
    const s = sheets.session;
    if (s) logSession({ date: s.date, sessionKey: s.key, status: 'done' });
    sheets.session = null;
  }
  function skip() {
    const s = sheets.session;
    if (s) logSession({ date: s.date, sessionKey: s.key, status: 'skipped' });
    sheets.session = null;
  }
</script>

<Sheet bind:open={() => sheets.session !== null, (v) => { if (!v) sheets.session = null; }} title={sheets.session?.name ?? ''} layer="base" testid="session-sheet">
  <div class="flex flex-col gap-2">
    <Button full onclick={done} data-testid="session-mark-done">{t.today.done}</Button>
    <Button full onclick={skip} data-testid="session-skip">{t.today.skip}</Button>
  </div>
</Sheet>
