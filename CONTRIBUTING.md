# Contributing

## The loop

1. Branch from `main`: `feat-<slug>` or `fix-<slug>`.
2. `pnpm dev`, change one thing, look at it with `pnpm look <name>`.
3. `pnpm verify` before the pull request. Conventional commit messages (`feat:`, `fix:`, `docs:`).
4. A pull request gets a preview. Merging to `main` is a release, and only the owner decides it ([docs/OPERATIONS.md](docs/OPERATIONS.md)).

## Where a change goes

| You want to | Go to |
| --- | --- |
| Change what a screen shows | `src/features/<area>` |
| Change a word | `src/words/<area>.ts` |
| Change a colour, size, radius or duration | `src/ui/tokens.css` |
| Store something new | a collection in `src/core/records.ts`, a function in `src/data/actions.ts`, a migration step in `src/data/migrations.ts` if old records must change |
| Add a number from science | `src/core/engine/constants.ts` with its source, and a row in `docs/SOURCES.md` |
| Add a food | `data/food-list.csv`, then `pnpm foods:build` |
| Call the server | a handler in `server/handlers`, a one line file in `api/`, and the shape in `src/core` so both sides share it |

## Patterns

- **A feature is a folder.** Its screens, its cards and nothing else. Two features never import each other's insides; what they share moves down to `ui`, `data` or `core`.
- **A card is a component that watches one field.** Add the field to `src/ui/cards.svelte.ts`, mount the card once in its feature's entry, and any screen opens it with `cards.meal = id`.
- **Reads are derived, writes are actions.** `const meals = $derived(db.live('meal'))`. Never change a record in place: actions `put` a new one.
- **Everything that deletes returns its own undo**, and the caller shows it with `undoToast`.
- **Pure logic is a function in `core` with a unit test.** Components hold layout and nothing you would want to test alone.
- **Every state is drawn**: empty, loading, error, offline, and very long words.
- **Small beats clever.** Use the platform first, then what is here, then nothing new. A dependency needs a reason in the pull request.

## Rules a test enforces

`tests/unit/invariants.test.ts`: layers point one way, no server code in the app, no raw colours or pixel font sizes, no gradients, only classes the design has, no emoji, no dashes or exclamation marks in words, no science number outside the engine. `contrast.test.ts`: every colour pair can be read. `motion.test.ts`: a file that animates something has a scene that proves it.

## Tests

| Kind | Covers | Run |
| --- | --- | --- |
| Unit (`tests/unit`) | the engine against published vectors, sync, actions, the server's handlers, the rules above | `pnpm test [file]`, about 2 seconds |
| End to end (`tests/e2e`) | the journeys people take, in WebKit at iPhone size | `pnpm test:e2e [file]` |
| Motion (`tests/motion`) | every animation, frame by frame, on a production build | `pnpm test:motion`, `pnpm film <scene>` to see one |
| Looks (`tests/looks`) | nothing: they show you a screen | `pnpm look <name> [bars\|se\|tall] [dark]` |

Test a journey once, end to end. Test a rule once, in a unit. Do not test the same thing twice.
