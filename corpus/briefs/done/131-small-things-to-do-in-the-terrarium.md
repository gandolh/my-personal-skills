# Task 131: Small things to do in the terrarium

**Approved:** the owner said yes to the three on 2026-12-23, with the drawing of tasks 123 to 132.

**Depends on:** 126 (the tall scene) and 130 (the card over a pointed character). It is the last of this batch.

**Builder:** Opus, on the owner's word of 2026-12-23 for this batch.

**Before you start:** run `brief-board guide`. Read `mods/session-panel/CLAUDE.md`, `docs/architecture.md` ("Cost", "The
terrarium"), `DESIGN.md` and [the research](../../wiki/session-panel-terrarium-2026-12.md), part D.

Filed 2026-12-23 on the owner's words about every change to the mod: "keep the mod simple, easy to use and with cute
little interactions like the terrarium". The three were chosen that day from five because they reuse what the scene
already has. Their costs were measured in a copy, without a compiler.

Nothing was drawn: they are motion, and each uses a drawing the scene has already.

## Context

By themselves the characters already kick the ball, visit each other and share a heart, and wade. What the person can do
is point at one and press it. A press anywhere else does nothing.

Everything below starts from a pointer event, so a scene at rest still keeps no timer. Each one wakes the scene for five
seconds, not for the minute a press wakes it today.

## Decisions

All settled. None is open.

1. **Kick the ball.** A press on the ball rolls it away from the pointer, and it bounces off the glass. The kick that an
   idle character gives it today (`world/moves.ts`) becomes a function that both use. The hit test stands beside
   `actorNear` (`picture/picture.ts`). About 2.4 seconds and 36 blits.
2. **Pet a character.** When the pointer comes onto the same character three times within two seconds, it gets happy eyes
   under a heart for two seconds. The heart and the face that follows it exist (`markOf` in `world/pose.ts`). It works on
   a busy character too, and it changes nothing about what the agent does. About 2.6 seconds and 23 blits.
3. **Call one over.** A press on the grass makes the nearest idle character walk there. `floorAt` (`picture/view.ts`)
   turns the place into one of the world, and the `walk` act exists (`world/actors.ts`). With everybody at work nobody
   comes. About 1.4 seconds and 19 blits.

- **None of them is a press on a character.** That opens its agent (task 130).
- **Whatever a frame can show of them is in `lookOf`,** or a frame would be skipped.
- **With reduced motion** (`isStill`) none of them plays.
- **No word, hint or legend in the pane tells about them.** The README does.
- **Not here:** idle characters that look at the pointer, and a knock at the mushroom house. They were the other two of
  the five.
- **A minor release.**

## Files you OWN

- `mods/session-panel/hooks/features/terrarium/`: `show.ts`, `world/` (`moves.ts`, `actors.ts`, `world.ts`, `pose.ts`),
  `picture/picture.ts` (the hit tests and `lookOf`), `blocks/` where the block painter needs the same, and the tests
- `README.md` (what the person can do in the scene), `DESIGN.md` (the terrarium's paragraph), `plugin.json`

## Files you must NOT touch

- `picture/png.ts`, `picture/tiles.ts`, the card of task 130, `hooks/pane/`, every other feature.

## What to do

1. Tests first, with a clock that the test moves: a press on the ball moves it away from the pointer and it stays inside
   the glass; three comings within two seconds give the heart, two do not, and three within four seconds do not; a press
   on the grass with one idle character ends with it at that place, and with none idle nobody moves; each of the three
   leaves the scene at rest five seconds after the last event, with no blit after that; with reduced motion nothing
   plays.
2. The three, one after the other.
3. Look at them in a live session in a terminal that draws pictures, with one agent that ended.

## Acceptance

- [x] The tests of step 1 pass.
- [x] In the live session each of the three is seen once. Say how each one looks and how long it takes.
- [x] After the last of them the scene is at rest again, and at rest the mod costs what it cost before. Quote the reading
      after 80 quiet seconds.
- [x] `npm run check` exits 0 in `mods/` and at the root.

## Owner steps

- `/reload-plugins` in the sessions that are open. Then press the ball.

## Outcome (2026-12-24)

Built in session-panel 1.16.0, the commit ending in `(brief 131)`. Looked at in a private session (Claude Code 2.1.358, real pictures forced
on, 60 columns, 18 rows of scene) with the main conversation and one agent that ended.

**The three, as a person does them:**

- **The ball.** A press on its left half sends it to the right, with a small jump. It turns at the glass, comes back slower and lies still
  after two to three seconds. A press on the right half sends it to the left. It rolls over the water, as it did before.
- **The grass.** A press at the far left made the main conversation turn, walk there from 20 columns away in four seconds, and stay.
- **A pat.** The pointer went onto the main conversation and off it three times in a second and a half. The third time its eyes became two
  arches and a heart stood over its name for two seconds, with the card there all the time. Then both were gone.

With block characters the three are the same, without the eyes: its characters have none that change.

**At rest.** Five seconds after the last of them no tile was swapped any more (the last one came after 5.1 s). After 80 quiet seconds the
session took 0.2% of a core over 40 seconds and swapped no tile. 1.15.0 took 0.3% in the same place, so nothing was added. While the scene
plays both take 2 to 3%.

**The cost, measured again** with the tests' made-up engine at 72 columns: tiles swapped, beside what the scene swaps in that time anyway.

| | As filed, 12 rows | Now, 12 rows | Now, 18 rows |
| --- | --- | --- | --- |
| The ball, 2.4 s | 36 | 27 | 42 |
| A pat, 2.6 s, with the butterfly | 23 | 15 | 18 |
| The grass | 19 for 1.4 s | 41 for 16 columns | 51 for 16 columns |

**What the brief left open, and what was built:**

- Who is called comes from any distance in four seconds, so a far one hurries. At its usual five columns a second it would have stood still
  halfway when the scene rested. It stays five seconds where it was called, before it wanders on.
- An agent that is done comes as well as an idle one, as both of them kick the ball and visit. One that sleeps, waits or failed does not.
- A press on the water calls somebody too, who wades. On the wall and the sky it does nothing.
- One more cell at each side counts as the ball, which is a cell or two wide.
- **The heart stands one row higher than the one of two friends.** The name on the card covers the row over the head, so a heart in its
  usual place would never be seen. The card itself is as it was.
- A pat opens the eyes of who naps, and takes the mark of the mood (`!`, `?`, `×`, the check mark) away for two seconds.
- Each of the three starts the next beat at once. The calm beat could have been half a second away.

**One fault fixed on the way:** `isMoving` asked for `ball.speed > 0`, so a ball that rolled to the left had the calm beat once it was on the
ground, two frames a second. It has the quick one to both sides now, also when a character kicks it.

**Files outside the list:** `picture/people.ts` (the heart's place, and happy eyes for one that failed), `picture/sprites.ts` and
`picture/pond-life.ts` (two places worked out once, for the painter and for the hit test), and a paragraph in `docs/architecture.md`.

**Tests.** 30 new ones: 14 in `show.test.ts` with a clock that the test moves, 7 in `pose.test.ts`, one for each mood, and 9 in
`terrarium.test.tsx`, two of them on the scene of block characters. Those with the clock were written first, and 10 failed without the code. Then 44
lines were broken one at a time. Seven passed at first and have a test now. No older test changed. Nothing new is stored, so a session that
had 1.15.0 needs nothing.

**The private sessions** had no key and sent nothing.

**The gates** exited 0 in `mods/` and at the root, one after the other.
