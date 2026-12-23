// The coach on Gemini: text in, JSON out, on vision's model ids and fallback; thinking is minimal (gemini-3.8-flash refuses it).
import { generate } from '../gemini.js';
import type { CoachProvider } from './provider.js';
import { ASK_PROMPT, COACH_JSON_SCHEMA, SYSTEM_PROMPT, userText } from './prompt.js';
import { PROGRAM_JSON_SCHEMA, PROGRAM_PROMPT, programText } from './program.js';

export function geminiCoach(apiKey: string, model: string, fallback = ''): CoachProvider {
  const provider: CoachProvider = {
    model,
    async write(i) {
      const [system, text, schema] = i.kind === 'program' ? [PROGRAM_PROMPT, programText(i), PROGRAM_JSON_SCHEMA] : [i.kind === 'ask' ? ASK_PROMPT : SYSTEM_PROMPT, userText(i), COACH_JSON_SCHEMA];
      provider.model = model;
      const res = await generate(apiKey, model, fallback, { system, parts: [{ text }], schema, thinking: 'MINIMAL', signal: i.signal });
      provider.model = res.model;
      // JSON that does not parse is a reply that fails validation, which the handler retries once
      try { return JSON.parse(res.text ?? 'null'); } catch { return null; }
    },
  };
  return provider;
}
