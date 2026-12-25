# Ontrack: architecture

A calorie and training tracker for the phone browser. Local first: the phone holds the data, the server holds a copy.

Related: [OPERATIONS.md](OPERATIONS.md), [FOOD-AI.md](FOOD-AI.md), [SCIENCE.md](SCIENCE.md).

## What runs where

| Where | What | Code |
| --- | --- | --- |
| Phone browser | Svelte 5 single page app, IndexedDB, service worker | [`src/`](../src) |
| Vercel (`sin1`) | Static files and five functions | [`api/`](../api), [`server/`](../server) |
| Supabase | Sign in (Google, emailed code), Postgres, photo storage | [`supabase/`](../supabase) |
| Gemini | Reads photos, labels, text and voice; writes coach words | called from `server/` only |
| Outside | Open Food Facts (barcodes, from the browser), Stripe (from the server) | [`off.ts`](../src/core/tables/off.ts), [`stripe.ts`](../server/stripe.ts) |

| Function | Does |
| --- | --- |
| `POST /api/analyze` | Photo, label, text or voice. See [FOOD-AI.md](FOOD-AI.md) |
| `POST /api/coach` | Short coaching text and program changes. The model names numbers as `{{slot}}`; the app fills them |
| `POST /api/billing` | Plan status, Stripe Checkout, confirm, cancel, resume |
| `DELETE /api/account` | Deletes shared rows, photos, records, then the user |
| `GET /api/cron/keepalive` | Daily query so the free Supabase project is not paused. Needs `CRON_SECRET` |

Each file in `api/` is a few lines around a handler in `server/handlers/` that takes a `Request` and returns a `Response`. Every function but the cron verifies the caller's Supabase token first.

## Layers

| Layer | Holds | May import |
| --- | --- | --- |
| [`src/words`](../src/words) | Every UI string, one file a feature | nothing |
| [`src/core`](../src/core) | Pure logic: engine, food and exercise tables, record schemas | words |
| [`src/data`](../src/data) | Store, sync, actions, prefs, backend | core, words |
| [`src/ui`](../src/ui) | Shared parts, tokens, motion | core, data, words |
| [`src/features/<area>`](../src/features) | Screens and cards | core, data, ui, words |

The one rule: imports point down this table only (aliases `$core`, `$data`, `$ui`, `$words`, `$features`). [`invariants.test.ts`](../tests/unit/invariants.test.ts) enforces it.

`server/` and `api/` share `src/core`. Nothing in `src/` imports them, so secrets cannot reach the browser.

## One meal, from shutter to synced record

1. The dock's plus sets `cards.add`. [`Camera.svelte`](../src/features/log/Camera.svelte) opens with a live lens. A barcode in view opens the product card instead.
2. The shutter takes a frame (or a photo is picked). `take()` makes an id, calls `reads.photo()`, and flies the picture to its row on Today. Nobody waits.
3. [`reads.svelte.ts`](../src/data/reads.svelte.ts) makes a 1024 px JPEG and a 640 px thumbnail ([`photo.ts`](../src/data/photo.ts)). It keeps both on the phone (`db.keep`), so a closed tab or lost network costs nothing.
4. `analyzeMeal()` in [`actions.ts`](../src/data/actions.ts) posts to `/api/analyze` with the session token.
5. The reply becomes meal items. The user's own numbers for a food win. An item with hidden oil adds 1 tsp of vegetable oil.
6. `logReviewed()` stores the thumbnail, then `saveMeal()` validates with zod and calls `db.put()`. The row keeps the same id, so it turns into the meal in place.
7. [`store.svelte.ts`](../src/data/store.svelte.ts) stamps `updatedAt`, writes memory, adds the key to the outbox and writes IndexedDB.
8. [`sync.svelte.ts`](../src/data/sync.svelte.ts) pushes 1.5 s later, then uploads the thumbnail.

A failed read stays on the row with its reason and a retry. An offline one retries when the network returns. A plate still waiting when the app closed is read on the next start (`reads.resume`).

Only actions write user records. The sync engine merges and acknowledges through the store's own methods. Components never touch the backend or IndexedDB.

## Data model

Everything a user owns is a record `{ collection, id, updatedAt, deleted?, data }`. Schemas are in [`records.ts`](../src/core/records.ts).

| Collection | Key (`id`) | Holds |
| --- | --- | --- |
| `profile` | `profile` | Sex, birth year, height, movement level, experience, units, calorie mode, check-in day, screening |
| `plan` | uuid | Goal, pace, baseline, exercise kcal per weekday, delta, protein, fat, `effectiveFrom`. Never edited into a new plan: the newest on or before a date applies |
| `weight` | `weight:<date>` | One weigh-in, kg |
| `meal` | uuid | Date, time, title, method, up to 30 items, thumbnail flag, the model's reply, map position. A repeat names the meal whose photo it shows (`pic`); `part` is how much of it was eaten, `mark` the drawing picked for it |
| `saved` | uuid | A meal to log again, with its use count |
| `program` | `program` | The training week, up to 28 sessions |
| `slog` | `slog:<date>:<session key>` | Done or skipped, sets lifted, or an extra activity for that day |
| `checkin` | `checkin:<date>` | Weekly stats, proposal, decision, new plan id |
| `day` | `day:<date>` | "Finish day" |
| `food` | food table id, or `name:<name>` | The user's corrected values per 100 g |
| `supplement` | uuid | A tub's label, last scoops and mix |
| `product` | barcode | A packaged food per 100 g or ml |
| `social` | `social` | Handle, name, photo, whether friends see the program |

An id is 1 to 80 characters. A record's data is at most 32 KB. Weekdays are 0 (Monday) to 6 (Sunday). Stored units are kg, cm and kcal.

Totals, targets, trends and status are never stored. They are computed in `src/core`.

### On the device

One IndexedDB per user, `ontrack-<userId>`:

| Key | Holds |
| --- | --- |
| `r:<collection>:<id>` | A record |
| `outbox` | Keys not yet accepted by the server |
| `meta` | `schemaVersion`, pull cursor, `lastSyncAt` |
| `blob:<mealId>`, `blobq`, `dropq` | Thumbnails, uploads waiting, deletes waiting |
| `keep:<id>` | A plate still being read. Never synced |

Schema changes are numbered in [`migrations.ts`](../src/data/migrations.ts). Adding a collection needs one that resets the cursor to the epoch, because an older app moves its cursor past records it does not know.

Settings that are not records live in `localStorage` ([`prefs.svelte.ts`](../src/data/prefs.svelte.ts)) and never sync. Two pictures live there too, and signing out removes both: Today as it was left, which the next start paints first (`ot-snap`), and the camera's last view, tiny and out of focus, which its next opening starts from (`ot-glimpse`), both in [`snap.ts`](../src/ui/snap.ts).

## Sync protocol

[`sync-conformance.test.ts`](../tests/unit/sync-conformance.test.ts) holds every backend to these rules.

1. **Push** up to 100 outbox records. Drop a key only if it was not edited while in flight. A refused batch is resent one by one; a refused record leaves the outbox and is logged.
2. **Server merge.** A write wins only if `updated_at` is newer. Each accepted write gets a new `server_ts`.
3. **Pull** rows with `server_ts` after the cursor minus 30 seconds, 500 a page.
4. **Device merge.** Take a pulled record if there is no local copy, it is newer, or it is equal and not in the outbox.
5. **Order** is push, then pull.
6. **When:** 1.5 s after a change, at start, on return to the app or the network, every 5 minutes while visible. Failures back off from 2 s to 5 minutes.
7. **Auth failure** stops sync and keeps the data. The app asks the user to sign in.
8. **Deletes** are tombstones. A dropped thumbnail waits 5 minutes (past the last Undo of a long run) before it leaves storage.
9. **Sign out** pushes first, warns if it cannot, then deletes the local database.

`updatedAt` always moves forward, past every stamp the store holds, even if the clock steps back.

## Database

Migrations are in [`supabase/migrations/`](../supabase/migrations). Every table has row level security.

| Table | Holds | Who can do what |
| --- | --- | --- |
| `records` | All user records, key `(user_id, collection, id)` | Owner selects, inserts, updates. No client delete. A trigger refuses stale writes |
| `ai_usage`, `ai_advice` | AI calls per day; free advice per month | Server only |
| `profiles` | Published from `social` | Any signed in user reads |
| `shared_programs`, `shared_meals` | Published from `program` and meals with `share` | Owner and accepted friends read |
| `friendships` | Requester, addressee, status | Both people read and delete; requester inserts; addressee accepts |
| `barcodes` | Products added from labels, shared by all | Signed in users read and insert. Nobody updates or deletes |

Clients never write the published tables. A trigger on `records` (`private.publish`) does, so sharing works offline and takes effect on sync. "Friend" is decided by `private.sees(owner)`.

The private bucket `meal-photos` uses one folder per user. Others can read an object only if a `shared_meals` row they may see, or a profile, names it. Map positions are rounded to about 100 m on the phone and again in the database.

## Local days

A day is the device's calendar date as `YYYY-MM-DD`, captured when the record is written. Never derive it from a UTC timestamp. Date maths lives in [`dates.ts`](../src/core/dates.ts). The one exception is the server's AI quota, counted by UTC day so a phone cannot choose it.

A day ends at midnight, or at 2, 3 or 4 when Settings says so (`dayEnds`, kept on the phone). Only `dates.ts` knows: `today()` and `localDayOf()` still answer the day before at 01:30, and `clock()` says 25:30, so the evening goes on. What was written keeps its day.

## The calorie engine

[`src/core/engine`](../src/core/engine) is pure and imports nothing outside itself. Constants and their sources are in `constants.ts`; the rules are in [SCIENCE.md](SCIENCE.md). The AI never sets a target.

| Caller | Uses |
| --- | --- |
| Onboarding ([`draft.ts`](../src/core/draft.ts)) | `plan()` for each pace offered |
| Settings edits ([`replan.ts`](../src/core/replan.ts)) | `plan()` or `planFromBaseline()`, effective tomorrow |
| Program change (`changeProgram`) | `eeeByWeekday()` and `planFromBaseline()`, effective today |
| Check-in ([`progress.ts`](../src/core/progress.ts)) | `checkin()`, then a new plan if accepted |
| A day on screen ([`day.ts`](../src/core/day.ts)) | `dayView()`: target, band, macros, status |

A plan freezes its numbers and records `ENGINE_VERSION`, so past days keep their targets.

## What makes it fast

- **Local first.** Screens read memory. Writes land locally first.
- **One request to open the store.** `getAll` over the record keys, not one read each.
- **A counter per collection.** Records are plain objects, not deep reactive proxies. A screen watches one number per collection, and `live()` caches its list. Records are replaced, never changed in place.
- **Lazy parts.** [`App.svelte`](../src/App.svelte) ships the shell and Today. `PARTS` loads the rest on first need, and the common ones 700 ms after start. A visited tab stays mounted.
- **Snapshot start.** [`snap.ts`](../src/ui/snap.ts) saves Today's HTML when the app is hidden. `index.html` paints it before any script, for the same day and build only. A tap on it is replayed once live.
- **Service worker.** The app is precached and works offline. The map chunk is left out; the barcode reader's WebAssembly is cached on first use. See [`vite.config.ts`](../vite.config.ts).
- **Budget.** `pnpm bundle` caps initial JavaScript at 130 KB gzipped and scans the build for secrets.

## How a card opens

1. A screen sets a field in [`cards.svelte.ts`](../src/ui/cards.svelte.ts), for example `cards.meal = id`.
2. `App.svelte` sees it and loads that part.
3. The card renders [`Floating.svelte`](../src/ui/Floating.svelte) with `bind:open`. It moves itself into `#float`, joins the stack in [`stage.svelte.ts`](../src/ui/stage.svelte.ts), and grows out of the last tap.
4. While any card is open the page behind steps back and is inert. The top card takes Escape and Android's back. Dragging down closes it.

`full` fills the screen (camera, profile). There is no URL router.

## Tests

| Kind | Command | Covers |
| --- | --- | --- |
| Types | `pnpm check` | Strict TypeScript and Svelte |
| Unit | `pnpm test` | Engine against SCIENCE.md vectors, actions, store, server handlers, resolvers, contrast and code rules |
| Sync conformance | `pnpm test` (mock), `pnpm test:live` (Supabase) | The rules above, and who can see what |
| End to end | `pnpm test:e2e` | Flows on an iPhone viewport with the mock backend; also the camera, every screen at the edges (`layout`), and the production build (`pwa`) |
| Offline | Playwright project `offline` | A production build in airplane mode, and updates |
| Production | `pnpm smoke:prod` | The deployed site. See [OPERATIONS.md](OPERATIONS.md) |

`VITE_BACKEND=mock` swaps in an in-memory backend ([`dev/mock-backend.ts`](../dev/mock-backend.ts)) that runs the real server handlers.

## Decisions that shape the rest

| Decision | Instead of |
| --- | --- |
| Web app, not native | Swift, React Native |
| Plain Vite SPA | SvelteKit, Next: nothing to render on a server |
| One generic `records` table | A table per entity |
| Last write wins per record | CRDTs: one person's log has no collaboration |
| Food and exercise tables ship in the app | A nutrition API |
| Only a thumbnail of a photo is kept | Storing originals |

Accepted limits: two offline edits to one record keep only one; a device with a wrong clock can win a merge; all records load into memory.
