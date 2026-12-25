# Design

**Ontrack is the quietest calorie tracker there is.** One photo, one number, and it gets out of the way. The page is white, the words are black, and your food is the only colour on it.

The values live in [`src/ui/tokens.css`](../src/ui/tokens.css), their classes in [`src/app.css`](../src/app.css), the parts in [`src/ui`](../src/ui). This page says what they are for.

## The ideas

1. **Paper.** The page is plain white (near black in the dark). Nothing on it has a shadow, a border or a gradient. Space and type size do the grouping.
2. **Food is the colour.** Photos are the only colourful thing, and every meal is a round plate. **Green** always means *done* or *reached*. **Violet** (`over`), the brand's own, is what was eaten past the target, and nothing else: the ring stays green and only the part that is over is violet, so too much never looks like not yet. Red (`alert`) is for an error or a delete, never for a number on the day.
3. **A line with a dot on it.** That is the logo, and it is the whole interface: the line is the way, the dot is where you are. Today's meter, a choice, a tab, a number on a ruler, the questions at the start: all the same line and the same dot.
4. **Words are choices, the dot is the answer.** A choice has no box. It is words (or an icon, or a letter), and the dot travels to the one you pick while the others go quiet (`ink-3`). Before anything is picked they are all in ink. **A grey fill means a button, or a field to type in.**
5. **One number, one ruler.** A number is set by one big figure over a line you drag, or typed by tapping the figure.
6. **Everything opens out of what was touched, and goes back into it.** Nothing slides in from an edge. A `Floating` card springs out of the button, circle or row, leans a little on its way and stands in the middle of the screen; the page behind goes out of focus. A place (the camera, your settings, a friend) is a window in that button's own shape that grows to the whole screen. Closing runs the same way back, and what was touched gives a little when it is returned to. Under every card stands the dock's plus, turned into a cross.
7. **A card can be thrown.** Any way the finger goes, the card goes, and past a point it is gone. What the app has to say (a check-in, a badge, a friend's request, the first week, one food idea) is a pile of cards behind the dock: it shows its one line at the top of the page, goes behind the dock when the page is scrolled, and is cleared by throwing one after another.
8. **One thing to do.** Each screen has at most one ink button.
9. **Say less.** If a line can go, it goes. A number needs a unit and a label, not a sentence.

## Type

Google Sans (variable, Latin and Thai, in `src/ui/fonts`). Sentence case everywhere. Weight 400 for words, 500 for titles and values, nothing heavier. Numbers that line up or change use `num`.

| Class | Size | For |
| --- | --- | --- |
| `text-hero` | 64 | the one number of a screen |
| `text-display` | 44 | a number on a card, the landing page's headline |
| `text-title` | 30 | a place's name, a question |
| `text-heading` | 22 | a card's title, a section |
| `text-subhead` | 18 | a box's title |
| `text-body` | 16 | words and rows |
| `text-callout` | 14 | the second line |
| `text-caption` | 12.5 | labels, units |

`text-ink` first facts, `text-ink-2` second facts, `text-ink-3` units and hints. A unit is smaller and lighter than its number: `<b class="font-medium">510</b><span class="text-caption text-ink-3"> kcal</span>`.

## Colour

`canvas` page, `surface` what floats, `surface-2` buttons, fields and boxes, never a choice, `surface-3` the same pressed, `line` hairlines, `edge` a control known only by its shape, `track` the empty part of a meter, `action`/`on-action` the one button, `done`/`done-ink`/`done-soft`, `over`/`over-ink` calories past the target, `alert`/`alert-soft`, `night`/`snow` over a photo. No other colour exists: Tailwind's own palette is switched off. `tests/unit/contrast.test.ts` checks the pairs.

## Shape and space

4 px grid. Page gutter 20 (`px-5`), 24 to 32 between groups, 8 to 12 inside one. Radii: `rounded-md` 18 fields, `rounded-lg` 24 boxes and photos, `rounded-xl` 36 what floats, `rounded-full` buttons and chips. A corner inside a corner is the outer one less the gap. **Never a box in a box**: inside a `Box` or a card, use rows, space or a hairline. Touch targets are at least 44.

## Parts

| Part | Use |
| --- | --- |
| `Floating` | every card over the page: `bind:open`, `title`, `footer` for the one action, `onback`/`backLabel`/`step` for steps inside it, `trailing`, `bare` when it draws its own head, `full` for a place, `dark` for the camera |
| `stage.svelte.ts`, `throw.ts` | how what floats comes, goes, is stacked and is thrown: `origin()` is what was touched last |
| `EdgeBlur` | the page going out of focus towards the top and the bottom edge, so a title and the dock are read without a bar behind them |
| `toss()`, `fly()` | what was tapped flies to where it now belongs; a photo flies from the camera to its plate. The copy goes, never two of it |
| `hold()`, `grip()` | press and hold: the thing lifts; the finger belongs to what it carries, so the page stays |
| `glide()` | a change on a page, and everything it moves slides to its new place |
| `cards` (`cards.svelte.ts`) | which card is up. Open one by setting its field; `App.svelte` mounts each once |
| `Button` | `primary` (ink pill, one a screen), `neutral` (grey), `plain`, `danger`; `lg` for the main action, `md`, `sm` |
| `Dock`, `Header` | the three places as words with the dot under one, and the plus beside them; the place's name, friends and you. A hairline appears under a head once the page has moved beneath it |
| `Plate`, `FoodMark` | a meal without a photo: a plate, round like the photos beside it, with the drawing of what its words say it was (`core/food-kind.ts`), or the one a person picked (`mark`) |
| `Act` | one of a few things to do beside the main one: a round grey button with its word under it. `over` puts the phone's own picker on it |
| `Box`, `BoxHead` | a group on the page under a hairline, its title, line and action. `list` when it holds `Row`s |
| `Row` | a line in a list: leading, title, caption, value and unit, or a trailing control |
| `Segmented` | two to four answers on a line, the dot under the picked one |
| `Words` | answers as large words, one under another, the dot before the picked one. `many` when several can be true |
| `Chip` | a word in a longer row, inside a group with `{@attach dot()}`; with no `selected` it is a button |
| `DayPicker`, any grid | letters, numbers or icons, with `{@attach dot('behind')}` on the group: the dot sits behind the picked one |
| `dot()` (`dot.ts`) | the travelling dot itself. It reads `aria-checked`, `aria-pressed` or `aria-current`, so a group that says what is picked has its dot |
| `Kinds`, `Minutes` | what the activity was, as icons; how long, as numbers. The dot behind the picked one |
| `Ruler` | a number: the figure over a line of ticks. `RulerCard` via `picker.ask()` when it needs a card of its own |
| `Switch`, `Stepper` | on or off; a small count |
| `Todo`, `Tick` | what the day asks for besides food, as a line of circles above the meals (`todo` lines the first up with the plates and the last with the margin); done or not, on a row |
| `Ridge` | training as hills: when, and how long. Filled once done, dotted while it is only planned |
| `Meter`, `Bar` | the hero track; a thin bar. Green once inside its zone. The hero goes round again past its target, in violet |
| `Facts` | two or more facts on a line, with hairlines. Never a comma, dot or slash |
| `Count` | a number that counts to its value |
| `toast`, `undoToast` | one short line above the dock, or at the top while a card is open. Everything that deletes offers Undo; several in a row share one |
| `Medal` | a badge; `back` puts words on its other side |
| `TrendChart`, `DayChart` | a line over time with its scale and goal; days over and under a target. A finger along one reads it (`scrub.ts`), and the figure above changes, never a bubble |
| `Skeleton`, `Disclosure`, `SwipeRow`, `CoachCard`, `SourceLabel` | loading, more on demand, swipe to delete, a line from the coach, where a number is from |

Icons are Lucide, stroke 1.9 to 2, 20 or 22 px. No emoji, anywhere.

## Motion

Things move because a finger or a number moved them. Coming uses `--spring` over `--d-move`; going is `--d-leave` and faster; a drag follows the finger one to one. `transform`, `translate`, `scale`, `opacity` and `clip-path` animate; a card's height and the drawn line (`src/features/onboarding/Line.svelte`) are the two exceptions, and both are measured. `rise` with `--i` staggers a screen's first arrival, once. Reduced motion keeps cross fades only. Nothing loops except a thing still working.

**Blur has three jobs,** and no others: the edges of a page (`EdgeBlur`), what lies behind a card (the veil), and a picture leaving or turning into something else (a photo of the welcome on its way out, the camera changing what it looks for, or waiting for its first frame behind the last thing it saw). It is never moved, only faded, and only there when something has gone under it: a page at rest is sharp.

**Between the three places** a finger pulls the next one in beside this one, and the dot in the dock goes along. A name in the dock stands in the middle, and moves up as the dot comes under it. There is nothing past the ends.

**Haptics** (`haptics.ts`): a tick for a choice or a step, soft for something landing, firm for a thing lifted or about to go, done for what is finished. At the moment it is seen, and never twice for one touch.

The payoffs, in order of size: closing the day (its plates settle on the ring at the hours they were eaten, and the ring goes into the week); the photo flies from the camera into the day; the number counts and the dot runs along the track; the day's dot fills; a badge lands. Each happens once, straight after the thing that earned it.

**Onboarding is one line.** The button that starts it becomes the dot. The dot draws the line, the line answers each question (it falls or climbs with the goal, beats, stands as tall as you, bends under your weight, walks, turns into your week), and opens into the ring that Today keeps. The ring breaks at its top, where the dot stands, and unrolls into the next line; a line's ends rise and meet there to close (`bend` in `shapes.ts`). It is never narrower than the two shapes it goes between, so it never pumps, and never crosses itself. While the plan is worked out one clock (`gone` in `Plan.svelte`) drives the dot, the words, the number and the haptics. Words and answers fade in where they stand; nothing floats up (`--rise: 0px` on its root). The button that moves on is in the same place on every page, and whatever else a page offers stands above it. Every page follows a finger, and a flick is enough; the page leaves at once and the next is built behind it. A page whose button decides something goes on by that button alone.

The installed app has no landing page: it opens on `Welcome.svelte`, three sentences a person moves on by hand, with the same line and the same button. Its photos are sharp for as long as they stand there. One goes soft only as it leaves: a soft copy cross faded over the sharp one, never a blur on something large that moves.

**An animation is finished when it is proved.** `tests/e2e/motion.spec.ts` plays each one in a production build, reads it frame by frame, and says it started, moved, ended where it should and left nothing behind. `tests/unit/motion.test.ts` fails when a file animates something that has no proof. To look at one, `pnpm film <name>` tiles its frames into `screenshots/film-<name>.png`.

Traps, each of which stopped something here from moving:

- An `animation` shorthand without its name: the minifier shortens `animation: linear both` to `none`.
- `{@attach on ? undefined : dot('before')}` makes a new dot every time `on` is read again, so it starts over and jumps. Keep the attachment in a `const`.
- `in:` and `out:` inside a `{#key}` or `{#if}` that is itself being replaced do not play. Use `|global`.
- A keyed `{#each}` that reorders cancels CSS transitions on what it moves. Use `animate:flip`.
- iOS drops a CSS `translate` transition while a scripted `scale` runs on the same element. Script both (`dot.ts`).
- Whatever is slow to build (the camera, a long page) stalls the first frames after the tap. A place waits a moment while it still looks like the button (`late` in `stage.svelte.ts`).
- A page mounted out of sight has no size: hide it with `visibility`, not `display`, or its strips and charts stand in the wrong place.
- `display: none` and back starts every CSS animation inside again. A place come back to has them finished at once (`asLeft` in `App.svelte`).
- `class=` after `{...spread}` replaces the class the spread gave.

## Words

Plain, short, numbers first. All in `src/words`, one file a feature. Sentence case. No exclamation marks, no em or en dashes, no middle dots, no emoji. "Try again", not "Oops". Food is never good, bad, clean or a cheat. Never guilt, urgency, streaks, or a day marked as missed: what is logged is shown, what is not is simply not there. Never name the AI's provider.

| Instead of | Write |
| --- | --- |
| Great job, you crushed your goal | On track |
| You exceeded your limit | 240 over |
| Oops, something went wrong | Could not read the photo. Try again or type it |
| Unlock AI insights | Your target, corrected from your own results |

## Checking a screen

`pnpm look <name> [tall|bars|se|wide] [dark] [still] [camera|scan]` runs `tests/looks/<name>.ts` and tiles its shots into `screenshots/look-<name>-<size>.png` in a few seconds. A screen is done when it holds at 390 by 664 and 375 by 548, light and dark, at the largest text size, with an empty account, a full one, an error and a slow network.

- [ ] One main action, reachable by the thumb
- [ ] Nothing said twice, nothing that could go
- [ ] No gradient, no box in a box, no shadow on the page, green only for done, violet only for over
- [ ] Every number has its unit; every deletion has Undo
- [ ] Opens, changes and closes without a jump
- [ ] First and last things stand on the same lines as the rest: the gutter, the plates' axis, the right margin
