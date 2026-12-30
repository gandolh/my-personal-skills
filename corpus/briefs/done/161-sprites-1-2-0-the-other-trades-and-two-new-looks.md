# Task 161: sprites 1.2.0, the other trades and two new looks

**The sample:** approved by the owner on 2026-12-30 as sprites 1.1.0 has it, with one change: the sketcher's "swatch"
scene is drawn again as a hand-held palette, because the round patch read as paint and not as a choice of colours.

**Depends on:** task 160.

**Builder:** Opus, one batch per commit.

**Before you start:** run `brief-board guide`, and read
[sprites-library-2026-12.md](../../wiki/sprites-library-2026-12.md), the outcome of task 160, and in brief-board's
corpus `wiki/rooms-art.md` ("How to add a gesture").

## Context

Filed 2026-12-29.

Task 160 drew three trades as a sample. This one draws the rest, in the same way and by the same rules, once the owner
has seen the sample and said yes. What the owner changed in the sample holds for every scene here.

The skills library also has two agents that the cast lacks, `brief-writer` and `code-finder`. They get a look, the 15
pictures everybody has, a gesture and their scenes.

## Decisions

All settled. The owner's answer to the sample changed one: which old frame may change, under the palette's point below.

- **The scenes.** Each is two or three pictures, with the rules of task 160: under two seconds, the first picture
  shows the job alone, nothing states a result, the thing of its own is inside the character's picture.

  | Batch | Character | Its own thing | Scenes |
  |---|---|---|---|
  | 1 | brief-builder | folding rule | measures the object with the rule; reads a sheet and nods |
  | 1 | controller | pocket watch | a hand at the headset, talking; looks at the watch |
  | 1 | brief-auditor | clipboard | looks from the list to the object and back; taps the pen on the board |
  | 1 | owner-steps | long list | counts on its fingers; rolls the list up |
  | 1 | screen-capturer | camera on a tripod | bends to the viewfinder; turns the lens |
  | 2 | design-director | two swatch cards | holds two cards side by side; steps back with a hand on the chin |
  | 2 | design-judge | two small frames | lifts one frame, then the other; turns both face down |
  | 2 | design-critic | two photographs | holds two photographs side by side; writes in a notebook |
  | 2 | comment-sicko | dustpan | blows the crumbs away; sweeps them into the pan |
  | 3 | impeccable-asset-producer | scissors | mixes a colour on the palette; cuts a shape out and holds it up |
  | 3 | impeccable-documenter | tape measure | measures the object and notes it; blots the page |
  | 3 | impeccable-finish-reviewer | white gloves | holds a finger up to the light; nudges the object straight |
  | 3 | impeccable-manual-edit-applier | ink bottle | dips the pen; blots the mark and blows on it |
  | 4 | brief-writer (new) | small typewriter on a stand | gesture: types. Scenes: pulls the sheet out and reads it; crumples a sheet |
  | 4 | code-finder (new) | torch, ball of string | gesture: sweeps the torch. Scenes: follows the string hand over hand; plants a small flag |

- **The two new looks.** The writer: a waistcoat and a pencil behind the ear. The finder: a head lamp and a coat with
  the collar up. Both must be told from the other 17 at three pixels to an art pixel by the outline of head and thing.
  The auditor already has a visor, the documenter a book and the applier a pen, so none of those.
- **The scenes are the controller's picks,** as the twelve gestures of brief-board's brief 43 were. The owner may swap
  any.
- **One thing keeps one shape** in the hand, at work and in a scene.
- **The palette stays at 32 colours,** and no old frame changes but one: the sketcher's "swatch" scene of 1.1.0, which is
  drawn again as a hand-held palette. The asset producer also mixes a colour on a palette (batch 3), and the two must
  still be told apart at three pixels to an art pixel: by the easel beside the sketcher, or by another first scene
  for the asset producer, whichever reads better. The outcome says which.
- **Version 1.2.0,** one commit per batch and one for the version, the README and the changelog.

## Files you OWN

- In the libraries repository: `packages/sprites/`, the main README's table and the lockfile if it changes.
- In my-personal-skills: this brief's outcome, `corpus/log.md`, `corpus/wiki/status.md` (one line).

## Files you must NOT touch

- The other packages, `ward/`, the repository's build and vendor scripts.
- brief-board, Oriel and the mod.

## Steps

1. The owner said yes to the sample on 2026-12-30, with the one change in the Decisions. Draw that scene again first,
   as a commit of its own.
2. Batches 1 to 3. After each, make the page of task 160 and look at every new scene at three pixels to an art pixel,
   by day and by night.
3. Batch 4: the two looks with their 15 pictures, then their gesture and scenes.
4. Add both names to `characterOf`. Test that every character in `CAST` has a gesture and at least two scenes.
5. README, changelog, version, `npm run check`.

## Acceptance

- [x] Every character in `CAST` has a gesture and at least two scenes of its own, and a test holds it.
- [x] `brief-writer` and `code-finder` are in `CAST` with all 15 shared pictures.
- [x] The fixture test of 1.0.0 passes unchanged, and `checkPalette` counts 32 colours.
- [x] The outcome names what each redrawn scene was mistaken for.
- [x] `npm run check` in the libraries repository exits 0.

## Outcome (2026-12-30)

`sprites` 1.2.0 is built in the libraries repository, in six commits ending in `(brief 161)`: the sketcher's scene, one for each batch, and one for
the version, the README and the changelog. No app was touched and nothing was vendored.

**What the library has now:**

- 18 characters, each with a gesture and at least two scenes of its trade. `sceneFrames` gives 185 pictures, 110 before.
- The names of the scenes, in the order of the tables above: `measure`, `nod`; `talk`, `watch`; `compare`, `drum`; `count`, `roll`; `focus`, `lens`;
  `match`, `appraise`; `weigh`, `turn`; `photos`, `note`; `blow`, `sweep`; `mix`, `cut`; `tape`, `blot`; `inspect`, `straighten`; `dip`, `dry`;
  `proof`, `crumple`; `trace`, `flag`. The library's README says what each one shows.
- `brief-writer` and `code-finder` stand at the end of `CAST`, so a sheet made from the whole of `CAST` gets two more rows. `characterOf` needed no
  new line, because it looks a name up in `CAST`. A test holds both names.
- The bundle is 124,851 bytes raw and about 22 KB gzipped (83,827 and 15,132 before).
- All new pictures are 32 wide. A thing that stands on the floor (tripod, typewriter, ink bottle) is on the right, with the figure up to five pixels
  left of the floor point, as the sketcher at the easel was.

**The two palettes are told apart by the easel.** The sketcher stands beside it with a light, kidney-shaped palette. The asset producer has no easel,
a smaller palette of dark wood, and its apron. No other first scene was needed.

**What each scene was mistaken for before it was drawn again.** Judged at three pixels to an art pixel, by day and by night, by the builder
alone, who had drawn them and saw their names. Somebody who doesn't know the names may read one differently.

| Scene | Drawings | Mistaken for |
|---|---|---|
| `swatch` | 3 | a guitar: a brown body with a round hole, and the brush was its neck |
| `measure` | 4 | a stack of dominoes. Two drawings were cut off by the frame |
| `nod` | 5 | a jumper with a house on it, a bib, and the letter G in the plan on the sheet |
| `talk` | 2 | a smile, because the open mouth touched the eyes |
| `watch` | 3 | a stopwatch, then a small bottle. The chain wasn't seen |
| `compare` | 2 | a pistol or a pipe, which was the pencil held level |
| `drum` | 4 | writing, then a belt with a buckle |
| `count` | 4 | antlers, a policeman's stop sign, a rude gesture |
| `roll` | 3 | a printer, then a camera: the end of the roll was a lens |
| `focus` | 1 | nothing |
| `lens` | 3 | a hand that floats, then somebody who leans on the camera |
| `match` | 2 | an open book |
| `appraise`, `mix`, `dip` | 1 | nothing |
| `weigh`, `turn` | 2 | nothing by day. By night the picture in the frame glowed like a screen |
| `photos` | 3 | two phones, because their colours glowed at night |
| `note` | 2 | somebody who eats, with a book in the other hand |
| `blow` | 3 | smoke, then a sneeze |
| `sweep` | 2 | skis and their poles |
| `cut` | 3 | a green book, then an equals sign, which was the shut scissors |
| `tape` | 3 | a flute with a lollipop, then a first-aid box |
| `blot` | 9 | a loaf, a scarf, a bowl, a burger, a sailor's collar. It read once the book was held out beside the body |
| `inspect` | 3 | a rude gesture, then a firework by night |
| `straighten` | 4 | a sleepwalker, a hug, karate. It was both hands, and is one finger now |
| `dry` | 3 | a stamp, then a box |
| the writer's look and gesture | 4 | the pencil was a trumpet, the typewriter a cash register with a taxi's stripe |
| `proof` | 1 | nothing |
| `crumple` | 2 | a die, which was the ball of paper |
| the finder's look and gesture | 3 | nothing, but the beam was short |
| `trace` | 4 | a golf ball and a wand: the string was one pixel thick and ran straight |
| `flag` | 3 | a spear, then a mallet |

**Still weak: `drum` and `straighten`.** `drum` can be taken for writing, because the difference is only how the pencil moves. `straighten` shows a
nudge but not what is nudged, since the object belongs to the project and isn't in the picture.

**Tried in brief-board, in a scratch copy** with 1.2.0 vendored by the script:

- Its test that no object hides a body at work passes for everybody, the two new ones too. The first drawing of their gestures failed it by one to
  three pixels, in the column that its `rooms-art.md` warns of.
- The first sheets come to 43.6 KB each with the three characters it doesn't have yet, against its limit of 45.
- The 185 scene pictures pack into about 18 KB, against the 30 KB of its brief 59.
- Two of its tests fail as expected until its briefs are built: a gesture's times for the new names, and the count of 14 desks.

**Tests.** `scenes.test.ts` holds that everybody has a gesture and two scenes of its trade or more, the two new names in `characterOf`, and the sha256
of the 77 pictures that are new or drawn again.

**Acceptance.**

- [x] Every character in `CAST` has a gesture and at least two scenes of its own: `scenes.test.ts`, for all 18.
- [x] `brief-writer` and `code-finder` are in `CAST` with all 15 shared pictures, by their hashes in `frames.json`.
- [x] `frames.test.ts` is unchanged and passes. The 275 hashes of 1.1.0 are the same, with 34 new lines for the two looks. `checkPalette` finds
  nothing, and the palette has 32 colours.
- [x] What each redrawn scene was mistaken for is in the table.
- [x] `npm run check` in the libraries repository exits 0. `npm run build` exits 0.

Every new scene was looked at on the page of task 160, opened offline in a headless Chromium, by day and by night. The owner has not seen them.

Deploy step: none.
