---
name: milestone
description: Start, build and finish a round of Ontrack work (the owner's list, or an item under Next in docs/STATE.md). Use when beginning a round, when the owner says continue, or when a round's work looks complete.
---
# A round

**Start.** Read `docs/STATE.md` and `docs/DIRECTIONS.md`, then only the docs the work names. `lsof -iTCP:5173 -sTCP:LISTEN` shows the owner's own server: never kill it. Branch from an up to date `main` (`feat-<slug>`, `fix-<slug>`). If something only the owner can give is needed, ask once, now, in one question.

**Build.** What was asked; anything extra is a suggestion. Commit at each working step. Check your own screens with the `verify-ui` skill, tell the owner what changed, and wait for their look. A decision goes in `docs/DECISIONS.md`, a standing wish in `docs/DIRECTIONS.md`.

**Finish, when the owner says deploy.** Follow "Release" in `docs/OPERATIONS.md`: `pnpm verify`, the full end to end run, a review of the diff in a fresh context, `docs/STATE.md`, version, pull request, CI, merge, tag, `pnpm smoke:prod`. Then tell the owner the version, what shipped, and what to look at on the phone.
