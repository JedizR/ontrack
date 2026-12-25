# Decisions

What was decided, and why. One line each, newest round first. Rounds before v3 are in git with their full reasoning: `git show v2.7.0:docs/DECISIONS.md`. The ones that still bind the code are at the end.

## v3, the quiet app (23 December 2026)

The owner's brief: rethink everything from zero, "the most quiet calories tracking app", no gradients inside, faster, smaller, a real iPhone app, more engaging. Branch `feat-quiet`.

### The second pass (24 December 2026)

The owner tested the preview: likes the look, wants it quieter, simpler, every old button and choice gone, onboarding more cinematic, more animation, and every animation proved.

- **A line with a dot on it is the whole interface.** There were seven ways to show a choice (tiles, pills, boxed rows, a wheel, chips, tabs, ticks). Now a choice is words and the dot travels to the picked one. Grey is left to mean one thing: press or type here.
- **One ruler replaces the wheels.** A wheel hides the number between its neighbours and takes a card to itself. The ruler shows one figure and is dragged, flicked or typed, on the page.
- **Onboarding is one drawn line.** Each answer changes it, so a question is answered with a picture and not a paragraph. Height and weight are pages of their own, the list of past answers is gone, and what the plan comes to so far stands beside Continue.
- **The page fades to paper behind a card.** A dark scrim was the loudest thing in the app.
- **Train has one way to change the week:** Change opens days, program, AI and a session. They were four buttons in four places.
- **An animation is a claim, so it is tested.** 73 scenes play on a production build and are read frame by frame. The first run found nine that jumped or never played, all invisible to the other tests.
- **CI runs in Playwright's own image.** Installing browsers at run time failed a run when Ubuntu's mirror stalled for 40 minutes.

### The third pass (24 December 2026)

The owner tried it on their own iPhone: the animations were not smooth, cards and swipes looked old, training had no good picture, and too much was hard to reach. Every experience was filmed on that phone and read frame by frame.

- **Things open out of what was touched.** Sliding in from an edge was tried and called boring. A card springs from the button, a place is a window growing from it, and both go back. The eye never has to ask where something came from.
- **Cards stand in the middle and can be thrown.** At the bottom they read as sheets. In the middle, a little turned, with one behind another, they read as things a hand can clear.
- **What the app wants to say is a pile behind the dock.** Suggestions used to push the meals down. Now they show an edge, sink after five seconds, and wait.
- **The camera is laid out like the iPhone's own.** Measured on the phone: the shutter, the row under it and the two thumbs' columns stand where a hand already looks. What is ours: the shutter's ring is the day so far, and what was eaten before is one tap to the left.
- **What the day asks for stands above the meals, as one line of circles.** It is the same length all day, so it never moves; under the meals it moved down with every meal, which is why the weigh-in was missed. One tap does it, the word under it opens it.
- **Over the target the ring goes round again, in violet.** A full ring said the same for 10 over and 900 over. Ink would look like calories still missing, red would scold. This is the one use of the brand's violet inside the app.
- **Training is hills.** A dot a day said trained or not. A hill says when and how long, three weeks can be compared at a glance, and it is the same drawn line as the rest. The week is changed on Train itself: tap a day, or hold it and carry it.
- **The three places do not wrap round.** Paging left from Today used to land on Progress; a hand expects an edge.
- **Closing the day is a small ceremony.** It is the habit the check-in needs, and it had no payoff at all.
- **The iPhone app opens on a welcome of its own.** Someone who installed it needs no landing page.
- **A meal without a photo gets a drawing** chosen from its words, in Thai or English, on the phone. No AI, no wait, and it can be changed by hand.

Five people were then played on five phones (a first day, a daily user, someone who corrects everything, a check-in, a return after a break). What they changed:

- **A page at rest is sharp.** The blur at the top comes with the first scroll. Before, it smeared the first line of every page and made it look scrolled already.
- **A place comes in once.** Its rows arrive one by one the first time; come back to, it stands as it was left. Watching it again on every visit was waiting.
- **The pile keeps its line in sight, and goes when the list moves.** At rest it had sunk to a blank edge that three of five took for a drawing fault.
- **A number far from the last weigh-in is asked about once,** and every weigh-in has Undo. A slip of 30 kg went into the trend and could only be typed over.
- **Swiping the days opens the same weekday there.** The strip used to move while the page under it stayed on today.
- **A check-in ends with the line drawn on.** The new target is a number; four weeks of your own weight line at its pace is a reason to take it.
- **A change of program starts tomorrow once today is trained.** The session you ticked stays the one you did, and past days keep the plan they had. The program before is one tap away.
- **Deletes one after another share one Undo** ("3 meals deleted"), so clearing up a day can be taken back whole. A deleted meal's photo waits five minutes for that before it leaves storage.
- **Activity has a circle on training days too, while the line stays at five.** People who train also walk. A sixth circle pushed the day's last one onto a line of its own.
- **The keyboard is ours to close.** Its grey bar of arrows is gone in the app, and a tap on nothing puts it away.

### The fourth pass (25 December 2026)

The owner went through onboarding page by page on their iPhone.

- **The ring breaks at its top and becomes the line.** It used to be pressed flat, which read as a squeeze. The dot already stands at the top, so that is where it opens.
- **The welcome's photos are sharp until they leave.** Soft photos around a sharp one looked like pictures that had not loaded. Blur now says one thing there: this is going.
- **Onboarding fades in place.** Words that rise from below on every page made ten pages feel long.
- **The main button has one place.** On "Support comes first" the second answer pushed it up, so the thumb landed on the wrong one. Every app we studied keeps it still.
- **Female and Male have their own heartbeat, equally strong.** The same two beats, a full one and a soft one; the answer only changes which comes first. One taller than the other would have said something.
- **A page leaves before the next one is built.** Building takes 30 to 40 ms on the phone, and it used to be seen as a catch just as the finger let go. Now the phone moves the old page by itself meanwhile. Each swipe makes a new page, so going on, back and on again quickly never meets one that is still leaving.
- **A flick counts by its speed.** Only distance counted before, so quick short swipes were ignored, in the app's three places too.

### The first pass

**Product**

- **One persona leads: Someday Sam** from the consumer behaviour class, the person who has tried trackers and stopped because logging is work. The habit to build is one photo at lunch. Everything else waits until that works.
- **A photo becomes a meal by itself.** There was a review sheet with an Add button between the shutter and the diary. Now the plate lands on Today and is read there; a wrong guess is fixed on the meal, in words. The review was the most common place to stop.
- **Engaging, never compulsive.** The owner asked for "100x more addicted". We used ease, payoff and people: badges for days kept, which only add up; a lunch table with friends; one nudge before the usual lunch on the iPhone. No streaks, countdowns, guilt or lost progress: they break the voice, and the class material on dark patterns says what they cost.
- **The friends board counts days logged,** never weight, calories or rank numbers. Ties are drawn as ties. You see others' days only while you show yours.
- **The first-week guide shows after the first meal,** not before: an empty checklist on day one is work.
- **Dropped:** the two styles (Tray and Bento) and their card, swipe to delete as the only way to a meal's Delete, the review sheet, separate Search, Describe and Quick add sheets (one field does all three), the supplement's "Scoops you take" default, weekly bars and the weight pace band on Progress.

**Design**

- **White page, ink words, food photos as the only colour, green only for done.** The violet and gradients are gone everywhere, the landing page included.
- **Cards float; nothing slides up from the bottom edge.** A card rises from the thing you tapped, the page steps back, and it closes by a drag, the backdrop, Escape or its cross. One component, `Floating`, does all of it.
- **The mark is the meter.** The loop in the logo is the day's progress on Today, the wait in onboarding and the app's icon.
- **Google Sans** (open licence), one family, one file for Latin and one for Thai loaded only when Thai is on screen.
- **Dark mode is the same system in grey,** surfaces lighter than the page, so depth never needs a border.

**Architecture and speed**

- **Still Svelte 5 and a local first app.** A rewrite in another framework would have bought nothing a user can feel: the time went into the network, the store and the number of files.
- **Five layers, one direction** (`words`, `core`, `data`, `ui`, `features`), held by a unit test.
- **The store hands out plain objects, not deep proxies.** Each collection has one revision counter. With 5,000 meals, opening went from about 115 to 18 ms and reads from 14 to 4 ms. Callers copy before they sort.
- **Today is painted before any script runs.** Leaving the app keeps today's page as it looks; `index.html` shows it at the next start if the day and the build are the same (`src/ui/snap.ts`). Signing out removes it.
- **Libraries out:** drawers, headless UI, toasts, chart scales, class names, the service worker helper, the Gemini SDK. Each was a few dozen lines of ours.
- **The food sources are one archive** (`data/sources.tar.gz`), unpacked by `pnpm foods:build`. They were 134,000 of the repo's lines and change once a year.
- **Tests are fewer and sharper.** One spec a feature, one for every screen at the edges (`layout`), one for the production build (`pwa`). The screenshot suite became `pnpm look`, which draws and does not judge.

**iPhone**

- **Capacitor, not Swift:** the same pages, so one product to keep. Native code only where the web cannot go: the widget, the lunch nudge, haptics.
- **Nothing in it needs the paid developer account:** no push, no HealthKit, no Watch. The nudge is a local notification.
- **Email codes only** in the first iPhone version; Google sign in needs an iOS client the owner has to create.

## Still in force from before v3

- **Training is marked Done, not logged set by set.** Both means a lift, then cardio, on each training day.
- **Oil is counted by default** in Thai food, a teaspoon where the plate may hide it.
- **The first label of an unknown barcode wins** and is shared with everyone; nobody edits it (`barcodes`, migration 0007).
- **Free is 5 AI logs a day and 10 answers a month;** Pro is 149 baht a month or 990 a year, in Stripe's test mode.
- **On track is loose and directional:** a day off target in the goal's own direction counts.
- **Voice is written down by the server's model,** not the browser: Safari recognises one language at a time.
- **A new version takes over as soon as it is installed.** A worker left waiting waited for ever on an iPhone.
- **CSS durations are read in both units.** The minifier writes `640ms` as `.64s`; reading that as 0.64 ms once switched off every timed motion in production.
- **`Permissions-Policy` in `vercel.json` must allow camera, microphone and location.** Only production sends it, so only production breaks.
