// Vision on Gemini: photo, label, description or voice in, JSON out; thinking is minimal unless GEMINI_THINKING says low or medium.
import { generate } from '../gemini.js';
import type { VisionProvider } from './provider.js';
import { MODEL_JSON_SCHEMA } from './schema.js';
import { SYSTEM_PROMPT, userText } from './prompt.js';
import { LABEL_JSON_SCHEMA, LABEL_PROMPT, LABEL_TEXT } from './label.js';

// words only, in the script they were said in, so the Describe field shows what the person said
const VOICE_PROMPT = 'Write down exactly what the speaker says about their meal, word for word. Keep each word in the language and script it was spoken in: Thai in Thai script, English in English, both when they mix. Do not translate, explain or add words. If nothing is said, answer with empty text.';
const VOICE_JSON_SCHEMA = { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] };
const media = (mimeType: string, bytes: Uint8Array) => ({ inlineData: { mimeType, data: Buffer.from(bytes).toString('base64') } });

export function geminiProvider(apiKey: string, model: string, fallback = '', thinking = ''): VisionProvider {
  const asked = thinking.trim().toUpperCase();
  const level = asked === 'LOW' || asked === 'MEDIUM' ? asked : 'MINIMAL';
  const provider: VisionProvider = {
    model,
    async analyze(i) {
      const parts = [...(i.image ? [media('image/jpeg', i.image)] : []), { text: i.label ? LABEL_TEXT : userText(i) }];
      provider.model = model;
      const res = await generate(apiKey, model, fallback, { system: i.label ? LABEL_PROMPT : SYSTEM_PROMPT, parts, schema: i.label ? LABEL_JSON_SCHEMA : MODEL_JSON_SCHEMA, thinking: level, signal: i.signal });
      provider.model = res.model;
      // what the call cost, and whether the catalog prefix was cached (the handler's own line has no tokens)
      const u = res.usage;
      if (u) console.info('gemini', { model: res.model, thinking: thinking || 'minimal', prompt: u.promptTokenCount, cached: u.cachedContentTokenCount, thoughts: u.thoughtsTokenCount, out: u.candidatesTokenCount });
      const out = JSON.parse(res.text ?? 'null');
      // the fallback's portions and dishes were never checked (docs/EVAL-NOTES.md): it is never "high"
      if (res.model !== model && Array.isArray(out?.items)) for (const it of out.items) if (it?.confidence === 'high') it.confidence = 'medium';
      return out;
    },
    async transcribe(audio, signal) {
      const res = await generate(apiKey, model, fallback, { parts: [media('audio/wav', audio), { text: VOICE_PROMPT }], schema: VOICE_JSON_SCHEMA, thinking: level, signal });
      provider.model = res.model;
      const out = JSON.parse(res.text ?? 'null') as { text?: unknown } | null;
      return typeof out?.text === 'string' ? out.text : '';
    },
  };
  return provider;
}
