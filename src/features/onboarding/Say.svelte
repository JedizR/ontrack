<!-- A question, said a word at a time. It takes the focus, so a screen reader reads it first. -->
<script lang="ts">
  let { text }: { text: string } = $props();
</script>

{#key text}
  <h1 class="text-title text-balance" tabindex="-1" {@attach (el) => el.focus({ preventScroll: true })}>{#each text.split(' ') as word, i (i)}{#if i}{' '}{/if}<span class="say" style="--i: {i}">{word}</span>{/each}</h1>
{/key}

<style>
  .say { display: inline-block; animation: say var(--d-move) var(--ease-out) backwards; animation-delay: calc(var(--d-fade) + var(--i) * 45ms); }
  @keyframes say { from { opacity: 0; translate: 0 0.7em; } }
</style>
