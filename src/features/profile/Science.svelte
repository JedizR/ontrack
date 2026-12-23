<!-- Where the numbers come from: every constant with its value, source and status, a tap for the citation; then the food
     tables, credited. -->
<script lang="ts">
  import Row from '$ui/Row.svelte';
  import { C } from '$core/engine';
  import { num } from '$core/format';
  import { SCIENCE } from '$core/tables/science';
  import { FOOD_SOURCES, OFF_SOURCE, SOURCES } from '$core/tables/sources';
  import * as t from '$words';

  let opened = $state<keyof typeof C | null>(null);
  const partOf = (key: keyof typeof C, part: string) => ((key === 'neat' || key === 'neatSteps' ? t.move : t.science.parts) as unknown as Record<string, string>)[part] ?? part;
</script>

<p class="text-body">{t.science.intro}</p>
<p class="text-callout text-ink-2 mt-2">{t.science.statusKey}</p>

{#each SCIENCE as g (g.group)}
  <h3 class="text-subhead mt-8 mb-1">{t.science.groups[g.group]}</h3>
  <div data-testid="science-{g.group}">
    {#each g.keys as key (key)}
      {@const c = C[key] as (typeof C)[typeof key]}
      <Row title={t.science.names[key]} onclick={() => (opened = opened === key ? null : key)} testid="science-{key}">
        {#snippet caption()}
          {#if typeof c.value === 'number'}<span class="text-ink num block" data-testid="science-value">{num(c.value, 4)} {c.unit}</span>{/if}
          <span class="block">{c.source === 'OT' ? t.science.ours : SOURCES[c.source]?.short}</span>
          <span class="block" data-testid="science-status">{t.science.status[c.status]}</span>
          {#if opened === key}
            {#if typeof c.value === 'object'}
              {#each Object.entries(c.value) as [part, v] (part)}<span class="text-ink flex justify-between gap-4"><span>{partOf(key, part)}</span><span class="num">{num(v, 4)}</span></span>{/each}
            {/if}
            {#if 'note' in c && c.note}<span class="mt-1 block">{c.note}</span>{/if}
            {#if c.source !== 'OT'}<span class="mt-1 block" data-testid="science-cite">{SOURCES[c.source]?.cite}</span>{/if}
            {#if key.startsWith('met')}<span class="mt-1 block">{t.science.met}</span>{/if}
          {/if}
        {/snippet}
      </Row>
    {/each}
  </div>
{/each}

<h3 class="text-subhead mt-8 mb-1">{t.science.foods}</h3>
<p class="text-callout text-ink-2">{t.science.foodsLine}</p>
<div data-testid="science-foods">
  {#each [...Object.values(FOOD_SOURCES), OFF_SOURCE] as f (f.name)}
    <Row title={f.name}>
      {#snippet caption()}
        {#if f.terms}<a class="inline-flex min-h-11 items-center underline" href={f.terms} target="_blank" rel="noopener">{t.science.terms}</a>{/if}
      {/snippet}
    </Row>
  {/each}
</div>
