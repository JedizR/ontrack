# Ontrack

The quietest calorie tracker. Local first Svelte 5 app on Vite for the phone browser (Safari on iPhone first), the same app as an iPhone app through Capacitor, Supabase for sign in and sync, Vercel for hosting and a few server functions. The owner's product, live at https://ontrack-black.vercel.app and used every day.

Start with `docs/STATE.md` (where things stand) and `docs/DIRECTIONS.md` (what the owner wants). `CONTRIBUTING.md` says where a change goes and which patterns to follow; `docs/DESIGN.md` is the law for anything on screen.

## Commands

| Command | Does |
| --- | --- |
| `pnpm dev` | The app on :5173 with the mock back end |
| `pnpm dev:live` | The same against real Supabase and the real AI |
| `pnpm look <name> [bars\|se\|tall\|wide] [dark] [camera\|scan]` | `tests/looks/<name>.ts` tiled into `screenshots/look-*.png` |
| `pnpm check`, `pnpm test [file]`, `pnpm test:e2e [file]` | Types, unit tests, end to end tests |
| `pnpm verify` | check, test, build, bundle budget, smoke tests. Before calling anything done |
| `pnpm test:motion`, `pnpm film <scene>` | Every animation proved on a production build; one of them as a strip of frames |
| `pnpm smoke:prod` | Production after a deploy |
| `pnpm ios:build`, `pnpm ios:open` | The iPhone app |
| `pnpm foods:build`, `pnpm icons` | The food table, the icons |

Node 22 (`nvm use`), pnpm through corepack, every dependency pinned to an exact version.

## Rules that are easy to break

- **Layers point one way:** `words`, `core`, `data`, `ui`, `features`. `src/core` is pure and shared with `server/`, which imports it by relative path with `.js`.
- **Numbers come from one place.** Every scientific constant is in `src/core/engine/constants.ts` with its source. The AI names foods and estimates grams; it never sets a target, and nutrition comes from the food table whenever it has the food.
- **One way to change data.** Screens call `src/data/actions.ts`. Never change a record in place.
- **Secrets live only in `server/` and `api/`.** Anything `VITE_` is public.
- **Days are local**: a `YYYY-MM-DD` string captured when written, never derived from a UTC timestamp.
- **Users' data survives.** Database changes are additive; stored records are migrated, never dropped.
- **White page, ink words, green only for done, violet only for calories over.** No gradient, no box in a box, no bottom sheet, one main action a screen. Tokens only.
- **Words live in `src/words`.** Sentence case, no dashes, middle dots, exclamation marks or emoji. No guilt, streaks, false urgency or shaming, ever.
- **iPhone:** inputs at 16 px or larger, safe areas, never `maximum-scale`. Check at 390 by 664 and 375 by 548.

## Traps

- The owner's `pnpm dev --host` on :5173 serves this checkout to their phone. Never `pkill vite`; use another port and kill it by PID.
- Vercel previews sit behind Vercel Authentication: use `vercel curl`, or `VERCEL_AUTOMATION_BYPASS_SECRET` for Playwright.
- An animation that moves in dev can stand still in the build, or jump: `docs/DESIGN.md`, Motion, has the traps. A new one needs a scene in `tests/motion/scenes.ts`.
- Headless WebKit has no camera: `pnpm look <name> camera` uses Chromium's.
- Two `vitest` runs at the same moment can trip over the shared cache: run one, or pass both files to it.

## Working here

- Work locally with the owner watching. Merge and deploy only when they say so.
- What the next session needs goes in `docs/STATE.md`, a standing wish of the owner in `docs/DIRECTIONS.md`, a decision and its reason in `docs/DECISIONS.md`.
- When compacting, keep the current step, files changed, failing checks, and anything the owner said.
