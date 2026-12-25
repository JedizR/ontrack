# State

Where things stand. Read first, update last, one screen. Why things are as they are: [DECISIONS.md](DECISIONS.md). What the app does: [PRODUCT.md](PRODUCT.md).

## Now (25 December 2026)

- **Live:** v3.0.0, "the quietest calorie tracker", at https://ontrack-black.vercel.app, from `main`, and as an app on the owner's iPhone. The owner uses it every day with real data. Every screen, the landing page, the server functions, the folders and the docs were made again; same database, same records, nothing to migrate.
- **How it got here:** four passes from 23 to 25 December, each after the owner had used the one before. The last went through onboarding page by page. Reasons: [DECISIONS.md](DECISIONS.md).

### Look at these on the real phone

No test here can: how the haptics feel, the camera (macro, zoom, light), a real photo read, a real barcode, the map's tiles, VoiceOver, holding a day on Train and carrying it.

### Known limits

- Reading a photo, the coach and the program editor ran against the live Gemini on 23 December (three photos, about 3 s each). Voice and labels were not run live from this branch.
- The iPhone app signs in with the email code; Google refuses its page inside an app.
- With a free Apple ID an installed iPhone app stops after 7 days and is installed again from the Mac.
- The first time the keyboard opens after a start, the app stands still for 0.2 to 0.35 s. That is iOS loading it.
- Exercises of a program you replaced are not shown on past days, only its sessions.
- Browsers without scroll timelines get the landing page standing still, finished.
- `AI_DAILY_GLOBAL_CAP` in Vercel must cover the number of testers (5 reads a day each).

## Next

In order. The reasons are in [PRODUCT.md](PRODUCT.md), Next.

1. Thai photos measured on weighed plates, then the food table's gaps.
2. Payments for real: Stripe webhooks, the customer portal, live mode, a legal look at the terms.
3. Vercel and Supabase on paid plans, with database backups, before anyone depends on it. The owner decides: it costs money.
4. First party counts of the funnel, and error reports.
5. TestFlight, then the App Store.

## What is real

- GitHub `JedizR/ontrack` (public: a scan on 23 December found no key in it or its history; CI on every pull request). Vercel `jedizrs-projects/ontrack` (Hobby; `main` is production, every branch gets a preview). Supabase `ontrack` (Singapore, free, migrations 0001 to 0008 applied). A daily cron keeps the database awake.
- Preview and production share one database.
- Sign in: Google (the consent screen is in Testing) and 6 digit email codes.
- Gemini on the owner's prepaid credits. Free: 5 AI meal logs a day, 10 AI answers a month. Pro: 100 a day.
- Stripe is in test mode, in Production only: every bill is 0 baht, and a preview's checkout answers "not available".

## Releases

| Version | Date | What |
| --- | --- | --- |
| v3.0.0 | 25 Dec | The quiet redesign, the new repo, the iPhone app |
| v2.7.0 | 27 Nov | Before the user test: shared barcodes, 5 AI logs a day free, Ask as an advisor |
| v2.4.0 to v2.6.6 | 23 to 25 Nov | Free and Pro, the camera's macro and zoom, Speak, the Train habit grid |
| v2.0.0 to v2.3.0 | 17 to 21 Nov | Pages reorganised, the AI coach, Thai variants, the camera first plus |
| v1.0.0 to v1.6.0 | 13 to 14 Nov | The first release |

Older notes are in git: `git show v2.7.0:docs/archive/STATE-NOTES.md`.
