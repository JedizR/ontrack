# Server

Five Vercel functions. `api/` holds one three-line entry each; the code is in `server/`. A handler takes a web `Request`, returns a JSON `Response`, and takes its dependencies as a second argument (`Deps`), so the mock backend and the unit tests run the same code with fakes. Nothing under `src/` imports `server/`; the server imports the wire types and rules from `src/core`.

| File | What |
| --- | --- |
| `server/handlers/*.ts` | one handler each: analyze, coach, billing, account, keepalive |
| `server/gemini.ts` | the only call to Gemini (REST `generateContent`, plain `fetch`) |
| `server/vision/`, `server/coach/` | prompts, reply schemas, checks; `gemini.ts` and `mock.ts` providers behind `provider.ts` |
| `server/call.ts` | timeout, retry and fallback model |
| `server/auth.ts`, `quota.ts`, `stripe.ts`, `http.ts`, `env.ts` | Supabase, AI counts, Stripe, request and answer helpers, configuration |

## Endpoints

All but the cron take `Authorization: Bearer <Supabase access token>`. Errors are `{ ok: false, error, usage? }`.

| error | status | | error | status |
| --- | --- | --- | --- | --- |
| `bad_request` | 400 | | `daily_limit`, `month_limit`, `busy` | 429 |
| `unauthorized` | 401 | | `provider_error` | 502 |
| `pro_only`, `not_paid` | 402 | | `unavailable` | 503 |
| `too_large` | 413 | | `timeout` | 504 |
| `not_food` | 422 | | | |

### POST /api/analyze
Body at most 900 KB, schema in `src/core/analysis.ts`. `locale` is `'en'`.

| `kind` | fields | answer |
| --- | --- | --- |
| `photo` | `image` (base64 JPEG), `localDate`, `hint?` (the user's correction, 500 characters) | `{ analysis: { title, items, model, raw }, usage }` |
| `text` | `text` (1 to 500 characters), `localDate` | the same |
| `label` | `image`, `localDate` | `{ label, model, usage }` (printed values only) |
| `voice` | `audio` (base64 WAV, at most 15 s) | `{ text, model }`; not counted |

`usage` is `{ usedToday, limit, plan }`. Limits: one count a day (server's UTC date) shared with the coach, `AI_DAILY_FREE_LIMIT` (5) on free, `AI_DAILY_USER_LIMIT` (100) on Pro, then `AI_DAILY_GLOBAL_CAP` (400) across users gives `busy`. The provider has 20 s and one retry on a timeout or 5xx; its own 429 answers `busy`.

### POST /api/coach
Body at most 16 KB, schema in `src/core/coach-api.ts`.

- Text kinds `week`, `checkin`, `session`, `gap`, `ask`: `{ kind, facts, localDate, question?, candidates?, history? }`. Answer `{ kind, text: { headline?, lines }, picks?, model, usage }`.
- `program`: `{ kind, question, program, profile: { goal, experience }, localDate }`. Answer `{ kind, program, summary, model, usage }`.

Pro counts in the daily count above. Free gets `ask` and `program` only (else `pro_only`), `AI_FREE_ADVICE_PER_MONTH` (10) a UTC month, counted only once there is an answer; `usage` is then `{ usedThisMonth, limit }`. A try has 10 s (`program` 25 s). One more try after a timeout, 5xx or a reply that breaks the rules; two calls at most.

### POST /api/billing
`{ action: 'status' | 'cancel' | 'resume' }`, `{ action: 'checkout', interval: 'month' | 'year' }` or `{ action: 'confirm', session }`. Answer `{ ok: true, billing, url? }`. The plan is `app_metadata.billing` on the Supabase user, written only here. `checkout` returns Stripe's page (7 trial days, a 100 percent coupon, back to `/?checkout=...`), or no `url` when already Pro. `confirm` accepts only the caller's own finished session (`not_paid`). No `STRIPE_SECRET_KEY`: `unavailable`, though `status` still answers. Stripe has 15 s a call. No webhook: `status` re-reads an ended period.

### DELETE /api/account
Deletes shared meals, shared programs, the profile, stored photos, records, then the auth user. `{ ok: true }`, or `provider_error` if a step fails (safe to call again). Another method: 405.

### GET /api/cron/keepalive
`Authorization: Bearer <CRON_SECRET>`, constant-time compare, closed when the secret is unset. One query a day (03:17 UTC, `vercel.json`) keeps the free Supabase project awake.

## The AI pipelines

**Vision.** Prompt (`vision/prompt.ts`: rules, Thai dish families, the food catalog) plus the photo or words, answered in a JSON schema (`vision/schema.ts`). The reply is validated, then `vision/resolve.ts` takes nutrition per 100 g from the food table wherever an item matches (`vision/thai.ts`, `docs/AI-THAI.md`), else the model's estimate, clamped and checked against Atwater. At most 12 items. The model names food and estimates grams; it never sets a target.

**Coach.** The model never writes a digit (Ask may, for general facts): a number is `{{id}}` of a fact the app sent, and `coach/validate.ts` refuses anything else and sanitises the words. A program reply is clamped to the exercise library and sane sets, reps and minutes (`coach/program.ts`).

**Model.** `GEMINI_MODEL`, minimal thinking (vision: `GEMINI_THINKING`). On 429 or 503 the call goes to `GEMINI_FALLBACK_MODEL` (a 503 is retried once first); a fallback's vision reply is never "high" confidence. A blocked or empty reply fails the schema and answers `provider_error`. Logs hold kind, model, duration and token counts, never images, audio, text or facts.

## Environment

| Name | For |
| --- | --- |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | token check, counts, billing, deletion |
| `VISION_PROVIDER` | `mock` or `gemini`, for vision and coach |
| `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_FALLBACK_MODEL`, `GEMINI_THINKING` | the model (`minimal`, `low`, `medium`) |
| `AI_DAILY_USER_LIMIT`, `AI_DAILY_FREE_LIMIT`, `AI_DAILY_GLOBAL_CAP`, `AI_FREE_ADVICE_PER_MONTH` | limits |
| `STRIPE_SECRET_KEY` | Stripe, test mode |
| `CRON_SECRET` | keep-alive |

The tables are in `supabase/migrations/` (`ai_usage`, `ai_advice` and their `bump_*` functions are server only).

## Run and test

- `pnpm dev`: mock backend and provider, no keys. `dev/mock-backend.ts` answers `/api/*` through these handlers.
- `pnpm dev:live`: the real handlers on the dev server (`dev/api-middleware.ts`), keys from `scripts/live-env.sh`.
- `pnpm test tests/unit/analyze.test.ts` (also `coach`, `program`, `billing`, `gemini`, `resolve`, `vision-prompt`, `keepalive`).
- `pnpm eval:vision <photos>` runs real photos through the model; `--replay <folder>` re-scores saved replies offline.
- `pnpm smoke:prod` after a deploy checks that the functions refuse strangers.
