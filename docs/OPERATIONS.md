# Ontrack: operations

Running, releasing and fixing. Design is in [ARCHITECTURE.md](ARCHITECTURE.md). Variables and accounts are listed by name only. Never paste a secret into a file or a chat, and never read a `.env*` file.

## Run locally

Node 22 (`nvm use`), pnpm through corepack, `pnpm install --frozen-lockfile`.

| Command | Does |
| --- | --- |
| `pnpm dev` | Port 5173, mock backend and mock AI. No accounts needed. Sign in with any email, code `123456` |
| `pnpm dev:live` | Real Supabase and Gemini. Needs `supabase login`, the linked project and the Gemini key file |
| `pnpm verify` | check, unit tests, build, bundle report, `@smoke` end to end tests |
| `pnpm test:e2e` | All Playwright projects. Own server on 5199 (`E2E_PORT`) |

## Environments

| Environment | Backend | Notes |
| --- | --- | --- |
| Local and CI | Mock, or live with `dev:live` | |
| Preview | The production Supabase project | Behind Vercel Authentication: use `vercel curl`, or `VERCEL_AUTOMATION_BYPASS_SECRET` |
| Production | https://ontrack-black.vercel.app | A merge to `main` deploys it |

Preview and production share one database. A preview can change real data.

## Release

1. Branch from an up to date `main` (`feat-<name>`, `fix-<name>`).
2. Bump `version` in [`package.json`](../package.json). Update [STATE.md](STATE.md).
3. Run `pnpm verify`, then `pnpm test:e2e` on its own, then `pnpm test:motion` (every animation, on a production build). CI does not run the last one: its machines draw in software and drop the frames being judged.
4. Commit, push, `gh pr create`. Add the `full-ci` label for changes to stored data, sync, sign in, server code or row level security.
5. Check the preview.
6. When CI is green and the owner says deploy: `gh pr merge --squash`, `git switch main && git pull`, `git tag vX.Y.Z && git push origin vX.Y.Z`.
7. Wait until the new production row in `vercel ls ontrack` is Ready.
8. `pnpm smoke:prod`. After a sync or policy change, also `pnpm test:live`.
9. Check that CI on `main` is green.

CI ([`ci.yml`](../.github/workflows/ci.yml), in Playwright's own image: raise its version with the package's): the quick job runs on pull requests and pushes to `main`. The full job (all Playwright projects in three shards, plus the offline pass) runs on a `v1` or later tag, the `full-ci` label or a manual run. Changes only to docs or Markdown skip CI, except `docs/SOURCES.md`.

## Roll back

| What broke | Do |
| --- | --- |
| The app or a function | `vercel rollback` (or promote an older deployment in the dashboard), then `git revert` the merge through a pull request so `main` matches |
| A migration | There are no down migrations. Write a new migration that undoes it |
| An environment variable | Set the old value, then redeploy |

Installed phones pick up a rollback like any update. Before rolling back across a stored data change, check that the older app can read the newer records.

## Supabase migration

1. Add `supabase/migrations/NNNN_name.sql`. Keep it additive: the live app must still work between the push and the deploy.
2. New collection: widen the `records_collection_check` constraint, add the schema in `records.ts`, and add a device migration in `src/data/migrations.ts`.
3. `supabase migration list` shows what is applied. `supabase db push` applies the rest.
4. Run the security advisors. No table may be exposed without a policy.
5. `pnpm test:live`.

Auth settings (site URL, redirect list, code template) are in [`supabase/config.toml`](../supabase/config.toml). Google sign in and SMTP are set in the Supabase dashboard only, so a config push leaves them alone.

## Environment variables

Server and browser values are set in Vercel (`vercel env ls`). Anything starting `VITE_` is public.

| Name | Purpose | Default |
| --- | --- | --- |
| `VITE_BACKEND` | `mock` or `supabase` | |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | Browser client | |
| `VITE_SUPPORT_EMAIL` | Report a problem address | |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | Server client | |
| `VISION_PROVIDER` | `mock` or `gemini`, for vision and coach | gemini |
| `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_FALLBACK_MODEL` | Model access | set by `live-env.sh` locally |
| `GEMINI_THINKING` | `minimal`, `low`, `medium` | minimal |
| `AI_DAILY_USER_LIMIT` | Pro fair use per day | 100 |
| `AI_DAILY_FREE_LIMIT` | Free plan AI logs per day | 5 |
| `AI_FREE_ADVICE_PER_MONTH` | Free plan advice answers per month | 10 |
| `AI_DAILY_GLOBAL_CAP` | All users per day | 400 |
| `STRIPE_SECRET_KEY` | Stripe test mode. Unset: Checkout answers unavailable | |
| `CRON_SECRET` | Keep-alive. Unset: the route stays closed | |

Code defaults can be overridden in Vercel, so check there for the live value.

Tests and tools only: `SUPABASE_TEST_EMAIL`, `E2E_BASE_URL`, `E2E_PORT`, `VERCEL_AUTOMATION_BYPASS_SECRET`, `LOOK_PORT`, `NO_HMR`, `NO_GPU` (CI has no graphics chip: the blur and the cross fade of a new look are left out there).

`vercel env add NAME <env> < file` takes the value from stdin. Confirm with `vercel env pull` into a scratch file, never into `.env.local`.

Files outside the repo: `~/.config/ontrack/gemini-api-key` and `~/.config/ontrack/smtp-app-password`.

## Accounts

| Service | Account or project | Notes |
| --- | --- | --- |
| GitHub | `JedizR/ontrack`, private | Free plan: no branch protection |
| Vercel | `jedizrs-projects/ontrack`, Hobby | Hobby forbids commercial use |
| Supabase | `ontrack`, ref `sbexrpzbzkzofnbpaauu`, Singapore, free | 30 code sign ins per 5 minutes per address |
| Google Cloud | OAuth client in `ontrack-514502`, in Testing | Only test users can use Google sign in; email codes work for anyone |
| Email | team.ontrackapp@gmail.com over Gmail SMTP | Sends the sign in codes; support address |
| Gemini | Paid key on the owner's Google Cloud credits | |
| Stripe | Test mode only | |

The owner handles sign ins, keys, spending and deploy approval.

## Backups

Nothing in this repo backs up the database or the photo bucket. What exists:

- Each user's phones hold a copy of their records, and Settings can export them as JSON or CSV (no photos).
- For a manual database dump before a risky migration: `supabase db dump --linked --data-only -f <file outside the repo>`. It contains personal data.

The owner uses the app daily with real data. Every release must keep it intact.

## Traps

- **The owner's dev server.** `pnpm dev --host` on :5173 may be serving their phone from this checkout. Never `pkill vite`. Use another port and kill your own PID. A `git switch` changes what their phone shows.
- **`live-env.sh`** needs a Supabase CLI login. Without the Gemini key file, photos silently go to the mock.
- **`pnpm test:live`** runs must be 5 minutes apart (sign in rate limit).
- **Permissions-Policy** in [`vercel.json`](../vercel.json) must allow camera, microphone and location. Dev and tests never send it, so only production would block a feature.
- **Playwright:** never two runs at once, and do not edit files during a run. A stuck port: `lsof -ti :5199 | xargs kill`. The test date is frozen at 2026-11-11.
- **WebKit headless draws no blur.**
- **Watching a deploy:** match the deployment URL, not the "Production deployments" header line.
