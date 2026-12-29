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

- [ ] Every character in `CAST` has a gesture and at least two scenes of its own, and a test holds it.
- [ ] `brief-writer` and `code-finder` are in `CAST` with all 15 shared pictures.
- [ ] The fixture test of 1.0.0 passes unchanged, and `checkPalette` counts 32 colours.
- [ ] The outcome names what each redrawn scene was mistaken for.
- [ ] `npm run check` in the libraries repository exits 0.
