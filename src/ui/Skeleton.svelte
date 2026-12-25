<!-- The shape of what is coming, at its size, breathing. -->
<script lang="ts">
  let { class: cls = '' }: { class?: string } = $props();
</script>

<div class="bg-surface-2 animate-breathe {cls}" aria-hidden="true"></div>
