<!-- What a stranger sees first. Plates float round one sentence; the page is scrolled, they drift, gather, and one lands
     in the app and becomes a number. Then five quiet scenes, each a sentence and a working part of the app.
     Everything that moves with the scroll is CSS on scroll timelines, off the main thread. Without them (Safari before 26,
     reduced motion) the same page stands still, finished. -->
<script lang="ts">
  import Button from '$ui/Button.svelte';
  import Count from '$ui/Count.svelte';
  import EdgeBlur from '$ui/EdgeBlur.svelte';
  import Facts from '$ui/Facts.svelte';
  import Meter from '$ui/Meter.svelte';
  import Row from '$ui/Row.svelte';
  import Segmented from '$ui/Segmented.svelte';
  import TrendChart from '$ui/TrendChart.svelte';
  import Wordmark from '$ui/Wordmark.svelte';
  import { cards } from '$ui/cards.svelte';
  import { reducedMotion } from '$ui/haptics';
  import { tap } from '$ui/stage.svelte';
  import { prefs } from '$data/prefs.svelte';
  import { today, yearOf } from '$core/dates';
  import { fresh, step } from '$core/draft';
  import { C } from '$core/engine';
  import { num } from '$core/format';
  import { FREE_AI_PER_DAY, PRICES, TRIAL_DAYS } from '$core/plans';
  import { SOURCES } from '$core/tables/sources';
  import * as t from '$words';
  import * as my from './sample';
  import plate from '$ui/shots/plate.webp';
  import somTam from '$ui/shots/som-tam.webp';
  import tomYum from '$ui/shots/tom-yum.webp';
  import mango from '$ui/shots/mango.webp';
  import curry from '$ui/shots/curry.webp';
  import poke from '$ui/shots/poke.webp';
  import toast from '$ui/shots/toast.webp';
  import salad from '$ui/shots/salad.webp';
  import plateSoft from '$ui/shots/plate-soft.webp';
  import somTamSoft from '$ui/shots/som-tam-soft.webp';
  import tomYumSoft from '$ui/shots/tom-yum-soft.webp';
  import mangoSoft from '$ui/shots/mango-soft.webp';
  import currySoft from '$ui/shots/curry-soft.webp';
  import pokeSoft from '$ui/shots/poke-soft.webp';
  import toastSoft from '$ui/shots/toast-soft.webp';
  import saladSoft from '$ui/shots/salad-soft.webp';

  const L = t.landing;

  /** Everything leaves but the button, which draws in to a dot; the first question's line starts from it. */
  let page = $state<HTMLElement>(), pill = $state<{ left: number; top: number; width: number; height: number }>();
  async function leave(button: HTMLElement) {
    const { left, top, width, height } = button.getBoundingClientRect(), mid = innerWidth / 2;
    tap.x = left + width / 2;
    tap.y = top + height / 2;
    if (reducedMotion() || pill) return;
    pill = { left, top, width, height };
    button.style.visibility = 'hidden';
    for (const el of page?.querySelectorAll<HTMLElement>('.plate') ?? []) {
      const r = el.getBoundingClientRect(), [x = 0, y = 0] = getComputedStyle(el).translate.split(' ').map((v) => parseFloat(v) || 0);
      if (r.bottom > 0 && r.top < innerHeight) el.animate({ translate: [`${x}px ${y}px`, `${x + (r.left + r.width / 2 - mid) * 0.7}px ${y + (r.top + r.height / 2 - innerHeight / 2) * 0.7}px`] }, { duration: LEAVE, easing: 'ease-in', fill: 'forwards' });
    }
    await page?.animate({ opacity: [1, 0] }, { duration: LEAVE, easing: 'ease-in', fill: 'forwards' }).finished;
  }
  const LEAVE = 420;
  const draw = (el: HTMLElement) => { const { width: w, height: h } = pill!; el.animate({ clipPath: ['inset(0 0 round 40px)', `inset(${h / 2 - 8}px ${w / 2 - 8}px round 8px)`] }, { duration: LEAVE, easing: 'cubic-bezier(0.5, 0, 0.1, 1)', fill: 'forwards' }); };

  /** On to the first question, keeping any answers from an earlier visit. */
  async function start(e: MouseEvent) {
    await leave(e.currentTarget as HTMLElement);
    const d = { ...(prefs.draft ?? fresh()), at: 'welcome' as const };
    prefs.draft = { ...d, at: step(d, yearOf(today()), 1) };
    scrollTo({ top: 0 });
  }

  // where each plate rests, from the middle of the screen: [x svw, y svh, size] on a phone (size in svw), then wide (in svh)
  const PLATES: { src: string; soft: string; phone: number[]; wide: number[]; tilt: number }[] = [
    { src: somTam, soft: somTamSoft, phone: [-37, -33, 40], wide: [-36, -24, 34], tilt: -14 },
    { src: tomYum, soft: tomYumSoft, phone: [36, -37, 38], wide: [35, -28, 32], tilt: 18 },
    { src: mango, soft: mangoSoft, phone: [9, -27, 22], wide: [-15, -43, 21], tilt: -9 },
    { src: curry, soft: currySoft, phone: [45, 26, 34], wide: [46, 7, 30], tilt: 24 },
    { src: poke, soft: pokeSoft, phone: [-44, 30, 38], wide: [-46, 12, 30], tilt: -20 },
    { src: toast, soft: toastSoft, phone: [-68, -4, 34], wide: [-29, 35, 27], tilt: 12 },
    { src: salad, soft: saladSoft, phone: [42, 55, 40], wide: [32, 34, 30], tilt: -16 },
  ];
  const MAIN = { phone: [2, 40, 50], wide: [2, 50, 44], tilt: -10 };
  const rest = ({ phone: [x, y, s], wide: [X, Y, S], tilt }: { phone: number[]; wide: number[]; tilt: number }, i: number) =>
    `--x:${x}svw;--y:${y}svh;--s:${s}svw;--X:${X}svw;--Y:${Y}svh;--S:${S}svh;--r:${tilt}deg;--i:${i}`;

  /** Tells whether a mark on the page has been scrolled to; scrolled back past it, it says no again. */
  const passed = (say: (v: boolean) => void) => (el: Element) => {
    const io = new IntersectionObserver((es) => { const e = es.at(-1)!; say(e.boundingClientRect.top < (e.rootBounds?.bottom ?? innerHeight)); }, { rootMargin: '0px 0px -20%' });
    io.observe(el);
    return () => io.disconnect();
  };
  let landed = $state(false);
  let day = $state<'rest' | 'train'>('rest');
  let weighed = $state(false);
  let seated = $state(false);
  const eaten = $derived(landed ? my.before + my.plate : my.before);

  const SEATS = [plate, somTam, poke, toast, curry];
  const seat = (i: number) => { const a = Math.PI * (0.5 + (2 * i) / SEATS.length); return `--cx:${Math.cos(a).toFixed(3)};--cy:${Math.sin(a).toFixed(3)};--i:${i}`; };
  const CITED = [[L.sources.resting, SOURCES[C.mifflin.source]?.short], [L.sources.training, SOURCES[C.metStrength.source]?.short], [L.sources.protein, SOURCES[C.proteinPerKg.source]?.short], [L.sources.thai, L.sources.thaiSource]];
  const H2 = 'text-title sm:text-display max-w-[17em] text-balance';
  const SCENE = 'scene grid justify-items-center gap-12 px-5 py-[16svh] text-center sm:gap-16';
</script>

{#snippet plates(soft = false)}
  {#each PLATES as p, i (p.src)}<div class="plate" style={rest(p, i + 1)}><span class="in"><img class="sharp" src={p.src} alt="" width="400" height="400" decoding="async" />{#if soft}<img class="soft" src={p.soft} alt="" width="160" height="160" />{/if}</span></div>{/each}
{/snippet}

{#snippet kcal()}<span class="text-subhead text-ink-3 font-normal tracking-normal">{' '}{t.after.kcal}</span>{/snippet}

{#if pill}<i class="bg-action pointer-events-none fixed z-30" style="left: {pill.left}px; top: {pill.top}px; width: {pill.width}px; height: {pill.height}px" {@attach draw} data-testid="landing-dot"></i>{/if}
<div bind:this={page} class="page bg-canvas text-ink relative overflow-x-clip" inert={!!pill} data-testid="landing">
  <main>
    <section class="go" data-testid="landing-hero">
      <div class="pin">
        <header class="absolute inset-x-0 top-[max(20px,env(safe-area-inset-top))] z-10 text-center"><Wordmark class="text-subhead" /></header>

        <div class="words px-5 text-center">
          <h1 class="text-display sm:text-hero max-w-[9em] text-balance">{L.title}</h1>
          <p class="text-subhead text-ink-2 mt-4 font-normal">{L.line}</p>
          <div class="mt-7 flex justify-center gap-2.5">
            <Button variant="primary" size="lg" onclick={start} data-testid="landing-start">{L.start}</Button>
            <Button size="lg" onclick={() => (cards.signin = true)} data-testid="landing-signin">{L.signin}</Button>
          </div>
        </div>

        {@render plates(true)}

        <div class="shot">
          <h2 class="shot-title text-title px-5 text-center">{L.one.title}</h2>
          <div class="frame bg-canvas border-line-strong rounded-xl border">
            <div class="day flex h-full flex-col px-5 pb-4" data-testid="landing-day">
              <div class="grid flex-1 content-center">
                <Meter value={eaten} target={my.target.train} zone={my.zone} label="{num(eaten)} {t.after.ofKcal(num(my.target.train))}">
                  <span class="text-hero num"><Count value={eaten} /></span>
                  <span class="text-callout text-ink-2 num mt-1.5">{t.after.ofKcal(num(my.target.train))}</span>
                  <span class="text-callout num mt-0.5 font-medium {landed ? 'text-done-ink' : ''}">{landed ? t.today.onTrack : `${num(my.target.train - eaten)} ${t.after.left}`}</span>
                </Meter>
              </div>
              <div class="flex h-18 items-center text-left [&>*]:w-full">
                <Row title={L.one.dish} caption="19:10" value={num(my.plate)} unit={t.after.kcal}>{#snippet leading()}<img src={plate} alt="" class="thumb size-13 rounded-full" />{/snippet}</Row>
              </div>
            </div>
          </div>
          <div class="lens" aria-hidden="true">
            <svg class="aim" viewBox="0 0 100 100" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round"><path vector-effect="non-scaling-stroke" d="M1 12V8a7 7 0 0 1 7-7h4M88 1h4a7 7 0 0 1 7 7v4M99 88v4a7 7 0 0 1-7 7h-4M12 99H8a7 7 0 0 1-7-7v-4" /></svg>
            <span class="button border-ink grid size-15 place-items-center rounded-full border-[3px]"><i class="bg-ink size-11.5 rounded-full"></i></span>
          </div>
        </div>

        <div class="plate main" style={rest(MAIN, 0)}><span class="in"><img class="sharp" src={plate} alt={L.plate} width="600" height="600" fetchpriority="high" /><img class="soft" src={plateSoft} alt="" width="160" height="160" /></span></div>
        <div class="flash bg-canvas" aria-hidden="true"></div>
      </div>
      <i class="cue" {@attach passed((v) => (landed = v))}></i>
    </section>

    <section class={SCENE} data-testid="landing-thai">
      <h2 class="up {H2}">{L.thai.title}</h2>
      <div class="grid w-full max-w-90 items-center gap-10 sm:max-w-200 sm:grid-cols-2 sm:gap-16">
        <img src={plate} alt="" class="roll mx-auto aspect-square w-56 rounded-full sm:w-full" loading="lazy" />
        <div class="text-left">
          <p class="text-display num">{num(my.plate)}{@render kcal()}</p>
          <ul class="mt-3">
            {#each my.parts as p (p.key)}
              <li><Row title={L.thai.parts[p.key][0]} value={num(p.kcal)} unit={t.after.kcal}>{#snippet caption()}<Facts facts={[L.thai.parts[p.key][1], `${p.grams} ${t.after.g}`]} />{/snippet}</Row></li>
            {/each}
          </ul>
        </div>
      </div>
    </section>

    <section class={SCENE} data-testid="landing-move">
      <h2 class="up {H2}">{L.move.title}</h2>
      <div class="up w-full max-w-90" {@attach passed((v) => { if (v) day = 'train'; })}>
        <p class="text-hero num" aria-live="polite"><Count value={my.target[day]} />{@render kcal()}</p>
        <p class="text-callout text-ink-2 num mt-1.5 mb-8">{day === 'train' ? L.move.adds(num(my.target.session)) : L.move.none}</p>
        <Segmented bind:value={day} label={L.move.label} options={[{ value: 'rest', label: t.today.restDay }, { value: 'train', label: t.today.trainingDay }]} />
      </div>
    </section>

    <section class={SCENE} data-testid="landing-check">
      <h2 class="up {H2}">{L.check.title}</h2>
      <div class="up w-full max-w-100" {@attach passed((v) => (weighed ||= v))}>
        {#if weighed}<TrendChart points={my.points} span={my.points.length - 1} from={L.check.from} to={L.check.to} label={L.check.chart} />{:else}<div class="h-46"></div>{/if}
        <p class="text-callout text-ink-3 num mt-10">{L.check.was(num(my.target.train))}</p>
        <p class="text-hero num mt-1"><Count value={weighed ? my.corrected : my.target.train} />{@render kcal()}</p>
        <p class="text-body text-ink-2 mx-auto mt-4 max-w-[22em] text-balance">{L.check.why(my.lost)}</p>
      </div>
    </section>

    <section class={SCENE} data-testid="landing-table">
      <h2 class="up {H2}">{L.table.title}</h2>
      <div class="table bg-surface-2 relative aspect-square w-full max-w-88 rounded-full sm:max-w-md">
        {#each SEATS as src, i (src)}
          <div class="seat" style={seat(i)}>
            <img {src} alt="" class="bg-track size-full rounded-full p-1.5" loading="lazy" />
            <span class="text-caption absolute top-full left-1/2 mt-1 -translate-x-1/2 font-medium">{L.table.names[i]}</span>
          </div>
        {/each}
        <div class="absolute top-1/2 left-1/2 grid -translate-1/2 justify-items-center" {@attach passed((v) => (seated = v))}>
          <span class="bg-done mb-2 size-5 rounded-full transition-[scale] duration-[var(--d-pop)] ease-[var(--spring-pop)] {seated ? '' : 'scale-0'}"></span>
          <p class="text-subhead">{L.table.full}</p>
        </div>
      </div>
    </section>

    <section class={SCENE} data-testid="landing-plans">
      <h2 class="up {H2}">{L.plans.title(num(FREE_AI_PER_DAY))}</h2>
      <dl class="up w-full max-w-160 text-left">
        {#each [[L.plans.free, L.plans.freeLine, L.plans.price('0'), ''], [L.plans.pro, L.plans.proLine(num(TRIAL_DAYS)), L.plans.price(num(PRICES.month)), L.plans.month]] as [name, line, price, per] (name)}
          <div class="border-line flex items-start justify-between gap-6 border-t py-6">
            <div><dt class="text-heading">{name}</dt><dd class="text-body text-ink-2 mt-1 max-w-[24em]">{line}</dd></div>
            <dd class="flex-none text-right"><span class="text-heading num">{price}</span>{#if per}<span class="text-callout text-ink-2">{' '}{per}</span><span class="text-callout text-ink-2 num block">{L.plans.year(num(PRICES.year))}</span>{/if}</dd>
          </div>
        {/each}
      </dl>
    </section>

    <section class={SCENE} data-testid="landing-sources">
      <h2 class="up {H2}">{L.sources.title}</h2>
      <dl class="up text-callout w-full max-w-160">
        {#each CITED as [what, who] (what)}<div class="border-line flex justify-between gap-6 border-t py-4"><dt class="text-left font-medium">{what}</dt><dd class="text-ink-2 num text-right">{who}</dd></div>{/each}
      </dl>
    </section>

    <section class="end relative h-svh" data-testid="landing-end">
      <div class="words px-5 text-center">
        <h2 class="text-display sm:text-hero max-w-[9em] text-balance">{L.end}</h2>
        <Button variant="primary" size="lg" class="mt-7" onclick={start} data-testid="landing-start-end">{L.start}</Button>
        <p class="text-callout text-ink-2 mt-3">{L.noAccount}</p>
      </div>
      {@render plates()}
      <div class="plate main" style={rest(MAIN, 0)}><img src={plate} alt="" width="600" height="600" loading="lazy" /></div>
    </section>
  </main>

  <footer class="text-callout text-ink-2 relative flex flex-col items-center gap-3 px-5 pt-10 pb-[max(2rem,env(safe-area-inset-bottom))] text-center" data-testid="landing-footer">
    <Wordmark class="text-ink text-subhead" />
    <p>{t.screening.disclaimer}</p>
    <nav class="flex" aria-label={t.app.name}>
      {#each [[t.settings.privacy, '/privacy.html'], [t.settings.terms, '/terms.html']] as [label, href] (href)}<a class="inline-flex min-h-11 items-center px-3 underline-offset-4 hover:underline" {href} target="_blank" rel="noopener">{label}</a>{/each}
    </nav>
  </footer>

  <div class="stay hush"><EdgeBlur edge="bottom" /></div>
  <div class="stay" data-testid="landing-float"><Button variant="primary" onclick={start}>{L.start}</Button></div>
</div>

<style>
  /* ----- at rest: the whole page without any motion ----- */
  .page { --fw: min(340px, 100vw - 40px); --fh: min(470px, 100svh - 200px); --pn: 284; --down: 34px; }
  @media (max-height: 600px), (max-width: 340px) { .page { --pn: 214; } }
  .pin { position: relative; }
  .words { min-height: 100svh; display: flex; flex-direction: column; align-items: center; justify-content: center; position: relative; z-index: 1; }

  .plate, .shot, .flash { pointer-events: none; }           /* they pass over Start and Sign in */
  .plate { --tx: var(--x); --ty: var(--y); --d: var(--s); position: absolute; left: 50%; top: 50svh; width: var(--d); aspect-ratio: 1; margin: calc(var(--d) / -2) 0 0 calc(var(--d) / -2); translate: var(--tx) var(--ty); rotate: var(--r); }
  .plate img { width: 100%; height: 100%; border-radius: 50%; }
  .in { position: absolute; inset: 0; }
  .plate .soft { display: none; position: absolute; inset: -10%; width: 120%; height: 120%; max-width: none; border-radius: 0; }
  @media (max-height: 600px) { .plate { --d: calc(var(--s) * 0.84); } }
  @media (min-width: 768px) { .plate { --tx: var(--X); --ty: var(--Y); --d: var(--S); } }

  .shot { display: grid; justify-items: center; gap: 24px; padding-top: 30svh; }
  .frame { width: var(--fw); height: var(--fh); }
  .lens, .flash, .stay { display: none; }
  .cue { position: absolute; bottom: calc(var(--fh) / 2); height: 1px; width: 1px; }
  .go { position: relative; }

  .seat { position: absolute; width: 27%; aspect-ratio: 1; margin: calc(-13.5% - 10px) 0 0 -13.5%; left: calc(50% + var(--cx) * 33%); top: calc(50% + var(--cy) * 33%); }
  .end { margin-bottom: 26svh; }

  /* ----- a visit begins: the plates glide in, once ----- */
  @media (prefers-reduced-motion: no-preference) {
    .go .in { animation: glide 1.3s var(--ease-out) backwards; animation-delay: calc(var(--i) * 60ms); }
    @keyframes glide { from { opacity: 0; translate: calc(var(--tx) * 0.5) calc(var(--ty) * 0.5); rotate: 50deg; scale: 0.7; } }
  }

  /* ----- the scroll moves it, where the browser can do that without a script ----- */
  @supports (animation-timeline: view()) {
    @media (prefers-reduced-motion: no-preference) {
      .page { timeline-scope: --go, --end; }

      /* 1. the plates, then the photo, then the number: one screen held still while 2.3 more go by */
      .go { height: 330svh; view-timeline: --go; }
      .shot-title, .frame, .lens { opacity: 0; }               /* until the timeline runs: WebKit starts it at the first scroll */
      .pin { position: sticky; top: 0; height: 100svh; }
      .go .words { position: absolute; inset: 0; }
      .cue { top: 254svh; bottom: auto; }
      .shot { position: absolute; inset: 0; padding: 0; display: block; }
      .shot-title { position: absolute; inset-inline: 0; bottom: calc(50% + var(--fh) / 2 - var(--down) + 24px); /* one line at every text size, or it meets the mark */ font-size: min(var(--text-title), 8.4vw); white-space: nowrap; }
      .frame, .lens, .flash { position: absolute; left: 50%; top: calc(50% + var(--down)); margin: calc(var(--fh) / -2) 0 0 calc(var(--fw) / -2); width: var(--fw); height: var(--fh); }
      .lens { display: block; }
      .aim { position: absolute; left: 50%; top: calc(50% - 38px); width: calc(var(--pn) * 1px + 26px); aspect-ratio: 1; translate: -50% -50%; overflow: visible; }
      .button { position: absolute; left: 50%; bottom: 18px; margin-left: -30px; }
      .flash { display: block; z-index: 3; border-radius: var(--r-xl); opacity: 0; }
      .go .soft { display: block; opacity: 0; }
      .thumb { opacity: 0; }                                   /* the plate itself lands here */

      /* written out: with no name in it, the build shortens `animation: linear both` to `none`, and the scene forgets its last frame */
      .go .words, .go .plate, .go .plate .sharp, .go .plate .soft, .shot-title, .frame, .day, .lens, .aim, .button i, .flash { animation-timing-function: linear; animation-fill-mode: both; animation-timeline: --go; animation-range: contain 0% contain 100%; }
      /* out of reach once out of sight; apart from the fade, which then stays off the main thread */
      @keyframes hidden { from, to { visibility: hidden; } }
      .go .words { animation-name: leave, hidden; animation-range: contain 0% contain 100%, contain 16% exit 100%; animation-fill-mode: both, forwards; }
      @keyframes leave { 16%, 100% { opacity: 0; translate: 0 -48px; } }

      .go .plate { animation-name: gather; }
      @keyframes gather {
        0% { animation-timing-function: ease-in-out; }
        18% { translate: calc(var(--tx) * 1.3) calc(var(--ty) * 1.22); rotate: calc(var(--r) + 36deg); animation-timing-function: ease-in-out; }
        42% { translate: calc(var(--tx) * 0.36) calc(var(--ty) * 0.42); rotate: calc(var(--r) * -1); scale: 0.82; opacity: 1; animation-timing-function: ease-in; }
        51% { translate: 0 0; rotate: 0deg; scale: 0.4; opacity: 1; }
        52%, 100% { translate: 0 0; rotate: 0deg; scale: 0.4; opacity: 0; }
      }
      .main { --d: calc(var(--pn) * 1px) !important; --k: 0.68; z-index: 2; scale: var(--k); }
      @media (min-width: 768px) { .main { --k: 1.24; } }
      .go .main { animation-name: land; }
      @keyframes land {
        0% { animation-timing-function: ease-in-out; }
        10% { translate: var(--tx) calc(var(--ty) * 1.08); rotate: calc(var(--r) - 16deg); scale: var(--k); animation-timing-function: ease-in-out; }
        44% { translate: 0 calc(var(--down) - 38px); rotate: 8deg; scale: 1.08; animation-timing-function: ease-in-out; }
        52%, 64% { translate: 0 calc(var(--down) - 38px); rotate: 0deg; scale: 1; animation-timing-function: ease-in-out; }
        76%, 100% { translate: calc(var(--fw) / -2 + 47px) calc(var(--down) + var(--fh) / 2 - 53px); rotate: 0deg; scale: calc(52 / var(--pn)); }
      }
      /* the camera finds its picture: what is not it goes out of focus on the way in, and it comes into focus as the corners close */
      .go .plate .sharp { animation-name: blurred; }
      .go .plate .soft { animation-name: soft; }
      @keyframes blurred { 0%, 27% { opacity: 1; } 37%, 100% { opacity: 0; } }
      @keyframes soft { 0%, 21% { opacity: 0; } 31%, 100% { opacity: 1; } }
      .go .main .sharp { animation-name: sharpen; }
      .go .main .soft { animation-name: focus; }
      @keyframes sharpen { 0%, 41% { opacity: 1; } 46%, 49% { opacity: 0; } 54%, 100% { opacity: 1; } }
      @keyframes focus { 0%, 37% { opacity: 0; } 42%, 52% { opacity: 1; } 57%, 100% { opacity: 0; } }
      .frame { animation-name: frame; }
      @keyframes frame { 0%, 40% { opacity: 0; scale: 0.9; } 50%, 100% { opacity: 1; scale: 1; } }
      .shot-title { animation-name: title; }
      @keyframes title { 0%, 42% { opacity: 0; translate: 0 24px; } 50%, 100% { opacity: 1; translate: 0 0; } }
      .lens { animation-name: lens; }
      @keyframes lens { 0%, 46% { opacity: 0; } 51%, 63% { opacity: 1; } 66%, 100% { opacity: 0; } }
      .aim { animation-name: aim; }
      @keyframes aim { 0%, 46% { scale: 1.16; } 56%, 100% { scale: 1; } }
      .button i { animation-name: press; }
      @keyframes press { 0%, 57% { scale: 1; } 59.5% { scale: 0.78; } 63%, 100% { scale: 1; } }
      .flash { animation-name: flash; }
      @keyframes flash { 0%, 59.5% { opacity: 0; } 60.5% { opacity: 0.94; } 65%, 100% { opacity: 0; } }
      .day { animation-name: day; }
      @keyframes day { 0%, 65% { opacity: 0; translate: 0 14px; } 74%, 100% { opacity: 1; translate: 0 0; } }

      /* 2. each scene comes up to meet you */
      .up { animation: up linear both; animation-timeline: view(); animation-range: entry 0% cover 32%; }
      @keyframes up { from { opacity: 0; translate: 0 90px; } }
      .roll { animation: roll var(--ease-out) both; animation-timeline: view(); animation-range: entry 0% cover 45%; }
      @keyframes roll { from { translate: -70vw 0; rotate: -230deg; } }
      .table { view-timeline: --table; }
      .seat { animation: sit var(--ease-out) both; animation-timeline: --table; animation-range: entry calc(var(--i) * 9%) entry calc(65% + var(--i) * 9%); }
      @keyframes sit { from { translate: calc(var(--cx) * 60vw) calc(var(--cy) * 40vh); rotate: 90deg; } }

      /* 3. and the plates come back */
      .end { view-timeline: --end; }
      .end .plate { animation: back ease-out both; animation-timeline: --end; animation-range: entry 25% entry 100%; }
      @keyframes back { from { translate: calc(var(--tx) * 1.7) calc(var(--ty) + 50svh); rotate: calc(var(--r) + 90deg); } }

      /* Start stays within reach between the first one and the last */
      .stay { display: block; position: fixed; z-index: 20; left: 50%; bottom: max(20px, env(safe-area-inset-bottom)); margin-left: -38px; animation: stay linear both, go linear forwards, hidden linear backwards, hidden linear forwards; animation-timeline: --go, --end, --go, --end; animation-range: exit 40% exit 70%, entry 20% entry 45%, exit 40% exit 41%, entry 45% entry 100%; }
      .hush { inset-inline: 0; bottom: 0; height: calc(104px + env(safe-area-inset-bottom)); margin: 0; z-index: 19; pointer-events: none; }
      @keyframes stay { from { opacity: 0; translate: 0 24px; } }
      @keyframes go { to { opacity: 0; translate: 0 24px; } }
    }
  }
</style>
