<!-- A supplement: logged by the scoop, or set up from the user's own tub (its barcode or label). Ontrack never suggests a
     supplement or an amount. -->
<script lang="ts">
  import { untrack } from 'svelte';
  import ScanBarcode from '@lucide/svelte/icons/scan-barcode';
  import Floating from '$ui/Floating.svelte';
  import Button from '$ui/Button.svelte';
  import Chip from '$ui/Chip.svelte';
  import Count from '$ui/Count.svelte';
  import { dot } from '$ui/dot';
  import Disclosure from '$ui/Disclosure.svelte';
  import Facts from '$ui/Facts.svelte';
  import Skeleton from '$ui/Skeleton.svelte';
  import SourceLabel from '$ui/SourceLabel.svelte';
  import Stepper from '$ui/Stepper.svelte';
  import { cards } from '$ui/cards.svelte';
  import { view } from '$ui/view.svelte';
  import { haptic } from '$ui/haptics';
  import { toast, undoToast } from '$ui/toast.svelte';
  import { db } from '$data/store.svelte';
  import { deleteMeal, findProduct, logSupplement, readLabel, removeSupplement, saveSupplement } from '$data/actions';
  import { loadFoods, type Food } from '$core/tables/foods';
  import { FOOD_SOURCES } from '$core/tables/sources';
  import { GLASS_ML, MAX_MILK_G, MAX_SCOOPS, MILKS, PRESET_FOOD, fromServing, kindsFor, mlOf, gramsOf, noCalories, oneScoop, perScoopOf, scoopOf, scoopsIn, supplementItems, type Kind } from '$core/supplements';
  import { per100From, type LabelMacros } from '$core/products';
  import { planFor, totals } from '$core/day';
  import { atTime, stampOn, timeOf, today } from '$core/dates';
  import { num } from '$core/format';
  import * as t from '$words';
  import { supplementSchema, type Meal, type Supplement } from '$core/records';
  import Capture from './Capture.svelte';

  type Values = Supplement['perScoop'];
  const NUTRIENTS = [['kcal', 10], ['protein', 0.5], ['carbs', 0.5], ['fat', 0.5]] as const;

  let step = $state<'amount' | 'form' | 'scan' | 'busy'>('form');
  let id = $state<string | null>(null);
  let mealId = $state<string | undefined>();
  // the form, in the label's terms: a serving, the scoops in it, the values in it
  let kind = $state<Kind>('whey');
  let name = $state(''), servingG = $state(0), per = $state(1);
  let preset = $state<Food | undefined>(); // the food table's typical values, which follow the serving
  let base = $state<LabelMacros | undefined>(); // values per 100 g from the tub, which follow it the same way
  let own = $state<LabelMacros | null>(null); // typed or printed values; a macro the label did not show is null
  let origin = $state<'typical' | 'off' | 'label' | 'typed'>('typed');
  let open = $state(false);
  let note = $state(''); // why the scan did not fill the form
  // the amount
  let scoops = $state(1), mix = $state<string | null>(null), milkG = $state(0), time = $state('');
  let foods = $state<Food[] | null>(null), failed = $state(false);
  let ask = 0; // an answer that is no longer the latest is dropped

  async function load() {
    try {
      foods = await loadFoods();
      failed = false;
    } catch {
      failed = true;
      if (!mealId) mix = null; // water, except on a logged entry, which must not lose its milk
    }
    return foods ?? [];
  }
  const byId = $derived(new Map((foods ?? []).map((f) => [f.id, f])));
  const milks = $derived(MILKS.flatMap((m) => byId.get(m) ?? []));
  const kinds = $derived(kindsFor(planFor(db.live('plan'), today())?.goal));

  const s = $derived(id ? db.get('supplement', id) : undefined);
  const values = $derived(own ?? perScoopOf(preset ?? (base && { per100: base }), servingG));
  const missing = $derived(values.protein === null || values.carbs === null || values.fat === null);
  const kept = $derived(missing ? null : oneScoop(servingG, per, values as Values)); // what is stored: one scoop
  const typical = $derived(origin === 'typical' && own === null && !!(preset || base));
  const heavy = $derived(servingG > 0 && (values.protein ?? 0) + (values.carbs ?? 0) + (values.fat ?? 0) > servingG);
  const usual = $derived(s?.lastScoops ?? 1);
  const savable = $derived(!!name.trim() && !heavy && !!kept && supplementSchema.safeParse({ name: name.trim(), kind, ...kept, lastScoops: usual }).success);

  const zero = $derived(!!s && noCalories(s));
  const milk = $derived(mix && !zero ? byId.get(mix) : undefined);
  const sum = $derived(totals(s && id ? supplementItems(id, s, scoops, milk ? { food: milk, grams: milkG, mine: db.get('food', milk.id)?.per100 } : undefined) : []));
  const ready = $derived(!mix || zero || !!milk); // a milk still loading is not logged as water

  const close = () => { cards.supplement = null; };
  function toAmount(sup: Supplement, logged?: Meal) {
    const mixed = logged?.items.find((i) => i.foodId);
    scoops = logged?.items[0]?.scoops ?? sup.lastScoops;
    mix = logged ? (mixed?.foodId ?? null) : (sup.lastMix?.foodId ?? null);
    milkG = (logged ? mixed?.grams : sup.lastMix?.grams) ?? 0;
    time = logged ? timeOf(logged.at) : '';
    step = 'amount';
  }

  $effect(() => {
    const o = cards.supplement;
    untrack(() => {
      ask++;
      if (!o) return;
      id = o.id;
      mealId = o.meal;
      note = name = '';
      if (!foods) void load();
      if (!o.id) { origin = 'typed'; step = 'form'; return void choose(o.kind ?? 'whey'); }
      const sup = db.get('supplement', o.id);
      const logged = o.meal ? db.get('meal', o.meal) : undefined;
      if (!sup || (o.meal && !logged)) return close();
      toAmount(sup, logged);
    });
  });
  // removed on another device while open
  $effect(() => { if (cards.supplement && id && !s) untrack(close); });

  /** A kind picked: its name and, where the food table has it, typical values. What came from the tub stays. */
  async function choose(k: Kind) {
    const named = !name || Object.values(t.supplement.kinds).includes(name as never);
    kind = k;
    if (origin === 'off' || origin === 'label') return;
    if (named) name = k === 'other' ? '' : t.supplement.kinds[k];
    const me = ++ask;
    const list = PRESET_FOOD[k] ? (foods ?? (await load())) : [];
    if (me !== ask) return;
    preset = list.find((f) => f.id === PRESET_FOOD[k]);
    base = undefined;
    own = null;
    per = 1;
    servingG = scoopOf(preset);
    origin = preset ? 'typical' : 'typed';
    open = !preset;
  }
  /** The form filled from the tub. */
  function fill(o: ReturnType<typeof fromServing>, from: 'off' | 'label' | 'typed') {
    ({ servingG, scoops: per, base, own } = o);
    preset = undefined;
    origin = from;
    open = true;
    step = 'form';
  }
  async function look(code: string) {
    const me = ++ask;
    note = '';
    step = 'busy';
    const r = await findProduct(code);
    if (me !== ask) return;
    if (r.kind !== 'found') {
      note = r.kind === 'offline' ? t.supplement.tubOffline : r.kind === 'failed' ? t.scan.failed : t.supplement.tubMissing;
      return void (step = 'form');
    }
    const p = r.product;
    if (!id) name = p.name.slice(0, 60);
    fill(fromServing({ per100: p.per100, servingG: p.servingG, scoops: scoopsIn(p.serving) }), p.source === 'off' ? 'off' : p.source === 'label' ? 'label' : 'typed');
  }
  async function readFrom(file: Blob) {
    const me = ++ask;
    note = '';
    step = 'busy';
    const r = await readLabel(file, today());
    if (me !== ask) return;
    if (!r.ok) {
      note = r.error === 'offline' ? t.scan.readOffline : r.error === 'not_food' ? t.scan.notLabel : r.error === 'daily_limit' ? t.scan.limit(num(('usage' in r && r.usage?.limit) || 0)) : t.scan.readFailed;
      return void (step = 'form');
    }
    const { per100, perServing, servingG: g, scoops: n } = r.label;
    fill(fromServing({ per100, perServing, servingG: g, scoops: n }), 'label');
  }
  /** The form for the one being logged; `scan` goes straight to the tub. */
  function edit(to: 'form' | 'scan') {
    if (!s) return;
    kind = s.kind;
    name = s.name;
    note = '';
    preset = undefined;
    servingG = s.scoopG;
    per = 1; // kept as one scoop, so it shows as a serving of one
    // typical values keep following the scoop, so they stay typical until one is changed
    const follow = s.typical && s.scoopG > 0;
    base = follow ? per100From(s.perScoop, s.scoopG) : undefined;
    own = follow ? null : { ...s.perScoop };
    origin = s.typical ? 'typical' : 'typed';
    open = true;
    step = to;
  }
  // a field only touched (the stepper sets on blur) leaves typical values following the scoop
  const setValue = (key: keyof Values, v: number | null) => { if (values[key] !== v) own = { ...values, [key]: v }; };

  function save() {
    if (!savable || !kept) return;
    const lastMix = s?.lastMix;
    const data: Supplement = { name: name.trim(), kind, scoopG: kept.scoopG, perScoop: { ...kept.perScoop }, lastScoops: usual, ...(lastMix ? { lastMix: { ...lastMix } } : {}), ...(typical ? { typical: true as const } : {}) };
    id = saveSupplement(data, id ?? undefined);
    toAmount(data);
  }
  function removeIt() {
    if (!id || !s) return;
    const n = s.name;
    const undo = removeSupplement(id);
    close();
    undoToast(t.supplement.removed(n), undo);
  }
  /** A milk picked: the millilitres shown stay (a glass the first time), its grams follow its own cup. */
  function pour(f: Food) {
    const was = milk ?? (s?.lastMix ? byId.get(s.lastMix.foodId) : undefined);
    mix = f.id;
    milkG = Math.min(MAX_MILK_G, gramsOf(f, was && milkG ? mlOf(was, milkG) : GLASS_ML));
  }
  function add() {
    if (!s || !id || !ready) return;
    const m = milk ? { food: milk, grams: milkG } : null;
    if (mealId) {
      const logged = db.get('meal', mealId);
      // an untouched time keeps its seconds, so entries in the same minute keep their order
      if (logged) logSupplement(id, scoops, m, logged.date, /^\d\d:\d\d$/.test(time) && time !== timeOf(logged.at) ? atTime(logged.date, time) : logged.at, mealId);
      close();
      return void toast(t.toast.changesSaved);
    }
    const undo = logSupplement(id, scoops, m, view.date, stampOn(view.date));
    if (!undo) return;
    haptic();
    const said = zero ? t.supplement.tookToast(s.name) : t.add.logged(s.name);
    close();
    undoToast(said, undo);
  }
  function deleteEntry() {
    if (!mealId || !s) return;
    const n = s.name;
    haptic();
    const undo = deleteMeal(mealId);
    close();
    undoToast(t.supplement.deleted(n), undo);
  }

  const title = $derived(step === 'scan' || step === 'busy' ? t.supplement.scanTub : id ? (s?.name ?? '') : t.supplement.setup);
  const back = $derived(
    step === 'scan' || step === 'busy' ? () => { ask++; step = 'form'; }
    : step === 'form' && id ? () => (step = 'amount')
    : undefined,
  );
</script>

{#snippet footer()}
  {#if step === 'form'}<Button variant="primary" size="lg" full disabled={!savable} onclick={save} data-testid="supplement-save">{id ? t.meal.save : t.supplement.save}</Button>
  {:else}<Button variant="primary" size="lg" full disabled={!ready} onclick={add} data-testid="supplement-add">{mealId ? t.meal.save : zero ? t.supplement.take : t.search.add(num(sum.kcal))}</Button>{/if}
{/snippet}

<Floating bind:open={() => cards.supplement !== null, (v) => { if (!v) close(); }} {title} {step} testid="supplement-card" footer={step === 'form' || step === 'amount' ? footer : undefined} onback={back} backLabel={t.supplement.back}>
  {#if step === 'scan'}
    <Capture oncode={(c) => void look(c)} onphoto={(f) => void readFrom(f)} />
  {:else if step === 'busy'}
    <div class="flex flex-col gap-4" aria-busy="true">
      <p class="text-callout text-ink-2" aria-live="polite">{t.supplement.reading}</p>
      {#each [0, 1, 2] as i (i)}<Skeleton class="h-12 rounded-md" />{/each}
    </div>
  {:else if step === 'form'}
    <div class="flex flex-col gap-3" data-testid="supplement-form">
      {#if !id}
        <div class="no-scrollbar -mx-5 flex overflow-x-auto px-2" role="group" {@attach dot()} aria-label={t.supplement.kind} data-testid="supplement-kinds">
          {#each kinds as k (k)}<Chip selected={kind === k} onclick={() => void choose(k)} testid="kind-{k}">{t.supplement.kinds[k]}</Chip>{/each}
        </div>
      {/if}
      <Button full onclick={() => (step = 'scan')} data-testid="tub-scan"><ScanBarcode size={20} strokeWidth={2} aria-hidden="true" />{t.supplement.scanTub}</Button>
      <p class="text-callout text-alert empty:hidden" role="alert" data-testid="supplement-note">{note}</p>
      <input type="text" maxlength="60" enterkeyhint="done" autocomplete="off" aria-label={t.supplement.name} placeholder={t.supplement.nameHint} bind:value={name} class="field" data-testid="supplement-name" />
      <div class="flex flex-wrap items-center justify-between gap-x-3"><span class="text-body">{t.supplement.serving}</span><div class="ml-auto"><Stepper bind:value={servingG} min={0} max={1000} unit={t.after.g} label={t.after.grams} testid="supplement-serving" column /></div></div>
      <Disclosure title={t.supplement.perServing} line={missing ? undefined : `${num(values.kcal)} ${t.after.kcal}`} bind:open testid="supplement-values">
        <div class="flex flex-col gap-2">
          <div class="flex flex-wrap items-center justify-between gap-x-3"><span class="text-body">{t.supplement.scoopsPer}</span><div class="ml-auto"><Stepper bind:value={per} step={0.5} min={0.5} max={MAX_SCOOPS} label={t.supplement.scoopsPer} testid="supplement-per" column /></div></div>
          {#each NUTRIENTS as [key, by] (key)}
            {@const label = key === 'kcal' ? t.quick.calories : t.quick[key]}
            <div class="flex flex-wrap items-center justify-between gap-x-3"><span class="text-body">{label}</span><div class="ml-auto"><Stepper bind:value={() => values[key], (v) => setValue(key, v)} step={by} min={0} max={key === 'kcal' ? 2000 : 1000} unit={key === 'kcal' ? t.after.kcal : t.after.g} {label} testid="supplement-{key}" column /></div></div>
          {/each}
        </div>
      </Disclosure>
      {#if heavy}<p class="text-callout text-alert" role="alert" data-testid="supplement-heavy">{t.supplement.heavy}</p>
      {:else if missing}<p class="text-callout text-alert" role="alert" data-testid="supplement-missing">{t.scan.fillIn(values)}</p>
      {:else if noCalories({ perScoop: values })}<p class="text-callout text-ink-2" data-testid="supplement-zero">{t.supplement.zero}</p>{/if}
      <p class="text-caption text-ink-3" data-testid="supplement-why">{origin === 'typical' ? t.supplement.why(FOOD_SOURCES['usda-sr-legacy'].name) : origin === 'off' ? t.supplement.fromOff : origin === 'label' ? t.supplement.fromPhoto : t.supplement.copy}</p>
      {#if id}<Button variant="danger" class="self-start -ml-5" onclick={removeIt} data-testid="supplement-remove">{t.supplement.remove}</Button>
      {:else}<p class="text-caption text-ink-3">{t.supplement.noAdvice}</p>{/if}
    </div>
  {:else if s}
    <div class="flex flex-col gap-4" data-testid="supplement-amount">
      {#if zero}
        <p class="text-body text-ink-2" data-testid="supplement-zero">{t.supplement.zero}</p>
      {:else}
        <div>
          <p class="text-display num" aria-live="polite"><span aria-hidden="true" data-testid="supplement-kcal"><Count value={sum.kcal} /></span><span class="sr-only">{num(sum.kcal)}</span> <span class="text-subhead text-ink-3">{t.after.kcal}</span></p>
          <p class="text-callout text-ink-2 mt-1" data-testid="supplement-macros"><Facts facts={[t.after.proteinN(num(sum.protein, 1)), t.after.carbsN(num(sum.carbs, 1)), t.after.fatN(num(sum.fat, 1))]} /></p>
        </div>
      {/if}
      <div class="flex flex-wrap items-center justify-between gap-x-3"><span class="text-body">{t.supplement.scoops}</span><div class="ml-auto"><Stepper bind:value={scoops} step={0.5} min={0.5} max={MAX_SCOOPS} label={t.supplement.scoops} testid="supplement-scoops" column /></div></div>
      {#if !zero}
        <div class="no-scrollbar -mx-5 flex overflow-x-auto px-2" role="group" {@attach dot()} aria-label={t.supplement.mix} data-testid="supplement-mix">
          <Chip selected={!mix} onclick={() => (mix = null)}>{t.supplement.water}</Chip>
          {#each milks as f (f.id)}<Chip selected={mix === f.id} onclick={() => pour(f)}>{t.supplement.milks[f.id as keyof typeof t.supplement.milks] ?? f.name}</Chip>{/each}
        </div>
        {#if failed}<p class="text-caption text-ink-2" role="alert">{t.supplement.milkFailed}</p>{/if}
        {#if milk}<div class="flex flex-wrap items-center justify-between gap-x-3"><span class="text-body">{t.supplement.milk}</span><div class="ml-auto"><Stepper bind:value={() => mlOf(milk, milkG), (ml) => (milkG = Math.min(MAX_MILK_G, gramsOf(milk, ml)))} step={50} min={50} max={mlOf(milk, MAX_MILK_G)} unit={t.after.ml} label={t.after.millilitres} testid="supplement-milk" column /></div></div>{/if}
      {/if}
      {#if mealId}
        <div class="flex flex-wrap items-center justify-between gap-3"><label for="supplement-time" class="text-body">{t.meal.time}</label><input id="supplement-time" type="time" bind:value={time} class="field num w-auto!" data-testid="supplement-time" /></div>
        <Button variant="danger" class="-ml-5 self-start" onclick={deleteEntry} data-testid="supplement-delete">{t.supplement.delete}</Button>
      {:else}
        <div class="-ml-4 flex flex-wrap items-center">
          {#if s.typical}<Button variant="plain" size="sm" onclick={() => edit('scan')} data-testid="supplement-define"><SourceLabel source="typical" />{' '}{t.supplement.define}</Button>{/if}
          <Button variant="plain" size="sm" onclick={() => edit('form')} data-testid="supplement-edit">{t.supplement.edit}</Button>
        </div>
      {/if}
    </div>
  {/if}
</Floating>
