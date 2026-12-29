# Task 160: sprites 1.1.0, scenes, three trades and a page to look at

**Depends on:** task 159.

**Builder:** Opus. New pictures of pixel people, which read wrong more often than right at the first try.

**Before you start:** run `brief-board guide`, and read
[sprites-library-2026-12.md](../../wiki/sprites-library-2026-12.md). In brief-board's corpus read `wiki/rooms-art.md`
("How to add a gesture") and `wiki/research-rooms-trades-and-ways.md` ("The trades").

## Context

Filed 2026-12-29.

The owner, the same day: "each of them should have the stereotypical gestures for their role. A generic subagent
should have some basic transitions like thinking, working on it's stuff, waitting for something". The examples were a
designer "working on a canvas or on his laptop", "painting, choosing colors", and a researcher who should "draw on
whiteboard, erase, think".

In 1.0.0 a character has one gesture of two or three pictures, and its times live in brief-board's page. This version
gives the library the words for more: a scene, a repertoire and a list of states. It draws three trades as a sample,
and makes one page that plays every scene. The owner looks at that page before the other trades are drawn (task 161).

## Decisions

All settled. None is open.

- **A scene** is a name and a few pictures with their times: `{ name, steps: [pose, ms][] }`. It has three pictures at
  most and moves for under two seconds. Its first picture shows the job alone, because that one stays when nothing
  moves.
- **A repertoire** is a character's scenes. Today's gesture becomes each character's scene `gesture`, with the times
  that brief-board's `WORK` table holds at commit `0ab435a`. Its pictures keep the names `work1` to `work3`.
- **Three scenes that everybody has,** drawn once on the shared body: `think`, a hand at the chin and a look up;
  `ask`, a raised hand; `cheer`, both arms up. The feet stay on the floor row in all three, which the check holds.
- **The sample is three trades:**

  | Character | Its own thing | Scenes |
  |---|---|---|
  | design-sketcher | an easel with a canvas | `paint`: broad strokes at the easel. `swatch`: holds a fan of colours against the canvas |
  | researcher (a new look) | a whiteboard on a stand, a marker | `draw`: boxes and arrows. `erase`: rubs a part out. `ponder`: steps back, the marker at the chin |
  | helper | a tablet | `tap`: taps on the tablet. `scratch`: scratches its head |

- **The researcher's look:** rolled sleeves, glasses pushed up into the hair, a marker in the hand. At three pixels to
  an art pixel it must be told from the critic, who has round glasses on the nose, and from the sketcher, whose bun
  has a pencil in it. The outline decides, before the colours.
- **A thing of its own is inside the character's own picture.** The body stands in the middle 16 of 32 columns, so 8
  are free on each side. An easel seen from the side fits. If the whiteboard doesn't, even at an angle, that scene's
  pictures may be wider, with the floor point where it is. Say which in the outcome.
- **Nothing drawn states a result:** no tick, no cross, no number, no letter. A board shows boxes and lines.
- **The palette stays at 32 colours.** No colour is added or changed.
- **`Activity`** is one list of states for every screen: idle, think, work, ask, wait, done, fail, sleep. A doc
  comment says that a screen maps what it knows to these and leaves out what it can't know. `think`, `ask` and `cheer`
  are the scenes for think, ask and done.
- **`characterOf(type)`** gives the look for an agent's type: its own name where the cast has it, `researcher` for
  `Explore` and `researcher`, and `helper` for anything else.
- **A page that plays every scene.** `npm run sheet -w @libraries/sprites` writes one HTML file into the folder it is
  given. The file has every character with every scene, at 3 and at 6 pixels to an art pixel, by day and by night,
  with a button that pauses. It needs no network and no font of its own, and it holds no name of a person or a
  machine. It is not part of a vendored copy.
- **The owner's yes.** The session that takes this task back puts that page on the design board and asks. The builder
  doesn't. Task 161 waits for the answer, and brief-board's brief 59 too.
- **Version 1.1.0.** Every name added goes into the README and the changelog.

## Files you OWN

- In the libraries repository: `packages/sprites/`, the main README's table and the lockfile if it changes.
- In my-personal-skills: this brief's outcome, `corpus/log.md`, `corpus/wiki/status.md` (one line).

## Files you must NOT touch

- The other packages, `ward/`, the repository's build and vendor scripts.
- brief-board, Oriel and the mod. No consumer is switched here.

## Steps

1. Add the types, `Activity` and `characterOf`, with tests.
2. Move the times of today's gestures in as each character's `gesture`. Test that all 15 have one.
3. Draw `think`, `ask` and `cheer` on the shared body. Compose them for all looks and run the checks.
4. Draw the researcher's look, then the sample's scenes, one character at a time.
5. Write the script of the page. Open the file from the disk and look at every scene at three pixels to an art pixel,
   by day and by night, before anything larger. Draw again whatever can't be named without its label.
6. Keep the fixture test of 1.0.0 passing: no old frame may change.
7. README, changelog, version, `npm run check`.

## Acceptance

- [x] Every look has `think`, `ask` and `cheer`, and a test holds it.
- [x] The three sample characters have the scenes of the table, and the researcher is in `CAST`.
- [x] The fixture test of 1.0.0 passes unchanged.
- [x] `checkPalette` still counts 32 colours.
- [x] The page opens from the disk with no request to a network, plays every scene and stops on the button.
- [x] The outcome names, for each new scene, what it was mistaken for before it was drawn again, if anything.
- [x] `npm run check` in the libraries repository exits 0.

## Outcome (2026-12-29)

`sprites` 1.1.0 is built in the libraries repository, the commit ending in `(brief 160)`. No app was touched and nothing was vendored. The
look at the page is still to be asked for, and task 161 waits for it.

**What the library has now:**

- `repertoireOf(look)` gives a character's scenes and `sceneFrames(look, STANDS_AT)` their 110 pictures. `POSES` and `characterFrames` give
  the same frames as in 1.0.0, so brief-board's first sheet can stay as it is and the scenes go on a second one.
- The times of the 15 gestures are those of the `WORK` table at `0ab435a`. A script compared all 15.
- `characterOf`, `Activity`, `Scene`, `Step` and `Repertoire`. `Look` has two optional fields more, and `Facing` a fourth value, `up`, for the
  head that looks up.
- `npm run sheet -w @libraries/sprites -- <folder>` writes `sprites.html`.
- The bundle is 83,827 bytes raw and 15,132 gzipped (62,204 and 11,558 before).

**The whiteboard doesn't fit in 32 columns,** also at an angle, so the pictures of `draw`, `erase` and `ponder` are 44 wide. The extra columns
are on the right and the floor point stays at 16,29. The easel fits in 32, with the sketcher three pixels to the left of the floor point.

**What each scene was mistaken for before it was drawn again.** Judged without its label, at three pixels to an art pixel and larger. The
builder judged them, nobody else.

| Scene | Drawings | Mistaken for |
|---|---|---|
| `think` | 2 | a cough or a yawn: the fist covered an eye |
| `ask`, `cheer` | 1 | nothing |
| `paint` | 4 | nothing else, but the brush hid the picture, and the frame cut off the canvas and the brush |
| `swatch` | 4 | a peacock or a hand fan. One of the four was a fault of the drawing script, one was cut off by the frame |
| `draw` | 5 | the letters G and 9, which were the outlined boxes. The arrow was a T, a squiggle, the letter y and a plus sign |
| `erase` | 5 | a hand that touches the board, then a brush or a broom, when the eraser came loose from the hand |
| `ponder` | 5 | a lollipop or a microphone, a belly, somebody drinking, a phone |
| `tap` | 2 | the tablet was a window, a solar panel or a calculator |
| `scratch` | 2 | nothing, perhaps a salute. Only the tablet was drawn again |
| the researcher's look | 3 | the glasses were cat's ears, then a box or a cook's cap. The marker was a bottle |

**Still weak: `swatch`.** The fan is seven pixels long, because the canvas leaves no more room, and at three pixels it can be a ball or a round
patch of paint on the canvas. In `draw` the marker covers most of the arrow, which is seen whole only in `ponder`.

**Not in the decisions:** the researcher has a gesture of its own, `work1` and `work2`, writing on a sheet. The table names only its three scenes,
but task 161 asks that every character in `CAST` has a gesture. `researcher` stands at the end of `CAST`, so a sheet made from the whole of
`CAST` gets one more row.

**Tests.** `scenes.test.ts` was written first and failed. It holds the names of each repertoire, a picture for every step, the limits of time and
of three pictures, the floor row and the height, the width of 44, and a sha256 of each scene's picture in `scenes.json`. The check on the height
failed once on real art: the researcher was two pixels shorter from behind.

**Acceptance.**

- [x] Every look has `think`, `ask` and `cheer`: `scenes.test.ts`, for all 16.
- [x] The three sample characters have the scenes of the table, and the researcher is in `CAST`: the same file.
- [x] `frames.test.ts` is unchanged and passes. The 258 hashes of 1.0.0 are the same, with 17 new lines for the researcher.
- [x] The palette has 32 colours, and `checkPalette` finds nothing.
- [x] The page was opened from the disk in a headless Chromium that was offline. It asked for its own file and nothing else. All 284 pictures
  moved, and after a press on the button they were the same a second later.
- [x] What each scene was mistaken for is in the table.
- [x] `npm run check` in the libraries repository exits 0. `npm run build` exits 0.

Deploy step: none.
