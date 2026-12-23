<!-- A badge lands: once, after the meal that earned it, and never again for the same one. The days are the hero. -->
<script lang="ts">
  import Floating from '$ui/Floating.svelte';
  import Button from '$ui/Button.svelte';
  import Medal from '$ui/Medal.svelte';
  import { haptic } from '$ui/haptics';
  import { stack } from '$ui/stage.svelte';
  import { prefs } from '$data/prefs.svelte';
  import { db } from '$data/store.svelte';
  import { sync } from '$data/sync.svelte';
  import { badges } from '$core/badges';
  import { num } from '$core/format';
  import * as t from '$words';

  const got = $derived(badges(db.live('meal').map((r) => r.data)).all.filter((b) => b.earned));
  let show = $state<'photo' | number | null>(null), open = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  $effect(() => {
    if (!db.ready) return;
    const seen = prefs.badges, now = got.map((b) => b.id);
    // the first look, once this phone holds the account's meals: what it earned before is simply there
    if (seen === null) { if (sync.pulledNow) prefs.badges = now; return; }
    const fresh = now.filter((b) => !seen.includes(b));
    if (!fresh.length || stack.open) return;
    clearTimeout(timer);
    // the number on the day lands first
    timer = setTimeout(() => { show = fresh.at(-1)!; prefs.badges = now; open = true; haptic(); }, 1400);
    return () => clearTimeout(timer);
  });
</script>

<Floating bind:open title={show === 'photo' ? t.badges.photo : t.badges.days(num(show ?? 0))} bare testid="moment">
  {#if show !== null}
    <div class="grid justify-items-center px-6 pt-10 pb-5 text-center">
      <Medal id={show} earned size={132} land />
      <h2 class="text-title mt-6 text-balance">{show === 'photo' ? t.badges.photo : t.badges.days(num(show))}</h2>
      <p class="text-body text-ink-2 mt-2 text-balance">{show === 'photo' ? t.badges.photoLine : t.badges.line}</p>
      <Button variant="primary" size="lg" full class="mt-7" onclick={() => (open = false)} data-testid="moment-done">{t.badges.done}</Button>
    </div>
  {/if}
</Floating>
