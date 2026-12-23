# Task 120: The terrarium walks at eight frames a second, for less than five cost

**Depends on:** none.

**Builder:** Opus, on the owner's word of 2026-12-23 for this batch.

**Before you start:** run `brief-board guide`. Read `mods/session-panel/CLAUDE.md`, `docs/architecture.md` ("Rules the
engine sets", "Cost", "The terrarium") and [the research](../../wiki/session-panel-terrarium-2026-12.md), parts A and B.

Filed 2026-12-23 on the owner's words: "optimize the terrarium framerate if possible without adding extra resource
consumption". The numbers below were measured that day in a copy, without a compiler, on commit `7b7a6a2`. Nothing ran in
a live session.

## Context

While somebody walks, the scene steps every 200 ms: five frames a second. A walker jumps 3.2 art pixels a frame, a runner
6.7, and that is what looks rough.

A mod's code runs without a compiler. There the time of a beat does not go where a profile in Node says. Moving the world
is 1-2% of it and painting 8-22%. **Enlarging each changed tile and computing its two PNG checksums is 47-82%**: a tile of
576 art pixels is blown up to its screen size first, and then read byte by byte twice (`picture/tiles.ts:88-104`,
`picture/png.ts:50-89`).

An enlarged tile is each art row repeated two or three times. A PNG can say "the last row again" in a few bytes, and both
checksums can be worked out from the art row. That gives the same pixels for 58% less CPU and 51% fewer bytes. The saving
pays for a shorter beat.

## Decisions

All settled. None is open.

- **The PNG writer stores each art row once and lets the PNG repeat it.** Fixed-code deflate with a back-reference for the
  repeated rows, the Adler sum from runs of one colour, the CRC four bytes a turn. The pixels are the same as today's,
  bit for bit.
- **A row of tiles where nothing moved is passed over** with one comparison, before its tiles are looked at.
- **Then the walking beat goes from 200 to 125 ms.** Not 100: one scene of 24 then sends more bytes than today. The calm
  beat stays 500 ms.
- **The legs follow the frames:** `STEP_MS` goes from 400 to 250, so they change every second frame. `ENTER_SPEED` stays.
- **The butterfly and the fireflies get beats of their own,** 0.5 s and 1 s. Today they force a repaint on nearly every
  beat: with only the main conversation at rest, 94 of 131 beats repaint for them alone.
- **The time already spent comes off the next wait,** with a floor of 40 ms, and the world steps by the time that really
  passed. Use `performance.now()`: the wall clock of this machine jumps.
- **The block painter keeps its ground array** between beats in place of working it out anew. Its beat stays 200 ms.
- **Not done, each was checked:** letting the terminal enlarge a small picture (it blurs), raw pixels in place of a PNG
  (three to four times the bytes), other tile shapes, WebAssembly.
- **The scene stays 12 rows high and stays under the tabs.** Its height and its tab are
  [task 126](../todo/126-the-terrarium-is-a-tab-of-its-own.md). The name under the pointer is
  [task 130](../todo/130-a-press-on-a-character-opens-its-agent.md).

## Files you OWN

- `mods/session-panel/hooks/features/terrarium/`: `picture/png.ts`, `picture/tiles.ts`, `picture/pond-life.ts`,
  `picture/picture.ts` (`lookOf` only), `show.ts`, `world/pose.ts`, `blocks/paint.ts`, `blocks/scene.tsx`, and their
  tests
- "Cost" and "The terrarium" in `docs/architecture.md`, and `plugin.json`

## Files you must NOT touch

- `world/tank.ts`, `picture/view.ts`, `terrarium.view.tsx`, `terrarium.controller.ts`, `over.tsx`, the tabs, the pane,
  every other feature.

## What to do

1. The PNG writer, tests first: for the tiles of ten scenes at cells of 6x12, 8x16, 10x20 and 12x24, the new writer's
   picture decodes to the same pixels as today's writer's. Keep today's writer in the test file as the reference. The
   research's patch 1 does this and passed 8,708 tiles; the controller's order names its folder. Without it, write it from
   the Decisions.
2. The row check, then the two flyers' beats. `lookOf` must hold whatever a frame can change.
3. The beat: 125 ms, the legs, the time taken off the wait. A test plays 60 seconds with a clock that the test moves, and
   counts the blits.
4. The block painter's kept array. Its picture is the same.
5. Measure in a live session in a terminal that draws pictures, as "Cost" in `docs/architecture.md` says: the process's
   share of one core while three ended agents wander, on the code before this brief and after it, and at rest after 80
   quiet seconds. Each beat sends more blits than before, and what a blit costs the engine is not known, so this reading
   decides. If the share is higher than before, go back to 150 ms, then 200 ms, and say which beat stands.

## Acceptance

- [ ] The pixel test of step 1 passes, and fails when one pixel of one tile differs.
- [ ] In the live session the scene draws with the new writer: no `alt` text, nothing blurred, the same picture as before.
- [ ] While three agents wander, the share of one core is no higher than before. Quote both readings and the beat that
      stands.
- [ ] At rest the mod costs what it cost before, read after 80 quiet seconds. Quote both.
- [ ] A scene at rest still has no timer: the test of step 3 sees no blit after the quiet minute.
- [ ] `npm run check` exits 0 in `mods/` and at the root.

## Owner steps

- `/reload-plugins` in the sessions that are open, then look at somebody walking.

## Outcome (2026-12-23)

Built in session-panel 1.5.0, the commit ending in `(brief 120)`. **The beat that stands is 150 ms, not 125:** 6.7 frames a
second in place of five, for the CPU time that five cost. The legs change every second frame, so `STEP_MS` is 300.

**The readings.** Each is the CPU time of the whole process as a share of one core, in private sessions on Claude Code
2.1.357 with real pictures forced, a cell of 8x16 and a pane of 43 columns, while three ended agents wander. Other work ran on
the laptop. "Before" is the code before this brief.

In turns in one session, 45 s of a scene each, then 40 s of rest from 80 quiet seconds on:

| | 1 | 2 | 3 | 4 | Mean | At rest |
| --- | --- | --- | --- | --- | --- | --- |
| before, 200 ms | 2.97 | 2.42 | 3.15 | 2.38 | 2.73 | 0.43 (0.37 to 0.50) |
| 125 ms | 2.38 | 2.78 | 2.82 | 2.80 | 2.69 | 0.42 (0.35 to 0.50) |

The spread is far larger than the difference, so these say nothing about the beat. The load of the laptop moves the share,
and so does the story: in one minute somebody walked for 17 seconds, in another for 29. So three sessions were then read at
the same moments, for 170 s a round, each scene with another story, and the versions changed sessions after each round:

| Round | 1 | 2 | 3 | 4 | 5 | 6 | Mean | Against before |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before, 200 ms | 2.27 | 2.59 | 2.35 | 2.30 | 2.71 | 2.80 | 2.50 | |
| 125 ms | 2.38 | 2.56 | 2.75 | 2.55 | 2.82 | 2.88 | 2.66 | +0.15 (-0.03 to +0.40) |
| 150 ms | 2.22 | 2.63 | 2.45 | 2.31 | 2.33 | 2.88 | 2.47 | -0.03 (-0.38 to +0.10) |

| Round | 7 | 8 | 9 | 10 | 11 | 12 | Mean | Against before |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| before, 200 ms | 2.92 | 2.58 | 2.08 | 2.19 | 2.20 | 3.39 | 2.56 | |
| 150 ms | 2.86 | 2.45 | 2.23 | 2.16 | 2.28 | 3.42 | 2.57 | +0.01 (-0.13 to +0.15) |
| 200 ms, the new writer | 2.43 | 2.08 | 1.93 | 1.85 | 1.89 | 2.63 | 2.13 | -0.43 (-0.76 to -0.15) |

- **125 ms falls.** It cost more than before in five of six rounds.
- **150 ms is level.** Over the twelve rounds the difference is -0.01, with a standard error of 0.04, and it was lower in five
  of them. A difference of a few hundredths either way can't be seen this way.
- **200 ms would save** about 0.4 points and walk as roughly as before. To choose it, set `TICK_MS` to 200 and `STEP_MS` to
  400.
- The research expected 125 ms to cost half as much. It measured the mod's own code, and a swapped tile also costs the
  engine: 17 swaps a second before, 18 at 125 ms.

**The picture.** The first frame of both versions was read out of what the session sent to the terminal: 32 tiles, the same
pixels, 67 KB in place of 104. No `alt` text. The tests compare the tiles of ten scenes at the four cell sizes, and of two
scenes at three more, with the pixels the writer of before showed.

**Checks.** 22 lines were broken one at a time, and a test failed for 20. The other two still give a right PNG (another way to
cut a long repeat, and one length written by the general rule). Three more breaks in the block painter were caught too. The
beat's eight breaks ran again at 150 ms.

- `lookOf` needed no change: it reads the flyers, which hold their own beats now.
- `preview.test.tsx` makes its picture with the same writer, whose arguments changed, so one line of it changed.
- A blurred edge can only be seen in a real window. That is an owner step.

The sessions cost $0.0675 on Haiku 5.5, and one session before those was closed with its cost unread. The research's
own page keeps its estimate; this note has the live figures. The full gates ran once for the briefs 133, 120, 121 and 122
together; [122](../todo/122-small-corrections-in-the-session-pane.md) quotes them.
