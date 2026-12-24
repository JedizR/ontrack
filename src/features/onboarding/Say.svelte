<!-- A question, said a word at a time, each coming into focus. It takes the focus, so a screen reader reads it first. -->
<script lang="ts">
  let { text, class: cls = 'text-title' }: { text: string; class?: string } = $props();
</script>

{#key text}
  <h1 class="{cls} text-balance" tabindex="-1" {@attach (el) => el.focus({ preventScroll: true })}>{#each text.split(' ') as word, i (i)}{#if i}{' '}{/if}<span class="say" style="--i: {i}">{word}</span>{/each}</h1>
{/key}

<style>
  .say { display: inline-block; animation: say var(--d-move) var(--ease-out) backwards; animation-delay: calc(var(--d-press) + var(--i) * 35ms); }
  @keyframes say { from { opacity: 0; filter: blur(5px); translate: 0 calc(var(--way, 1) * 0.7em); } }
</style>
