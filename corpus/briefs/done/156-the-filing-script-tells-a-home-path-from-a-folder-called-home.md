# Task 156: The script that files drafts tells a home path from a folder called home

**Depends on:** 152, only for the version.

**Builder:** Sonnet: one pattern, given here, with its test lines.

**Before you start:** run `brief-board guide`.

Filed 2026-12-27 from this repo's open todos, which the owner had read and asked to be built: stored data stays as it
is, and nothing a person sees changes without an approved drawing. The code was read again before filing. Line numbers
are from that day.

## Context

The script that files a sweep's drafts refuses a draft with a home path in it, and then files none of that repo's
drafts. It refuses two kinds of harmless path and lets a few real home paths through.

The pattern is `HOME_PATH` in `skills/improve/scripts/file-drafts.mjs:18-19`. Tried on 33 invented paths with a script
outside the repo:

- **Refused and harmless:** a folder called `home` straight under a folder with one letter (`/a`), and a source file
  in a folder called `home` deeper on a mounted drive (under `/mnt/app/src`).
- **Real and let through:** a home folder in an address that starts with `sftp://`, `ssh://` or `vscode-remote://`,
  one under `/var`, a person's folder under `/run/media`, a long flag with no space before the path, and a Windows
  path with doubled backslashes.

The script's header says "on a mounted drive" (lines 6-8), which is more than the pattern does.

## Decisions

All settled. None is open.

- **The pattern becomes this one,** which gets all 33 right:

  ```js
  const HOME_PATH = new RegExp(
    [
      String.raw`(?<![\w.\-/])(?:-[A-Za-z]+)?(?:(?:file|sftp|ssh|vscode-remote):\/\/[\w.\-+@:%]*)?`,
      String.raw`(?:(?:\/(?:mnt|cygdrive|Volumes)\/[\w.\-]+|\/var)?\/(?:home|Users)\/|\/[a-z]\/Users\/|\/run\/media\/[\w.\-]+\/|~\/|\$\{?HOME\b|[A-Za-z]:\\{1,2}Users\\)`,
    ].join(""),
  );
  ```

- **On a mounted drive only the drive's own top folder counts:** `/mnt/c/Users/`, and not a `home` deeper down.
- **One letter in front counts only before `Users`,** the way a Unix shell on Windows writes a drive.
- **`/media/` alone passes,** because containers mount their data there and such a path names nobody. A folder under
  `/run/media` is named after a person.
- **The header says what is refused in the same words as the tests,** the two kinds that pass included.
- **`scripts/verify-brief.mjs` keeps its own three patterns:** they look at a diff and not at a draft.
- **A patch version of the plugin, and no paid eval:** the skill's text and description don't change.

## Files you OWN

- `skills/improve/scripts/file-drafts.mjs` (the pattern and the header), `skills/improve/scripts/file-drafts.test.mjs`
- the places that carry the plugin's version, as `npm run check` lists them

## Files you must NOT touch

- `skills/improve/SKILL.md`, `skills/improve/references/sweep.md`, `scripts/verify-brief.mjs`

## What to do

1. Add the new lines to the three tests of the home path, built from parts as the lines there are, and see seven
   refusals and two passes fail.
2. Change the pattern and the header.

## Acceptance

- The three tests that are there today pass with their old lines unchanged.
- The outcome has the output of step 1.
- A dry run over a drafts file that names a source file in a folder called `home` under `/mnt/app/src` files it. One
  with a home folder behind `sftp://` is refused, and the message names its line.
- `npm run check` exits 0.

## Outcome (2026-12-27)

v0.106.10, a patch. The pattern is the brief's, character for character, and the header names what is refused and what passes.

**The new lines on the old pattern.** They stand in two tests of their own beside the three that are there, which didn't change. Each
new test lists every path that comes out wrong, where the loops of the old ones stop at the first. The end of each home path is cut here,
because the repo's own check refuses one in a changed file:

```
✖ a home path in another address, on another system's drive or behind a long flag is refused too
  + 'sftp://pi@shelf.example:22/home/...'
  + 'ssh://shelf.example/home/...'
  + 'vscode-remote://wsl+quince/home/...'
  + '/var/home/...'
  + '/run/media/ana/stick/kettle'
  + '-isystem/home/...'
  + 'C:\\Users\\...'
  + 'file:///var/home/...'
✖ a folder called home under a short folder or deeper on a mounted drive is no home path
  + '/a/home/kettle'
  + '/mnt/app/src/home/Feed.tsx'
```

These are the brief's seven forms and its two harmless paths, and one more line for `/var`, behind `file://`. The brief doesn't list its 33
paths, so the tests hold 33 of their own: 23 refused and 10 that pass. With the new pattern all are right.

**Dry runs** over a scratch repo:

- A draft that names `/mnt/app/src/home/Feed.tsx` would be filed, exit 0. The old script refused it.
- One with a home folder behind `sftp://` is refused, exit 1, also with `--write`. The message is `kettle-keeps-its-count: a home path, line 9:` and
  the line itself.

`npm run check:fast` exits 0. The full `npm run check` runs once for tasks 154, 155, 156 and 152 together, after the last of them; the
outcome of task 152 has its result. Owner step: update the plugin.
