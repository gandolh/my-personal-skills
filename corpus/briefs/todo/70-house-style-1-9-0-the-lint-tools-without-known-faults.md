# Task 70: house-style 1.9.0, the lint tools without known faults

**Depends on:** Task 69, which makes house-style 1.8.0.

**Builder:** Sonnet: two pins and the checks around them.

**Before you start:** run `brief-board guide`.

## Context

Every repo takes its ESLint from house-style, and the pinned version brings two packages with known faults. They show up as 8 to 10 findings in each repo's `npm audit`, a third of everything the audit of 2026-12-12 found. Moving the two pins here clears them everywhere with the next sync.

None of them is a hole in an app. `minimatch` can be slowed down by a crafted file pattern, and the patterns are our own. `cross-spawn` (critical) is about Windows command lines, and the lint runs on Linux. They matter because they bury the findings that count.

## What changes

| Package | Now | To | Brings |
|---|---|---|---|
| `eslint` | 10.9.1 | 10.17.0 | `minimatch` 11.0.12, `file-entry-cache` 11 |
| `typescript-eslint` | 8.72.2 | 8.75.0 | `minimatch` 11.0.12 |
| `cross-spawn` (in the lockfile) | 7.0.6 | 7.1.2 | nothing |

`npm audit` in `house-style/` reports 10 findings today (1 critical, 9 moderate) and 0 after, tested on a copy of the lockfile only.

## Decisions

All settled. None is open.

- **Version 1.9.0**, with the local tag `house-style-v1.9.0`. The rules, the presets and `houseStyle()`'s defaults stay as they are.
- **Prettier, knip, dependency-cruiser and TypeScript stay.** Nothing is reported against them.
- **No rollout brief.** Each repo's own brief of 2026-12-12 ("Security updates: ...") syncs 1.9.0 as its first step. A repo can skip 1.8.0: the sync carries both changelog notes.

## Files you OWN

- `house-style/package.json`, its lockfile, `house-style/README.md` (the pins table and the TypeScript line under it), `house-style/CHANGELOG.md`
- `house-style/test/sync.test.mjs` (the demo repo's pin)
- `skills/house-style/references/adoption.md` (the same table)
- The library's version in its places, `docs/history.md`, `corpus/wiki/status.md`, `corpus/log.md`

## Files you must NOT touch

- The rules, the checkers in `bin/`, any other repo

## What to do

1. Read the release notes from ESLint 10.10 to 10.17 and typescript-eslint 8.73 to 8.75. List in the changelog any rule of ours that reports more than it did.
2. Change the pins, then `npm install`, `npm update minimatch cross-spawn`, `npm audit`.
3. Run the new lint over five repos without changing them: newspapper, atrium, imbatranimOS, game-engine and 3D-sandbox. Copy each to a scratch folder, sync there and run `npm run lint`. The changelog's upgrade note says what each one would have to fix.
4. The changelog, with the upgrade steps: sync, set the two pins, `npm install`, `npm update minimatch cross-spawn`, `npm run check`.
5. The version and the tag.

## Acceptance

- `npm audit` in `house-style/` reports 0, and its tests pass.
- Step 3's five repos are listed with their count of new lint findings, zero included.
- `grep -rn '10\.9\.1\|8\.72\.2' house-style skills` finds only the changelog's history.
- `bash corpus/lint.sh` is clean.
