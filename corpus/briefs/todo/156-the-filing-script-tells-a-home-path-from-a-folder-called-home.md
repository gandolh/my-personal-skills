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
