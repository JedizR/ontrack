<!-- Say it instead of typing it: up to 15 seconds, written down in Thai, English or both. A phone that cannot record uses
     the browser's own recognition. What was said lands in the field, to be read before anything is done with it. -->
<script lang="ts">
  import Mic from '@lucide/svelte/icons/mic';
  import Square from '@lucide/svelte/icons/square';
  import { canRecord, record, tooShort, type Recording } from '$data/voice';
  import { transcribe } from '$data/actions';
  import { haptic } from '$ui/haptics';
  import * as t from '$words';

  let { ontext, onnote, start = false, word }: { /** beside the drawing where a @container has the room */ word?: string; ontext: (said: string) => void; /** what is happening, in words; empty when nothing is */ onnote: (line: string) => void; start?: boolean } = $props();

  type Rec = { lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null };
  const w = window as unknown as Record<string, new () => Rec>;
  const Speech = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  let rec: Rec | null = null, clip: Recording | null = null;
  let on = $state(false), busy = $state(false);
  let opening = false, gone = false;

  async function toggle() {
    haptic();
    if (busy || opening) return;
    if (clip) return void finish();
    if (rec) return void rec.stop();
    onnote('');
    if (!canRecord()) return speech();
    opening = true;
    try {
      const c = await record(() => void finish());
      if (gone) return c.cancel(); // closed while the phone asked
      clip = c;
      on = true;
      onnote(t.describe.listening);
    } catch (e) {
      if (!gone) onnote((e as DOMException).name === 'NotAllowedError' ? t.describe.micOff : t.describe.failed);
    } finally { opening = false; }
  }
  async function finish() {
    const c = clip;
    if (!c) return;
    clip = null;
    on = false;
    const audio = c.stop();
    if (tooShort(audio)) return onnote(t.describe.nothing);
    busy = true;
    onnote(t.describe.writing);
    const r = await transcribe(audio);
    if (gone) return;
    busy = false;
    onnote(!r.ok ? (r.error === 'offline' ? t.describe.offline : t.describe.failed) : r.text ? '' : t.describe.nothing);
    if (r.ok && r.text) ontext(r.text);
  }
  function speech() {
    rec = new Speech();
    rec.lang = navigator.language || 'en-US';
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (e) => ontext(Array.from(e.results).map((r) => r[0].transcript).join(''));
    rec.onend = rec.onerror = () => { on = false; rec = null; onnote(''); };
    on = true;
    onnote(t.describe.listening);
    rec.start();
  }
  $effect(() => { if (start) void toggle(); return () => { gone = true; clip?.cancel(); rec?.stop(); }; });
</script>

{#if canRecord() || Speech}
  <button type="button" class="press relative flex h-11 min-w-11 flex-none items-center justify-center gap-1.5 rounded-full {word && !on ? '@[18em]:px-3.5' : ''} {on ? 'bg-ink text-canvas' : 'bg-surface text-ink'}" aria-label={on ? t.describe.stop : t.describe.speak} aria-pressed={on} disabled={busy} onclick={toggle} data-testid="mic">
    {#if on}<span class="bg-ink absolute inset-0 animate-ping rounded-full opacity-25" aria-hidden="true"></span><Square size={16} fill="currentColor" aria-hidden="true" />{:else}<Mic size={20} strokeWidth={2} class={busy ? 'animate-breathe' : ''} aria-hidden="true" />{#if word}<span class="text-callout hidden font-medium @[18em]:inline" aria-hidden="true">{word}</span>{/if}{/if}
  </button>
{/if}
