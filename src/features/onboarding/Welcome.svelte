<!-- What the app opens on the first time: three sentences, each moved on by hand (the button, a tap, a swipe), on the page the
     questions are on, with their line and their button. All of it is sharp; what has been read goes out of focus as it leaves,
     and what is new fades in where it stands. The soft plates are pictures of their own, cross faded, so nothing is blurred
     while it moves. Onboarding.svelte keeps the scene, and the finger:
     0 the plates, 1 the ring opens round one, 2 the dot goes round it, 3 its number, 4 a rest day, 5 a training day. -->
<script lang="ts">
  import Count from '$ui/Count.svelte';
  import Wordmark from '$ui/Wordmark.svelte';
  import { dur } from '$ui/haptics';
  import plate from '$ui/shots/plate.webp';
  import plateSoft from '$ui/shots/plate-soft.webp';
  import somTam from '$ui/shots/som-tam.webp';
  import somTamSoft from '$ui/shots/som-tam-soft.webp';
  import curry from '$ui/shots/curry.webp';
  import currySoft from '$ui/shots/curry-soft.webp';
  import toast from '$ui/shots/toast.webp';
  import toastSoft from '$ui/shots/toast-soft.webp';
  import { dayTarget, plan } from '$core/engine';
  import { sessionsFor } from '$core/draft';
  import * as t from '$words';
  import Say from './Say.svelte';

  let { scene, room, onmove, pull }: {
    scene: number;
    /** the room for the line */
    room: (el: HTMLElement) => () => void;
    onmove: (by: 1 | -1) => void;
    /** how far a finger holds the picture from its place, line and all */
    pull: number;
  } = $props();
  const beat = $derived(scene > 3 ? 2 : scene ? 1 : 0);

  /** the plate's own number (the food table's basil pork on rice with an egg, as on the landing page) and two days of the engine's */
  const PLATE = 841, you = { sex: 'male', age: 25, heightCm: 172, weightKg: 68, neat: 'light', sessions: sessionsFor('lifting', 3), goal: 'maintain', ratePctPerWeek: 0, experience: 'beginner' } as const;
  const week = plan(you), [train, rest] = [0, 6].map((weekday) => dayTarget(week, { sex: you.sex, mode: 'matched', weekday }));

  // from the middle of the stage, in shares of its width and height, and how large; what is further off follows the finger less
  const AROUND = [
    { src: somTam, soft: somTamSoft, x: -45, y: -25, size: 60, far: -0.5 },
    { src: toast, soft: toastSoft, x: 42, y: -41, size: 46, far: -0.7 },
    { src: curry, soft: currySoft, x: 46, y: 27, size: 64, far: 0.4 },
  ];
  let here = $state(false);
  // they come once they can be drawn
  const ready = (el: HTMLElement) => { void Promise.allSettled([...el.querySelectorAll('img')].map((i) => i.decode())).then(() => (here = true)); };

  /** a sentence that has been read goes out of focus */
  const soften = (_: Element) => ({ duration: dur('--d-leave'), css: (k: number, u: number) => `opacity: ${k}; filter: blur(${u * 8}px)` });
</script>

<section class="flex flex-1 flex-col pt-6 pb-3 short:pt-3 short:pb-0" aria-label={t.app.name} data-testid="welcome">
  <Wordmark class="text-subhead self-start" />
  <div class="relative z-10 mt-5 grid grid-cols-[100%] *:[grid-area:1/1] short:mt-3">
    {#key beat}
      <div out:soften>
        <Say text={t.welcome.beats[beat][0]} class="text-display short:text-title" />
        <p class="text-subhead text-ink-2 rise mt-3 font-normal text-balance whitespace-pre-line short:mt-2" style="--i: 5">{t.welcome.beats[beat][1]}</p>
      </div>
    {/key}
  </div>

  <!-- a tap anywhere here goes on too -->
  <div class="stage relative -mx-5 min-h-44 flex-1" class:arrived={here} class:held={pull} style:transform="translateX({pull}px)" aria-hidden="true" {@attach ready}>
    {#each AROUND as p, i (p.src)}
      <span class="plate" class:away={beat} style="--x: {p.x}; --y: {p.y}; --size: {p.size}; --i: {i + 1}"><span class="drag" style:transform="translateX({pull * p.far}px)"><img class="soft" class:out={!beat} src={p.soft} alt="" /><img class="sharp" class:out={beat} src={p.src} alt="" /></span></span>
    {/each}
    <span class="plate main" class:read={beat === 1} class:gone={beat === 2} style="--x: 0; --y: 0; --size: 100; --i: 0">
      <img class="soft" class:out={scene < 3} src={plateSoft} alt="" />
      <img class="sharp" class:out={scene > 2} src={plate} alt="" fetchpriority="high" />
      <i class="shade bg-night" class:out={scene !== 3}></i>
    </span>
    {#if beat === 1}
      <span class="round" {@attach room}></span>
      {#if scene === 3}<span class="text-snow absolute inset-0 grid place-content-center justify-items-center"><span class="comes grid justify-items-center"><span class="text-hero num" data-testid="welcome-number"><Count value={PLATE} from={0} /></span><span class="text-callout mt-1">{t.after.kcal}</span></span></span>{/if}
    {:else if beat === 2}
      <span class="comes absolute inset-x-5 top-[12%] grid justify-items-center short:top-[3%]" style="--wait: 240ms"><span class="text-hero num" data-testid="welcome-target"><Count value={scene === 5 ? train : rest} /></span><span class="text-callout text-ink-2 mt-1.5">{scene === 5 ? t.after.kcalTraining : t.after.kcalRest}</span></span>
      <span class="absolute inset-x-5 top-1/2 bottom-3 short:top-[57%] short:bottom-0" {@attach room}><span class="text-caption text-ink-3 rise absolute inset-x-2.5 top-1/2 mt-4 grid grid-cols-7 text-center" style="--i: 6">{#each [6, 0, 1, 2, 3, 4, 5] as w (w)}<span>{t.week.letters[w]}</span>{/each}</span></span>
    {/if}
    <button type="button" class="absolute inset-0" tabindex="-1" onclick={() => onmove(1)} aria-label={t.onboarding.continue}></button>
  </div>
</section>

<style>
  .stage { container-type: size; --d: min(68cqw, 84cqh, 300px); transition: transform var(--d-move) var(--ease-out); will-change: transform; }
  .plate { position: absolute; left: 50%; top: 50%; width: calc(var(--d) * var(--size) / 100); aspect-ratio: 1; margin: calc(var(--d) * var(--size) / -200) 0 0 calc(var(--d) * var(--size) / -200); translate: calc(var(--x) * 1cqw) calc(var(--y) * 1cqh); transition: translate 820ms var(--ease-out), scale 820ms var(--ease-out), rotate 820ms var(--ease-out), opacity 420ms var(--ease-out); }
  .stage:not(.arrived) .plate { scale: 0.7; opacity: 0; translate: calc(var(--x) * 0.4cqw) calc(var(--y) * 0.4cqh + 90px); rotate: 24deg; }
  .arrived .plate { transition-delay: calc(var(--i) * 40ms); }
  /* read: out of focus first, then off the sides */
  .plate.away { translate: calc(var(--x) * 2.4cqw) calc(var(--y) * 1.15cqh); transition: translate 640ms cubic-bezier(0.6, 0, 0.8, 0.5) calc(var(--i) * 30ms); }
  .plate.read { scale: 0.8; }
  /* the plate rolls off along the line, which has become the ground */
  .plate.gone { scale: 0.8; translate: -110cqw 6cqh; rotate: -240deg; transition-delay: 0ms; transition-timing-function: cubic-bezier(0.5, 0, 0.3, 1); }
  .drag { position: absolute; inset: 0; transition: transform var(--d-move) var(--ease-out); will-change: transform; }
  .held, .held .drag { transition: none; }
  img, .shade { position: absolute; transition: opacity 620ms var(--ease-out); }
  .away .soft { transition-duration: 160ms; }
  .away .sharp { transition-duration: 360ms; }
  .soft { inset: -10%; width: 120%; max-width: none; }
  .sharp, .shade { inset: 0; width: 100%; height: 100%; border-radius: 50%; }
  .out { opacity: 0; }
  .shade { opacity: 0.56; }
  .shade.out { opacity: 0; }
  .round { position: absolute; inset: 0; margin: auto; width: var(--d); height: var(--d); }
  .comes { animation: comes 620ms var(--ease-out) backwards; animation-delay: var(--wait, 0ms); }
  @keyframes comes { from { opacity: 0; } }
</style>
