# Ontrack: from a photo to numbers

## The path

| Step | Where | What happens |
| --- | --- | --- |
| Prepare | [`photo.ts`](../src/data/photo.ts) | 1024 px JPEG at 0.8 (drops location), 320 px thumbnail |
| Request | [`analyze.ts`](../server/handlers/analyze.ts) | Verify token, check size and schema, count the quota |
| Model | [`gemini.ts`](../server/vision/gemini.ts), [`prompt.ts`](../server/vision/prompt.ts) | One call, JSON constrained by [`schema.ts`](../server/vision/schema.ts). 20 s timeout, one retry |
| Resolve | [`resolve.ts`](../server/vision/resolve.ts), [`thai.ts`](../server/vision/thai.ts) | Match each item to the food table, check grams, compute nutrition |
| Apply | [`reads.svelte.ts`](../src/data/reads.svelte.ts) | The user's own values for a food win; hidden oil is added |

Text takes the same path without the image. A nutrition label has its own prompt ([`label.ts`](../server/vision/label.ts)): printed numbers only, never estimated, kJ converted, a missing value left empty for the user. Voice is transcribed only; the words are then sent as text.

## Why the model only names foods and estimates grams

- Nutrition per 100 g comes from the food table (984 foods, 485 tagged Thai) whenever an item matches. A table value has a source; a model's total does not.
- Items and grams are visible, so the user can fix one. A single calorie total cannot be corrected.
- The model never sees or sets a calorie target. The engine does ([SCIENCE.md](SCIENCE.md)).
- With no match, the model's estimate per 100 g is used and labelled Estimate. It is clamped, and kcal is recomputed from the macros when they differ by more than 25 percent.

## Checks on the reply

Thresholds are in [`constants.ts`](../src/core/engine/constants.ts). All are assumptions.

| Check | Rule |
| --- | --- |
| Row against the model's kcal per 100 g | More than 35 percent (or 25 kcal) apart: use a closer sibling dish if one exists, else keep the row and mark low |
| Photo grams against the usual serving | Outside 0.3 to 3 times: clamp and mark low. Inside: pull low confidence 25 percent and medium 10 percent toward the serving |
| Counted pieces ("2 eggs") | An unbelievable weight per piece becomes count times the table's piece |
| Model's gram range | A wide range caps confidence |
| Alternatives | Up to 3, shown only if one differs by more than 15 percent in kcal |
| Fallback model | Never reports high confidence |

A described meal keeps the user's own grams. At most 12 items, each 1 to 2,000 g.

## Thai food rules

One dish comes as many plates: pad kra pao with pork, chicken, beef or seafood, alone, on rice, with a fried egg.

- The model reports `dish`, `protein` and `extras`. Code picks the table row.
- The prompt lists each dish family once, without ids, and the other foods as `id|name|serving`.
- Order: the exact plate; the model's `food_id` unless it has the wrong protein; the nearest plate (same or near protein, then rice, then egg); a whole name or alias match; a strict word match; else estimate.
- **Protein variants.** Only pork with minced pork, and seafood with shrimp or squid, may stand in for each other. The word match cannot add a protein the name lacks, so beef never lands on pork.
- Thai script matches by substring (no spaces between words). "กะเพราหมูกรอบไข่ดาว" reads as crispy pork kra pao, rice, fried egg.
- A user's correction goes to the model as an instruction that beats the photo.
- **Hidden oil.** A table row already includes its cooking oil, so the flag is cleared, unless the model's fat is more than 5 g per 100 g above the row's. An item still flagged adds 1 tsp of vegetable oil to the meal.

## Models and limits

`GEMINI_MODEL` (`gemini-3.6-flash`, thinking minimal) with `GEMINI_FALLBACK_MODEL` (`gemini-3.5-flash-lite`). A 503 is retried once before falling back; a 429 falls back at once. Quotas are in [OPERATIONS.md](OPERATIONS.md).

## How it is evaluated

[`scripts/eval-vision.ts`](../scripts/eval-vision.ts) runs the same resize, provider, schema check and resolver as the server. It prints items and timing. It does not score portions.

Latest results:

| Test (date) | Result |
| --- | --- |
| 30 Thai descriptions (17 November 2026) | 30 of 30 reach the expected row, also with every `food_id` removed |
| 8 Thai photos, `gemini-3.6-flash`, paid key (13 November 2026) | 10 of 12 items from the table; 6 of 8 dishes resolved whole; 82 percent of calories from the table; median 2.9 s, slowest 51 s |
| 3 label photos (13 November 2026) | Printed values exact on two. The third read cut-off protein and carbs as 0; they are now left empty |
| Flash-Lite on 8 Thai photos (13 November 2026) | 5 answered, 3 were 503; all named items came from the table |

Not measured:

- **Accuracy against weighed meals.** There is none. Every result above is about matching, not about grams.
- **The current prompt and resolver on photos.** The serving checks, family lines and word matching came after these runs.

Offline, on the table's Thai names with ids removed, word matching found reversed names 437 times in 484 (48 before it), and no wrong protein.

Known weak spots: small portions on small plates read about twice too high; food under a topping is missed; some Thai dishes have no Thai source (larb moo, moo ping, kai jeow, Thai milk tea, boat noodles).

## Tried and not used

| Idea | Why not |
| --- | --- |
| Aliases in the prompt | About three times the tokens. The server matches aliases for free |
| An enum of food ids in the schema | Large enums cause 400 errors |
| A second classification call | Doubles requests; the parts fit in one call |
| BM25 or other word search | Splits on spaces, which Thai lacks |
| Embeddings | A model to ship; code resolves the rows without one |
| Explicit context caching | Implicit caching already covers the fixed prompt |
| `gemini-3.8-flash` | Busy or hung in the trial, and refuses minimal thinking |
| Clamping an estimate to similar names | Too weak a signal |
| More prompt wording on plate size | Did not fix small portions |

Prompting a whole catalog dish as one item did help: replies got 41 percent shorter and more calories came from the table.

## Run it again

Needs macOS (`sips`), the Supabase CLI login and the Gemini key file. Calls cost money or free quota.

| Command | Does |
| --- | --- |
| `pnpm eval:vision <photos> [<out>]` | Photos; saves raw replies to `<out>` |
| `pnpm eval:vision --label <photos>` | Labels |
| `pnpm eval:vision --text tests/fixtures/vision/thai-eval.json [<out>]` | The 30 Thai cases, scored |
| `pnpm exec tsx scripts/eval-vision.ts --replay <out>` | Re-scores saved replies offline, no key |

Keep photos and replies outside the repo. Run it after any change to the prompt, schema or resolver, and record the result here. Unit tests (`resolve`, `vision-prompt`, `foods`, `analyze`, `gemini`) cover the code without a model.

The photo sets used so far are Wikimedia Commons photos, listed with their licences in git: `git show v2.7.0:docs/EVAL-NOTES.md`.
