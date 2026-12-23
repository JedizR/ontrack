---
name: verify-ui
description: Check Ontrack UI work against the design rules using screenshots. Use after building or changing any screen, card or shared component, and before saying UI work is done.
---
# Verify UI

1. Make sure `tests/looks/<name>.ts` opens the screen and shoots its states (empty, typical, full, error).
2. `pnpm look <name>` for each of `bars` (390 by 664), `se` (375 by 548) and `bars dark`. Each run is one tiled picture in `screenshots/`. Add `camera` for anything with a camera.
3. Look at the pictures yourself, then give the paths to the `design-critic` subagent with nothing else. It returns broken rules only.
4. `pnpm exec playwright test --project=layout`: overflow, cut words, 44 px targets, names, pressed states, at three sizes and the largest text. A new card goes in its `CARDS` list.
5. Fix, and repeat for what changed. Stop after two rounds and report what is left.

A clean report checks rules, not taste: the owner judges feel on the iPhone. A picture cannot show motion; test the end state and reduced motion, and say that the motion itself is for the owner to feel.
