# The app icon, mark and wordmark

- `app-icon.svg` is the only source of the app icon: Ontrack's track in white on ink, its dot in the interface's green. The shape has not changed since 12 November 2026; the colours went from violet to ink with the quiet identity (December 2026). Every other icon file comes from it: `pnpm icons` for the web, the `ios:icon` script for the iPhone app.
- `mark.svg` is the same track and dot in one colour (`currentColor`), for use inside the app.
- `wordmark.svg` spells the name with the mark as its O, as outlines in `currentColor`.

`tests/unit/invariants.test.ts` fails if `public/favicon.svg` stops matching the source.
