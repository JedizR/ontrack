// Requests in and JSON answers out: the error statuses of the AI endpoints, and reading a signed in POST.
import type { AnalyzeError } from '../src/core/analysis.js';

export const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

const STATUS: Record<AnalyzeError, number> = { bad_request: 400, unauthorized: 401, too_large: 413, not_food: 422, daily_limit: 429, busy: 429, provider_error: 502, timeout: 504, pro_only: 402, month_limit: 429 };
export const fail = (error: AnalyzeError, extra: object = {}) => json(STATUS[error], { ok: false, error, ...extra });

/** The caller and the parsed body, or the refusal to send: POST only, a token, at most `max` bytes, the schema. */
export async function readPost<U, T>(request: Request, caller: (r: Request) => Promise<U | null>, max: number, schema: { safeParse(v: unknown): { success: true; data: T } | { success: false } }) {
  if (request.method !== 'POST') return { res: fail('bad_request') };
  const declared = Number(request.headers.get('content-length') ?? 0) > max;
  // together: the token check is a network call and the body is still arriving
  const [user, text] = await Promise.all([caller(request), declared ? '' : request.text()]);
  if (!user) return { res: fail('unauthorized') };
  if (declared || Buffer.byteLength(text) > max) return { res: fail('too_large') };
  let parsed;
  try { parsed = schema.safeParse(JSON.parse(text)); } catch { return { res: fail('bad_request') }; }
  return parsed.success ? { user, body: parsed.data } : { res: fail('bad_request') };
}
