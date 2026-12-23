# Design

**Ontrack is the quietest calorie tracker there is.** One photo, one number, and it gets out of the way. The page is white, the words are black, and your food is the only colour on it.

The values live in [`src/ui/tokens.css`](../src/ui/tokens.css), their classes in [`src/app.css`](../src/app.css), the parts in [`src/ui`](../src/ui). This page says what they are for.

## The ideas

1. **Paper.** The page is plain white (near black in the dark). Nothing on it has a shadow, a border or a gradient. Space and type size do the grouping.
2. **Food is the colour.** Photos are the only colourful thing. **Green** is the one interface colour and always means *done* or *reached*. Red (`alert`) is for an error or a delete, never for a number on the day. Going over a target shows in ink.
3. **The mark is the meter.** Ontrack's logo is a track with a dot on it. Today's meter is that track; a kept day is that dot. No other ornament.
4. **What floats is a card.** Anything over the page is a `Floating` card: it grows out of the finger, stands clear of every edge, changes height with its content, drags away, and the page behind steps back. A place (the camera, your profile, a friend) is the same card at full screen, opening as a circle from the finger. There are no bottom sheets.
5. **One thing to do.** Each screen has at most one ink button. Everything else is grey, or words.
6. **Say less.** If a line can go, it goes. A number needs a unit and a label, not a sentence.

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

`canvas` page, `surface` what floats, `surface-2` what can be touched (tiles, fields, quiet buttons, boxes), `surface-3` the same pressed, `line` hairlines, `edge` a control known only by its shape, `track` the empty part of a meter, `action`/`on-action` the one button, `done`/`done-ink`/`done-soft`, `alert`/`alert-soft`, `night`/`snow` over a photo. No other colour exists: Tailwind's own palette is switched off. `tests/unit/contrast.test.ts` checks the pairs.

## Shape and space

4 px grid. Page gutter 20 (`px-5`), 24 to 32 between groups, 8 to 12 inside one. Radii: `rounded-sm` 12 thumbnails, `rounded-md` 18 tiles and fields, `rounded-lg` 24 boxes and photos, `rounded-xl` 34 what floats, `rounded-full` buttons and chips. A corner inside a corner is the outer one less the gap. **Never a box in a box**: inside a `Box` or a card, use rows, space or a hairline. Touch targets are at least 44.

## Parts

| Part | Use |
| --- | --- |
| `Floating` | every card over the page: `bind:open`, `title`, `footer` for the one action, `onback`/`backLabel`/`step` for steps inside it, `trailing`, `bare` when it draws its own head, `full` for a place, `dark` for the camera |
| `cards` (`cards.svelte.ts`) | which card is up. Open one by setting its field; `App.svelte` mounts each once |
| `Button` | `primary` (ink pill, one a screen), `neutral` (grey), `plain`, `danger`; `lg` for the main action, `md`, `sm` |
| `Box`, `BoxHead` | the grey panel on the page, its title, line and action. `list` when it holds `Row`s |
| `Row` | a line in a list: leading, title, caption, value and unit, or a trailing control |
| `Chip`, `Segmented`, `Switch`, `Stepper` | choices. Selected is ink |
| `Tick` | done or not, for anything on the day |
| `Meter`, `Bar` | the hero track; a thin bar. Green once inside its zone |
| `Facts` | two or more facts on a line, with hairlines. Never a comma, dot or slash |
| `Count` | a number that counts to its value |
| `WheelCard` via `picker.ask()` | one bounded number |
| `toast`, `undoToast` | one short line at the top. Everything that deletes offers Undo |
| `Medal` | a badge |
| `Skeleton`, `Disclosure`, `SwipeRow`, `CoachCard`, `SourceLabel` | loading, more on demand, swipe to delete, a line from the coach, where a number is from |

Icons are Lucide, stroke 1.9 to 2, 20 or 22 px. No emoji, anywhere.

## Motion

Things move because a finger or a number moved them. Coming uses `--spring` over `--d-move`; going is `--d-leave` and faster; a drag follows the finger one to one. Only `transform`, `translate`, `scale`, `opacity` and `clip-path` animate (a card's height is the one exception), so nothing drops a frame. `rise` with `--i` staggers a screen's first arrival, once. Reduced motion keeps cross fades only. Nothing loops except a thing still working.

The payoffs, in order of size: the photo flies from the camera into the day; the number counts and the dot runs along the track; the day's dot fills; a badge lands. Each happens once, straight after the thing that earned it.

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
- [ ] No gradient, no box in a box, no shadow on the page, green only for done
- [ ] Every number has its unit; every deletion has Undo
- [ ] Opens, changes and closes without a jump
