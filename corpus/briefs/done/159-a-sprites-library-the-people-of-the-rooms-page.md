# Task 159: A sprites library, with the people of the Rooms page

**Depends on:** none.

**Builder:** Opus. A new library in the libraries repository, made of another repository's files, and every picture
must come out as it was.

**Before you start:** run `brief-board guide`, and read
[sprites-library-2026-12.md](../../wiki/sprites-library-2026-12.md) and the libraries repository's `CLAUDE.md` and
`docs/vendoring.md`.

## Context

Filed 2026-12-29 from [sprites-library-2026-12.md](../../wiki/sprites-library-2026-12.md).

The owner wants the pixel characters of brief-board's Rooms page in a shared library, so that the session-panel mod
and Oriel can use the same ones. The research compared the three sprite systems and chose the libraries repository.
The first version holds the people as they are today. Nothing is redrawn and no consumer is switched here:
brief-board's brief 58 does that.

The source is brief-board at commit `0ab435a`, folder `web/src/rooms/art/`:

| File there | What it is | Moves |
|---|---|---|
| `types.ts` | `Grid`, `Point`, `Palette`, `Frame`, `Placement`, `Facing`, `Pose`, `Look`, and `Drawing` | all but `Drawing`, which is an object of a room |
| `palette.ts` | 32 colours, each with a day and a night value | all |
| `body.ts`, `walk.ts`, `seated.ts` | the shared body and its 15 poses | all |
| `heads.ts`, `looking.ts`, `working.ts`, `builder.ts`, `cast/` | heads, the arms at work, the 15 looks | all |
| `compose.ts` | `stack`, `characterFrames`, `posesOf`, and `allFrames` | all but `allFrames`, which knows a room's shell |
| `checks.ts` | `checkPalette`, `checkFrame`, `checkCharacter` | all |
| the tests beside them | | with their files |
| the rest (`shell`, `room`, `lounge`, `objects`, `places`, `props`, `furniture`, `frames`) | the rooms | nothing |

## Decisions

All settled. None is open.

- **`packages/sprites/`, `@libraries/sprites`, version 1.0.0,** with one entry, `src/index.ts`, built to `sprites.js`.
  Its `describe` says that it runs anywhere: the bundle imports nothing, not `node:` and not React, so a browser, Node
  and a Claude Code mod can all load it. `provides` is empty.
- **It ships grids, not images.** A consumer makes its own PNG or paints a canvas. brief-board keeps its baker.
- **The whole palette moves,** with the colours that only the rooms use. brief-board's sheets must not change, and its
  rooms take the palette from the copy. Splitting it is a later version's question.
- **Nothing is redrawn and nothing is renamed.** A frame is still `<agent>/<pose>`, the body still looks to the right
  and stands at 16,29 in a 32x32 picture.
- **The proof is a fixture.** Before the files move, a script composes every look on every pose from brief-board's
  files and writes one sha256 per frame name. The library's test composes the same frames and compares. The fixture
  is a JSON file beside the test, and the script that made it is not kept.
- **Exports are what a consumer needs and nothing more:** the types, `PALETTE`, `POSES`, `STANDS_AT`, `CAST`, `stack`,
  `characterFrames`, `posesOf` and the three checks. If brief-board's files that stay import another name, export
  that too and say so in the outcome. The README lists the names, and `test/libraries.test.ts` holds the two equal.
- **The README is the contract:** what a look, a pose and a frame are, the sizes, how to add a look, the palette's
  rule (32 colours, a lit colour only where something glows) and what the consumer brings, which is a way to the
  screen.
- **The art is the estate's own,** drawn for brief-board, so it goes under the repository's licence with no notice of
  a third party.
- **Comments.** The library keeps doc comments on what it exports and drops the rest (its rule 8). A grid's rows are
  data and stay as they are.

## Files you OWN

- In the libraries repository: `packages/sprites/` (new), the main README's table, the lockfile if the workspace
  changes it, and `knip.config.js` or `scripts/conventions.json` only if the check asks for the new package.
- In my-personal-skills: this brief's outcome, `corpus/log.md`, `corpus/wiki/status.md` (one line), and
  [sprites-library-2026-12.md](../../wiki/sprites-library-2026-12.md) where what shipped differs from it.

## Files you must NOT touch

- The other packages, `ward/`, `scripts/vendor.mjs` and `scripts/build-library.mjs`.
- The brief-board checkout. Read it at `0ab435a`; change nothing there.
- Any other repository.

## Steps

1. In a scratch copy of brief-board at `0ab435a`, make the fixture: every look on every pose, one hash per frame.
2. Make the workspace as `docs/vendoring.md` says under "Add a library".
3. Copy the files of the table, fix their imports, and cut `Drawing` and `allFrames` out.
4. Write `src/index.ts`, the README and the changelog's first entry. Add the row to the main README.
5. Write the fixture test. Break one pixel of one look once, and see it fail.
6. `npm run build`, then read `dist/`: one `sprites.js` and its `.d.ts`, and no `import` line in the bundle.
7. `npm run check`. Write the bundle's size, raw and gzipped, into the outcome.

## Acceptance

- [x] The fixture test passes: every frame of the 15 characters is the one brief-board draws today.
- [x] `sprites.js` has no import, and loads in Node with `node -e "import('./sprites.js')"` from its folder.
- [x] The names in the README are the names the bundle exports.
- [x] The version is 1.0.0 in `package.json`, at the top of the changelog and in the main README's table.
- [x] `npm run check` in the libraries repository exits 0.

## Outcome (2026-12-29)

`sprites` 1.0.0 is in the libraries repository, the commit ending in `(brief 159)`. It holds the 15 characters on their 15 shared poses, with
two or three of their own at work, which makes 258 frames. No picture changed, no app was touched and nothing was vendored.

**The bundle** is `sprites.js`, 62,204 bytes raw and 11,558 gzipped (`gzip -9`), with `sprites.d.ts` beside it. Neither has an import.

**The proof.** A script composed every look on every pose from brief-board's files at `0ab435a` and wrote a sha256 of each frame's rows.
`src/frames.json` holds them, and `src/frames.test.ts` composes the same frames from the library and compares. It also holds the names, the
size of 32x32 and the anchor at 16,29. The script is not kept: a new look's hashes come from the failing test, as the README says under
"Adding a look".

**The one break.** One pixel in the front of the helper's hat turned from `n` to `m`. The helper's test failed and no other. Of its 17
frames the 13 that wear that side of the hat were wrong: `stand`, `toward1` to `toward4`, `asleep`, `sit`, `mug1`, `mug2`, `page1`, `page2`,
`work1` and `work2`. The four `away` frames stayed right.

**Two exports more than the decision lists: `BUILDER` and `CAPTURER`.** Files of brief-board that stay import those looks by name: its
sample script (`scripts/build-rooms-sample.mjs`) and `web/src/rooms/poses.test.ts`. Both are in `CAST` too.

**Small things that are not a plain copy:**

- What the dropped comments said about the slots, the walk, the stool and the looks is in the README, in its tables. The doc comments that
  spoke of the board, the sheet or a room now speak of any consumer.
- The moved tests lost their non-null assertions, which the lint there warns about. What they assert is the same.
- One test is new beside the fixture: every character passes the three checks. In brief-board the bake does that, and the bake stays there.
- The main README says four libraries now, and links the new README. Its table has the row.

**Tests.** All four test files failed before the source was there. 56 pass in the package.

**Acceptance.**

- The fixture test passes for all 15 characters.
- `sprites.js` has no import. `node -e "import('./sprites.js')"` from its folder exits 0.
- `test/libraries.test.ts` compares the README's names with the exports, and passes.
- The same test holds 1.0.0 in the three places.
- `npm run check` in the libraries repository exits 0, with 318 tests. `npm run build` exits 0.

**Not run:** whether Claude Code loads the bundle inside a mod. Task 162 begins with that. brief-board's sheets were not baked from the copy;
its brief 58 does that and compares the bytes.

Deploy step: none.
