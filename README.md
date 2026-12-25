# Ontrack

**The quietest calorie tracker.** Take one photo of your plate and get one number. Everything else stays out of the way until you want it.

A web app for the phone (Safari on iPhone first, Chrome on Android too), and the same app as a real iPhone app. Live at https://ontrack-black.vercel.app.

- **One tap to log.** The camera opens on the plus. The photo lands on the day at once and turns into numbers by itself, offline too.
- **Thai food read properly.** Dishes by name and protein, oil counted. The AI names the food and estimates the grams; the calories come from a food table.
- **A target that corrects itself.** Set from published equations, moved by your training, corrected each week from your own results.
- **Friends at one table.** Lunch photos and days kept. Never weight, never calories.

## Run it

```sh
nvm use                          # Node 22
corepack enable pnpm
pnpm install --frozen-lockfile
pnpm dev                         # http://localhost:5173, no accounts or keys needed
```

Sign in with any email and the code `123456`: a mock backend and a mock AI stand in for the real ones.

| Command | Does |
| --- | --- |
| `pnpm look <name>` | Screenshots of a screen in seconds (`tests/looks`) |
| `pnpm test`, `pnpm test:e2e` | Unit tests, end to end tests |
| `pnpm verify` | Everything a pull request must pass |
| `pnpm ios:build`, `pnpm ios:open` | The iPhone app ([docs/IOS.md](docs/IOS.md)) |

## How it is laid out

```
src/core       pure logic: the calorie engine, food and exercise tables, records     shared with the server
src/data       the store on the phone, sync, actions, preferences, the back end's client
src/ui         the design system: tokens, floating cards, buttons, the meter
src/words      every word on screen, one file a feature
src/features   today, log, train, progress, profile, friends, onboarding, landing, plans, signin
api, server    four small functions on Vercel: read a meal, the coach, billing, the account
supabase       the database and its security rules
ios            the native shell, the widget, the lunch reminder
```

Each layer imports only from the ones above it. A tap calls an action, the action writes to the phone, the screen follows, and sync catches up later: the app never waits for the network.

## Read next

| | |
| --- | --- |
| [CONTRIBUTING.md](CONTRIBUTING.md) | How to change something |
| [docs/PRODUCT.md](docs/PRODUCT.md) | Who it is for, what it does and why |
| [docs/DESIGN.md](docs/DESIGN.md) | The look, the parts, the words |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Data, sync, speed |
| [docs/SERVER.md](docs/SERVER.md), [docs/FOOD-AI.md](docs/FOOD-AI.md) | The API and how a photo becomes numbers |
| [docs/SCIENCE.md](docs/SCIENCE.md) | Every number and its source |
| [docs/OPERATIONS.md](docs/OPERATIONS.md) | Releases, environments, accounts |
| [docs/STATE.md](docs/STATE.md), [docs/DIRECTIONS.md](docs/DIRECTIONS.md) | Where things stand, what the owner wants |

Ontrack gives general wellness guidance, not medical advice.
