<!-- Answers as large words, one under another. The dot stands before the picked one, which makes room for it, and the
     others go quiet. Until something is picked they are all in ink. `many`: several can be true, each with its own mark. -->
<script lang="ts" module>
  export type Option = { id?: string; title: string; line?: string; on: boolean; pick: () => void };
</script>
<script lang="ts">
  import Check from '@lucide/svelte/icons/check';
  import { dot } from './dot';
  import { haptic } from './haptics';

  let { options, label, many = false, small = false, testid }: { options: Option[]; label: string; many?: boolean; /** inside a card */ small?: boolean; testid?: string } = $props();
  const picked = $derived(options.some((o) => o.on));
  const travel = dot('before');   // one for good: a new one with every answer would start over and jump
</script>

<div class="flex flex-col" role={many ? 'group' : 'radiogroup'} aria-label={label} {@attach many ? undefined : travel} data-testid={testid}>
  {#each options as o, i (o.title)}
    <button type="button" role={many ? 'checkbox' : 'radio'} aria-checked={o.on} class="word relative py-2.5 text-left transition-colors duration-[var(--d-settle)] active:opacity-60 {small ? 'text-subhead min-h-12' : 'text-heading min-h-14 short:min-h-12 short:py-2'} {o.on || !picked ? 'text-ink' : 'text-ink-3'}" style="--i: {i}" onclick={() => { haptic(); o.pick(); }} data-testid={o.id}>
      <span class="relative block">
        {#if many}<i class="border-edge absolute top-[0.5lh] left-0 grid size-6 -translate-y-1/2 place-items-center rounded-full border-[1.75px]" aria-hidden="true"><i class="mark bg-ink text-canvas absolute -inset-[1.75px] grid place-items-center rounded-full" class:on={o.on}><Check size={14} strokeWidth={3} /></i></i>
        {:else}<i class="absolute top-0 left-0 h-[1lh] w-3" data-dot aria-hidden="true"></i>{/if}
        <span class="block text-balance transition-[translate] duration-[var(--d-move)] ease-[var(--spring)]" style:translate={many ? '40px' : o.on ? '26px' : '0'} style:margin-right={many ? '40px' : '26px'}>{o.title}</span>
        {#if o.line}<span class="text-callout mt-0.5 block font-normal tracking-normal transition-[translate] duration-[var(--d-move)] ease-[var(--spring)] {o.on || !picked ? 'text-ink-2' : ''}" style:translate={many ? '40px' : o.on ? '26px' : '0'} style:margin-right={many ? '40px' : '26px'}>{o.line}</span>{/if}
      </span>
    </button>
  {/each}
</div>

<style>
  .mark { scale: 0; transition: scale var(--d-leave) var(--ease-out); }
  .mark.on { scale: 1; transition: scale var(--d-pop) var(--spring-pop); }
</style>
