# Task 131: Small things to do in the terrarium

**Blocked by:** the owner's yes to the three small things, named in a note on the design board

**Depends on:** 126 (the tall scene) and 130 (the card over a pointed character). It is the last of this batch.

**Builder:** Opus, on the owner's word of 2026-12-23 for this batch.

**Before you start:** run `brief-board guide`. Read `mods/session-panel/CLAUDE.md`, `docs/architecture.md` ("Cost", "The
terrarium"), `DESIGN.md` and [the research](../../wiki/session-panel-terrarium-2026-12.md), part D.

Filed 2026-12-23 on the owner's words about every change to the mod: "keep the mod simple, easy to use and with cute
little interactions like the terrarium". The three were chosen that day from five because they reuse what the scene
already has. Their costs were measured in a copy, without a compiler.

**To draw:** nothing. They are motion, and each uses a drawing the scene has already. The note "Also proposed" on the
design board, page Session panel, row "Proposed: 123 to 132", names them for the owner's yes.

## Context

By themselves the characters already kick the ball, visit each other and share a heart, and wade. What the person can do
is point at one and press it. A press anywhere else does nothing.

Everything below starts from a pointer event, so a scene at rest still keeps no timer. Each one wakes the scene for five
seconds, not for the minute a press wakes it today.

## Decisions

All settled once the owner has said yes to them. None is open.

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

- [ ] The tests of step 1 pass.
- [ ] In the live session each of the three is seen once. Say how each one looks and how long it takes.
- [ ] After the last of them the scene is at rest again, and at rest the mod costs what it cost before. Quote the reading
      after 80 quiet seconds.
- [ ] `npm run check` exits 0 in `mods/` and at the root.

## Owner steps

- `/reload-plugins` in the sessions that are open. Then press the ball.
