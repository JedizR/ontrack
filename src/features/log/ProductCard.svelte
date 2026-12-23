<!-- A packaged food, from the barcode the camera read or a photo of its label: the user's own product, a shared one or
     Open Food Facts, at an amount. One that nobody has is read from its label, checked, kept, and shared with everyone. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import Floating from '$ui/Floating.svelte';
  import Button from '$ui/Button.svelte';
  import Chip from '$ui/Chip.svelte';
  import Count from '$ui/Count.svelte';
  import { dot } from '$ui/dot';
  import Facts from '$ui/Facts.svelte';
  import Skeleton from '$ui/Skeleton.svelte';
  import SourceLabel from '$ui/SourceLabel.svelte';
  import Stepper from '$ui/Stepper.svelte';
  import { cards } from '$ui/cards.svelte';
  import { view } from '$ui/view.svelte';
  import { haptic } from '$ui/haptics';
  import { toast, undoToast } from '$ui/toast.svelte';
  import { deleteMeal, findProduct, logProduct, readLabel, saveMeal, saveProduct, shareProduct, type Found, type LabelResult } from '$data/actions';
  import { OFF_SOURCE } from '$core/tables/sources';
  import { MAX_AMOUNT, ZERO, labelProblem, per100From, portionsOf, scaleTo, servingsNear, startOf, type LabelMacros, type Macros } from '$core/products';
  import { stampOn, today } from '$core/dates';
  import { num } from '$core/format';
  import * as t from '$words';
  import type { LabelRead } from '$core/analysis';
  import type { Product } from '$core/records';
  import Capture from './Capture.svelte';

  type Step = 'finding' | 'product' | 'new' | 'failed' | 'shoot' | 'reading' | 'label';
  const NUTRIENTS = [['kcal', 10], ['protein', 0.5], ['carbs', 0.5], ['fat', 0.5]] as const;

  let step = $state<Step>('finding');
  /** where Back goes from the camera and the label */
  let home = $state<Step>('new');
  let code = $state(''); // empty: a label photographed with no barcode, logged but not kept
  let found = $state<Found | null>(null);
  let product = $state<Product | null>(null);
  let grams = $state(100);
  let name = $state(''), unit = $state<'g' | 'ml'>('g'), servingG = $state(0), packG = $state<number | undefined>();
  let values = $state<LabelMacros>({ ...ZERO });
  /** what the photo read, to tell Label (kept as read) from Yours (changed) */
  let read = $state<string | null>(null);
  let failure = $state<Exclude<LabelResult, { ok: true }> | null>(null);
  /** why Use default values left the user's numbers */
  let stuck = $state('');
  let ask = 0; // an answer that is no longer the latest is dropped

  $effect(() => {
    const from = cards.product;
    untrack(() => {
      ask++;
      if (!from) return;
      product = found = null;
      code = '';
      if ('code' in from) void look(from.code);
      else { home = 'shoot'; void readFrom(from.label); }
    });
  });

  const item = $derived(product ? scaleTo(product.per100, grams) : ZERO);
  const u = $derived((product?.unit ?? unit) === 'ml' ? t.after.ml : t.after.g);
  const unitName = $derived((product?.unit ?? unit) === 'ml' ? t.after.millilitres : t.after.grams);
  const portions = $derived(product ? portionsOf(product) : []);
  const problem = $derived(labelProblem(servingG, values));
  const shown = $derived(problem && (problem !== 'serving' || values.kcal || values.protein || values.carbs || values.fat));
  const snapshot = () => JSON.stringify([servingG, values]);

  async function look(c: string) {
    const me = ++ask;
    code = c;
    stuck = '';
    step = 'finding';
    const r = await findProduct(c);
    if (me !== ask) return;
    found = r;
    if (r.kind === 'found') {
      product = r.product;
      grams = startOf(r.product);
      step = home = 'product';
    } else step = home = r.kind === 'empty' || r.kind === 'missing' ? 'new' : 'failed';
  }

  /** The values to check, empty or filled in. */
  function toLabel(o: { name?: string; unit?: 'g' | 'ml'; servingG?: number; values?: LabelMacros; packG?: number } = {}, fromPhoto = false) {
    name = o.name || (found?.kind === 'empty' ? found.name : '');
    unit = o.unit ?? 'g';
    servingG = o.servingG ?? 0;
    values = { ...(o.values ?? ZERO) };
    packG = o.packG;
    read = fromPhoto ? snapshot() : null;
    step = 'label';
  }
  function correct() {
    if (!product) return;
    const s = product.servingG ?? 100;
    toLabel({ name: product.name, unit: product.unit, servingG: s, values: scaleTo(product.per100, s), packG: product.packG });
  }
  /** A label as read: the serving's numbers when printed, else the 100 g column on a 100 g serving. */
  function fromRead(l: LabelRead) {
    const s = l.servingG ?? (l.perServing ? 0 : 100);
    const pack = l.servingsPerPack && s ? Math.round(s * l.servingsPerPack * 10) / 10 : 0;
    toLabel({ name: l.name, unit: l.unit, servingG: s, values: l.perServing ?? (l.per100 ? scaleTo(l.per100, s || 100) : ZERO), packG: pack && pack <= MAX_AMOUNT ? pack : undefined }, true);
  }
  async function readFrom(file: Blob) {
    const me = ++ask;
    failure = null;
    step = 'reading';
    const r = await readLabel(file, today());
    if (me !== ask) return;
    if (r.ok) fromRead(r.label);
    else failure = r;
  }

  function save() {
    if (!name.trim() || problem) return;
    const keep = product ? { brand: product.brand, lastG: product.lastG } : found?.kind === 'empty' ? { brand: found.brand, lastG: undefined } : null;
    const p: Product = {
      name: name.trim(),
      ...(keep?.brand ? { brand: keep.brand } : {}),
      source: read === snapshot() ? 'label' : 'yours',
      unit,
      per100: per100From(values, servingG) as Macros, // no problem, so every macro is filled in
      servingG,
      ...(packG ? { packG } : {}),
      ...(keep?.lastG ? { lastG: keep.lastG } : {}),
    };
    if (code) {
      saveProduct(p, code);
      // nobody had it: now everyone does. Then it is found, so a later correction stays the user's own
      if (!product && (found?.kind === 'missing' || found?.kind === 'empty')) void shareProduct(code, p).then((ok) => ok && toast(t.scan.shared));
    }
    product = p;
    grams = startOf(p);
    stuck = '';
    step = home = 'product';
  }
  /** Open Food Facts' numbers in place of the user's, keeping their name and last amount. */
  async function useDefault() {
    const me = ++ask;
    stuck = '';
    const r = await findProduct(code, true);
    if (me !== ask || !product) return;
    if (r.kind !== 'found') return void (stuck = r.kind === 'offline' ? t.scan.defaultOffline : r.kind === 'failed' ? t.scan.defaultFailed : t.scan.noDefault);
    product = { ...r.product, name: product.name, ...(product.lastG ? { lastG: product.lastG } : {}) };
    saveProduct(product, code);
  }

  function add() {
    if (!product || !grams) return;
    haptic();
    const p = $state.snapshot(product) as Product;
    let undo: () => void;
    if (code) undo = logProduct(code, p, grams, view.date, stampOn(view.date));
    else {
      const id = saveMeal({ date: view.date, at: stampOn(view.date), title: p.name, method: 'barcode', items: [{ name: p.name, grams, ...scaleTo(p.per100, grams), source: p.source }] });
      undo = () => { deleteMeal(id); };
    }
    cards.product = null;
    undoToast(t.add.logged(p.name), undo);
  }

  const readWords = $derived(
    failure?.error === 'offline' ? t.scan.readOffline
    : failure?.error === 'not_food' ? t.scan.notLabel
    : failure?.error === 'daily_limit' ? (failure.usage?.plan === 'free' ? t.review.limitFree(num(failure.usage.limit)) : t.scan.limit(num(failure.usage?.limit ?? 0)))
    : t.scan.readFailed,
  );
  const title = $derived(step === 'product' && product ? product.name : step === 'new' ? t.scan.newTitle : step === 'shoot' || step === 'reading' ? t.scan.photo : step === 'label' ? (product ? t.scan.correct : t.scan.checkTitle) : t.scan.title);
  const back = $derived(
    step === 'reading' ? () => { ask++; step = 'shoot'; }
    : (step === 'shoot' && home !== 'shoot') || step === 'label' ? () => (step = home)
    : undefined,
  );
</script>

{#snippet footer()}
  {#if step === 'product'}<Button variant="primary" size="lg" full disabled={!grams} onclick={add} data-testid="product-add">{t.search.add(num(item.kcal))}</Button>
  {:else if step === 'new'}<Button variant="primary" size="lg" full onclick={() => (step = 'shoot')} data-testid="label-photo">{t.scan.photo}</Button>
  {:else}<Button variant="primary" size="lg" full disabled={!name.trim() || !!problem} onclick={save} data-testid="label-save">{product ? t.meal.save : t.scan.save}</Button>{/if}
{/snippet}

<Floating bind:open={() => cards.product !== null, (v) => { if (!v) cards.product = null; }} {title} {step} testid="product-card" footer={step === 'product' || step === 'new' || step === 'label' ? footer : undefined} onback={back} backLabel={t.scan.back}>
  {#if step === 'finding' || (step === 'reading' && !failure)}
    <div class="flex flex-col gap-4" aria-busy="true">
      <p class="text-callout text-ink-2" aria-live="polite">{step === 'finding' ? t.scan.finding : t.scan.reading}</p>
      <Skeleton class="h-12 w-40 rounded-md" />
      <Skeleton class="h-11 rounded-md" />
      <Skeleton class="h-11 rounded-md" />
    </div>
  {:else if step === 'product' && product}
    <div class="flex flex-col gap-4" data-testid="product">
      <div>
        {#if product.brand}<p class="text-callout text-ink-2" data-testid="product-brand">{product.brand}</p>{/if}
        <p class="text-display num" aria-live="polite"><span aria-hidden="true" data-testid="product-kcal"><Count value={item.kcal} /></span><span class="sr-only">{num(item.kcal)}</span> <span class="text-subhead text-ink-3">{t.after.kcal}</span></p>
        <p class="text-callout text-ink-2 mt-1"><Facts facts={[t.after.proteinN(num(item.protein, 1)), t.after.carbsN(num(item.carbs, 1)), t.after.fatN(num(item.fat, 1))]} /></p>
      </div>
      <div class="no-scrollbar -mx-5 flex overflow-x-auto px-2" role="group" {@attach dot()} aria-label={t.search.portion}>
        {#each portions as p (p.key)}
          <!-- off every chip, the serving one follows the amount to the nearest half serving; a tap snaps to it -->
          {@const n = p.key === 'serving' && !portions.some((o) => o.grams === grams) ? servingsNear(grams, p.grams) : 1}
          {@const g = n === 1 ? p.grams : Math.round(n * p.grams)}
          <Chip selected={grams === g} onclick={() => (grams = g)}>{p.key === 'hundred' ? t.scan.portions.hundred(u) : p.key === 'serving' ? t.scan.portions.serving(num(n, 1)) : t.scan.portions.pack}</Chip>
        {/each}
      </div>
      <div class="flex flex-wrap items-center justify-between gap-2"><span class="text-body">{t.scan.amount}</span><Stepper bind:value={grams} step={10} min={1} max={MAX_AMOUNT} unit={u} label={unitName} testid="product-grams" /></div>
      <div>
        <p class="text-caption text-ink-3" data-testid="product-source">
          {#if product.source === 'off'}{t.search.from(OFF_SOURCE.name)} <a href={OFF_SOURCE.terms} target="_blank" rel="noopener" class="relative underline after:absolute after:-inset-x-2 after:-inset-y-4">{t.search.terms}</a>{:else}<SourceLabel source={product.source} />{/if}
        </p>
        <div class="-ml-4 flex flex-wrap">
          <Button variant="plain" size="sm" onclick={correct} data-testid="product-correct">{t.scan.correct}</Button>
          {#if code && product.source === 'yours'}<Button variant="plain" size="sm" onclick={useDefault} data-testid="product-default">{t.meal.useDefault}</Button>{/if}
        </div>
        <p class="text-callout text-ink-2 empty:hidden" role="alert" data-testid="product-default-failed">{stuck}</p>
      </div>
    </div>
  {:else if step === 'new'}
    <div data-testid="product-new">
      <p class="text-body">{found?.kind === 'empty' ? t.scan.empty(found.name) : t.scan.missing}</p>
      <Button variant="plain" size="sm" class="mt-2 -ml-4" onclick={() => toLabel()} data-testid="label-type">{t.scan.typeLabel}</Button>
    </div>
  {:else if step === 'failed'}
    <div class="flex flex-col gap-3" data-testid="product-failed">
      <p class="text-body" role="alert">{found?.kind === 'offline' ? t.scan.offline : t.scan.failed}</p>
      <Button full onclick={() => look(code)} data-testid="product-retry">{t.scan.retry}</Button>
      <Button variant="plain" full onclick={() => toLabel()} data-testid="label-type">{t.scan.typeLabel}</Button>
    </div>
  {:else if step === 'shoot'}
    <Capture onphoto={(f) => void readFrom(f)} />
  {:else if step === 'reading'}
    <div class="flex flex-col gap-3" data-testid="label-failed">
      <p class="text-body" role="alert">{readWords}</p>
      {#if failure?.error === 'daily_limit' && failure.usage?.plan === 'free'}<Button variant="primary" full onclick={() => { cards.paywall = { from: 'limit' }; }} data-testid="label-pro">{t.review.getPro}</Button>
      {:else}<Button full onclick={() => (step = 'shoot')} data-testid="label-retry">{t.scan.retry}</Button>{/if}
      <Button variant="plain" full onclick={() => toLabel()} data-testid="label-type">{t.scan.typeLabel}</Button>
    </div>
  {:else if step === 'label'}
    <div class="flex flex-col gap-3" data-testid="label">
      <input type="text" maxlength="120" enterkeyhint="done" autocomplete="off" aria-label={t.scan.name} placeholder={t.scan.nameHint} bind:value={name} class="field" data-testid="label-name" />
      <p class="text-callout text-ink-2">{t.scan.check}</p>
      <div class="flex flex-wrap items-center justify-between gap-x-3"><span class="text-body">{t.scan.serving}</span><div class="ml-auto"><Stepper bind:value={servingG} step={5} min={0} max={5000} unit={u} label={unitName} testid="label-serving" column /></div></div>
      <div class="border-line flex flex-col gap-2 border-t pt-3">
        <p class="text-callout text-ink-2">{t.scan.perServing}</p>
        {#each NUTRIENTS as [key, by] (key)}
          {@const label = key === 'kcal' ? t.quick.calories : t.quick[key]}
          <div class="flex flex-wrap items-center justify-between gap-x-3"><span class="text-body">{label}</span><div class="ml-auto"><Stepper bind:value={values[key]} step={by} min={0} max={key === 'kcal' ? 5000 : 1000} unit={key === 'kcal' ? t.after.kcal : t.after.g} {label} testid="label-{key}" column /></div></div>
        {/each}
      </div>
      {#if shown}<p class="text-callout text-alert" role="alert" data-testid="label-problem">{problem === 'heavy' ? t.scan.heavy : problem === 'kcal' ? t.scan.tooMuch : problem === 'missing' ? t.scan.fillIn(values) : t.scan.noServing}</p>{/if}
    </div>
  {/if}
</Floating>
