// Gemini's generateContent over REST (ai.google.dev/api/generate-content): one JSON answer from the model, or from the fallback.
import { withFallback } from './call.js';

export type Part = { text: string } | { inlineData: { mimeType: string; data: string } };
export type Ask = { system?: string; parts: Part[]; schema: object; thinking: 'MINIMAL' | 'LOW' | 'MEDIUM'; signal?: AbortSignal };
type Reply = {
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
  usageMetadata?: { promptTokenCount?: number; cachedContentTokenCount?: number; thoughtsTokenCount?: number; candidatesTokenCount?: number };
};

const URL_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

/**
 * The answer's text (undefined when there is none: a blocked prompt, or a reply stopped before any), its token counts,
 * and the model that gave it. Throws `{ status }` on an HTTP failure: 429 spent, 503 busy, 400 or 403 a bad key.
 */
export async function generate(key: string, model: string, fallback: string, ask: Ask) {
  if (!key || !model) throw Object.assign(new Error('Gemini is not configured'), { status: 500 });
  const body = JSON.stringify({
    contents: [{ role: 'user', parts: ask.parts }],
    ...(ask.system ? { systemInstruction: { role: 'user', parts: [{ text: ask.system }] } } : {}),
    generationConfig: { responseMimeType: 'application/json', responseJsonSchema: ask.schema, thinkingConfig: { thinkingLevel: ask.thinking } },
  });
  const call = async (m: string) => {
    const res = await fetch(`${URL_BASE}/${m}:generateContent`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key }, body, signal: ask.signal });
    // the error's body is not kept: it can quote the request
    if (!res.ok) throw Object.assign(new Error(`Gemini answered ${res.status}`), { status: res.status });
    return (await res.json()) as Reply;
  };
  const { res, model: used } = await withFallback(model, fallback, call);
  const texts = (res.candidates?.[0]?.content?.parts ?? []).flatMap((p) => (typeof p.text === 'string' && !p.thought ? [p.text] : []));
  return { text: texts.length ? texts.join('') : undefined, usage: res.usageMetadata, model: used };
}
