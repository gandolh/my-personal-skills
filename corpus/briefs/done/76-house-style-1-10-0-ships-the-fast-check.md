# Task 76: house-style 1.10.0 ships the fast check

**Depends on:** none.

**Builder:** Sonnet: one script moved into the harness, its test and the changelog.

**Before you start:** run `brief-board guide`.

## Context

`npm run check:fast`, the typecheck followed by ESLint on the changed files, is what the Stop hook runs. Each repo
calls its own `scripts/check-fast.mjs` for the ESLint half (`tools/check-fast.mjs` in imbatranim-apps). On
2026-12-21 there were 23 copies in two shared forms and three of a repo's own:

| Form | Copies | What it does |
|---|---|---|
| without `--relative` | 15 | ESLint on the JS and TS files that `git diff --name-only HEAD` and the untracked files name |
| with `--relative` | 5 | the same, with `git diff --relative`, so it also works from a folder inside the repo |
| a repo's own | 3 | imbatranimOS adds a turbo typecheck, presentation-sites picks workspaces, Lectern skips `vendor/` |

The `--relative` form does what the other shared form does at a repo's root, and it also works from a sub-folder.
House-style already ships the full gate's runner, `bin/check.mjs` (since 1.4.0), but 18 repos still call their own
copy of an older runner. 1.4.0's upgrade steps said to switch, and the later syncs skipped that step. See
`corpus/wiki/shared-libraries-2026-12-21.md`.

## Decisions

All settled. None is open.

- **Version 1.10.0**, with the local tag `house-style-v1.10.0`. No rule, preset, pin or `houseStyle()` default
  changes, so a sync adds no findings.
- **`bin/check-fast.mjs`** (new) is the `--relative` form: the changed files from `git diff --name-only --relative HEAD` plus `git ls-files --others --exclude-standard`, kept
  when they end in `.js`, `.jsx`, `.ts`, `.tsx` or their `c`/`m` variants and still exist, then
  `npx eslint --no-warn-ignored <files>`, with `shell` on Windows only. Exit 0 with no files; otherwise ESLint's
  exit code. Copy it from wzd_auth's or the libraries repository's `scripts/check-fast.mjs`, which are that form,
  and keep its behaviour as it is.
- **No typecheck inside it.** The repo's `check:fast` keeps `npm run typecheck && ` in front, as every shared form
  has it today, because each repo's typecheck differs.
- **The upgrade note asks for both switches**, as steps a sync brief carries out:
  1. `npm run house-style:sync -- house-style-v1.10.0`.
  2. `check` calls `node vendor/house-style/bin/check.mjs` with the repo's own steps, and the repo's own
     `scripts/check.mjs` goes (1.4.0's steps 2 and 3, which most repos skipped).
  3. `check:fast` is `npm run typecheck && node vendor/house-style/bin/check-fast.mjs`, and the repo's own
     `scripts/check-fast.mjs` goes, when it is one of the two shared forms. A repo whose copy does more (imbatranimOS,
     presentation-sites, Lectern) keeps its own.
  4. knip: a repo whose `entry` lists `scripts/*.{js,mjs,ts}` only to keep `check-fast.mjs` used can drop that
     line when the folder has nothing else.
  5. `npm run check`, then `npm run check:fast` with one file changed.
- **The rollout is one brief per repo**, filed with this one on the owner's word (2026-12-21): almanac 27, atrium 50,
  brief-board 37, comercial-website 56, gazette 30, lantern 36, newspapper 36, orangery 09, satchel 23, shelfmark 37,
  3D-sandbox 40, game-engine 71, imbatranim-apps 27, imbatranimOS 179, just-a-bot 30, wicket 32, wzd_auth 16,
  gatehouse 22, and 77 here for the libraries repository. Each depends on this brief. Oriel, presentation-sites and
  Lectern are left out: two have work in flight, and Lectern's fast check is its own.
- **The docs follow:** `house-style/README.md`'s table gains the row, and the `check:fast` lines in the README,
  `skills/house-style/SKILL.md` and `skills/house-style/references/adoption.md` name the vendored script.

## Files you OWN

- `house-style/bin/check-fast.mjs` (new), `house-style/test/check-fast.test.mjs` (new)
- `house-style/package.json` (the version), `house-style/CHANGELOG.md`, `house-style/README.md`
- `skills/house-style/SKILL.md` and `skills/house-style/references/adoption.md` (the `check:fast` lines)
- The plugin's version where a skill change bumps it, `docs/history.md`, `corpus/wiki/status.md`, `corpus/log.md`

## Files you must NOT touch

- The rules, the presets, the other scripts in `bin/`, any other repo

## What to do

1. Add `bin/check-fast.mjs` and a test beside `check.test.mjs`'s: a scratch git repo with one changed `.ts`, one
   untracked `.mjs`, one deleted file and one `.md`. The script lints exactly the first two, and with no changed
   code it exits 0 without starting ESLint. A second case runs it from a sub-folder and lints that folder's files.
2. The version, the changelog entry with the upgrade note above, the README row and the docs lines.
3. `npm test` and the lint in `house-style/`, then `bash corpus/lint.sh`.
4. The tag.

## Acceptance

- [ ] `house-style/bin/check-fast.mjs` exists, and its test passes with the four cases above.
- [ ] `house-style/package.json` says `1.10.0`, and `CHANGELOG.md`'s top entry is `## 1.10.0` with the five upgrade
      steps.
- [ ] `grep -rn "scripts/check-fast.mjs" house-style/README.md skills/house-style` finds only lines that say a repo
      with a copy of its own keeps it.
- [ ] `bash corpus/lint.sh` is clean.

## Owner steps

- None: each repo takes it through its own switch brief, and nothing deploys.

## Owner decisions

- Asked 2026-12-21 (owner): see if shared code can become libraries; then "write all the briefs", so the rollout
  is filed now rather than left to the next sync. No user sees a change.

## Outcome (2026-12-21)

Built in `8cfc8f9`: `house-style/bin/check-fast.mjs` (the `--relative` form, copied as it was), four tests in
`test/check-fast.test.mjs` (changed + untracked code files, nothing for a deleted file or a `.md`; exit 0 with no ESLint
start; ESLint's exit code passed on; a run from a sub-folder), version 1.10.0 with the changelog's five switch steps, the
README row, the skill's and adoption reference's `check:fast` lines, plugin v0.96.0, tag `house-style-v1.10.0` (local).
One addition the brief didn't list: `bin/sync.mjs` gained a description line for the new file, because `sync.test.mjs`
requires one for every shipped file. Tests 272 before, 276 after. The adoption reference no longer carries the script's
source, only what it does.
