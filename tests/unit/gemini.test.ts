// Gemini over REST with a stubbed fetch: the request's shape, the fallback, thinking, usage and what a failure or a block gives.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { geminiProvider } from '../../server/vision/gemini';

type Body = { contents: unknown[]; systemInstruction?: unknown; generationConfig: { responseMimeType: string; responseJsonSchema: object; thinkingConfig: { thinkingLevel: string } } };
const calls: { model: string; url: string; key: string; signal?: AbortSignal | null; body: Body }[] = [];
// `blip` answers 503 once and then well; `busy` and `spent` never do; `blocked` has no candidates
let blips = 0;
const usage = { promptTokenCount: 7000, cachedContentTokenCount: 6500, thoughtsTokenCount: 0, candidatesTokenCount: 240 };
beforeEach(() => {
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    const model = /models\/(.+):generateContent$/.exec(url)![1];
    calls.push({ model, url, key: (init.headers as Record<string, string>)['x-goog-api-key'], signal: init.signal, body: JSON.parse(init.body as string) });
    const status = { spent: 429, busy: 503, bad: 400 }[model] ?? (model === 'blip' && blips++ === 0 ? 503 : 0);
    if (status) return new Response('{"error":{}}', { status });
    if (model === 'blocked') return Response.json({ promptFeedback: { blockReason: 'SAFETY' } });
    const text = model === 'lite' ? '{"items":[{"confidence":"high"},{"confidence":"low"}]}' : '{"ok":true}';
    return Response.json({ candidates: [{ content: { parts: [{ text: 'weighing it up', thought: true }, { text }] } }], usageMetadata: usage });
  });
});
const models = () => calls.map((c) => c.model);
// the retry waits 700 ms: run it on a fake clock
const answer = async <T>(p: Promise<T>) => { await vi.advanceTimersByTimeAsync(700); return p; };

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); calls.length = 0; blips = 0; });

describe('gemini fallback', () => {
  it('a spent model hands the photo straight to the fallback, which is recorded', async () => {
    const p = geminiProvider('key', 'spent', 'lite');
    expect((await p.analyze({ text: 'rice', locale: 'en' }) as { items: unknown[] }).items).toHaveLength(2);
    expect(models()).toEqual(['spent', 'lite']);
    expect(p.model).toBe('lite');
  });

  it('a busy model is tried once more after 700 ms, then the fallback answers', async () => {
    vi.useFakeTimers();
    const p = geminiProvider('key', 'busy', 'lite');
    const done = p.analyze({ text: 'rice', locale: 'en' });
    await vi.advanceTimersByTimeAsync(699);
    expect(models()).toEqual(['busy']);
    await answer(done);
    expect(models()).toEqual(['busy', 'busy', 'lite']);
    expect(p.model).toBe('lite');
  });

  it('a blip is not a reason for the weaker model: the retry answers and the model stays', async () => {
    vi.useFakeTimers();
    const p = geminiProvider('key', 'blip', 'lite');
    expect(await answer(p.analyze({ text: 'rice', locale: 'en' }))).toEqual({ ok: true });
    expect(models()).toEqual(['blip', 'blip']);
    expect(p.model).toBe('blip');
  });

  it('what the fallback says is never high confidence', async () => {
    const out = await geminiProvider('key', 'spent', 'lite').analyze({ text: 'rice', locale: 'en' }) as { items: { confidence: string }[] };
    expect(out.items.map((i) => i.confidence)).toEqual(['medium', 'low']);
  });

  it('any other failure, or no fallback, is thrown as before (a 503 with no fallback is the handler\'s retry to make)', async () => {
    await expect(geminiProvider('key', 'bad', 'lite').analyze({ text: 'rice', locale: 'en' })).rejects.toMatchObject({ status: 400 });
    await expect(geminiProvider('key', 'busy').analyze({ text: 'rice', locale: 'en' })).rejects.toMatchObject({ status: 503 });
    expect(models()).toEqual(['bad', 'busy']);
  });
});

describe('thinking and usage', () => {
  it.each([['', 'MINIMAL'], ['minimal', 'MINIMAL'], ['low', 'LOW'], [' Medium ', 'MEDIUM'], ['high', 'MINIMAL'], ['nonsense', 'MINIMAL']])('GEMINI_THINKING "%s" asks for %s', async (value, level) => {
    await geminiProvider('key', 'm', '', value).analyze({ text: 'rice', locale: 'en' });
    expect(calls[0].body.generationConfig.thinkingConfig.thinkingLevel).toBe(level);
  });

  it('logs the token counts the provider reports, in its own line', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    await geminiProvider('key', 'm', '', 'low').analyze({ text: 'rice', locale: 'en' });
    expect(info).toHaveBeenCalledWith('gemini', { model: 'm', thinking: 'low', prompt: 7000, cached: 6500, thoughts: 0, out: 240 });
    info.mockRestore();
  });
});

describe('the request and its failures', () => {
  it('posts the photo inline with the prompt, the schema and the key in a header, and can be aborted', async () => {
    const ac = new AbortController();
    await geminiProvider('secret', 'm').analyze({ image: new Uint8Array([0xff, 0xd8]), locale: 'en', signal: ac.signal });
    const [c] = calls;
    expect(c.url).toBe('https://generativelanguage.googleapis.com/v1beta/models/m:generateContent');
    expect([c.key, c.signal]).toEqual(['secret', ac.signal]);
    expect(c.body.contents).toEqual([{ role: 'user', parts: [{ inlineData: { mimeType: 'image/jpeg', data: '/9g=' } }, { text: 'A photo of the meal.' }] }]);
    expect(c.body.systemInstruction).toMatchObject({ parts: [{ text: expect.stringContaining('nutrition log') }] });
    expect(c.body.generationConfig).toMatchObject({ responseMimeType: 'application/json', responseJsonSchema: { type: 'object' } });
    expect(c.body.generationConfig.responseJsonSchema).not.toHaveProperty('$schema');
  });

  it('a blocked prompt is no answer, which the handler reports as a provider error', async () => {
    expect(await geminiProvider('key', 'blocked').analyze({ text: 'rice', locale: 'en' })).toBeNull();
    expect(await geminiProvider('key', 'blocked').transcribe(new Uint8Array(1))).toBe('');
  });

  it('a missing key or model never calls out', async () => {
    await expect(geminiProvider('', 'm').analyze({ text: 'rice', locale: 'en' })).rejects.toMatchObject({ status: 500 });
    await expect(geminiProvider('key', '').transcribe(new Uint8Array(1))).rejects.toMatchObject({ status: 500 });
    expect(calls).toEqual([]);
  });
});
