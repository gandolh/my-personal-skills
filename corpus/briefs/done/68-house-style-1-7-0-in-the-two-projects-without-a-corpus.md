# Task 68: house-style 1.7.0 in the two projects without a corpus: libraries and uni-master's DWH project

**Depends on:** 67 (house-style 1.7.0 and its CHANGELOG note).

**Builder:** Sonnet: the same five steps every repo's own brief takes, in two repos that have no corpus to hold one.

**Before you start:** run `brief-board guide`.

## Context

[Task 67](../done/67-which-dependencies-run-install-scripts.md) made house-style 1.7.0: with `strict-allow-scripts=true`
in `.npmrc`, npm 11.19.1 runs a dependency's install script only when the root `package.json`'s `allowScripts`
approves it ([install-scripts-2026-12.md](../../wiki/install-scripts-2026-12.md)). On 2026-12-11 the owner chose to
roll it into every repo now. Each repo with a corpus got its own brief that day. Two of the 44 lockfiles sit in repos
with no corpus, so their brief lives here:

| Repo, folder | Install scripts on Linux | Approve | Deny | `.npmrc` | Scripts |
|---|---|---|---|---|---|
| libraries, root | none | none | none | present | `check`, `house-style:sync` |
| uni-master, `sem2/DWH/dwh-finance-project` | `cpu-features`, `esbuild`, `protobufjs`, `ssh2` | none | all four | missing | `build`, `test` |

Read on 2026-12-11 with `scripts/list-install-scripts.mjs` (macOS-only `fsevents` left out). `ssh2` and
`cpu-features` build optional native speed-ups; `ssh2` falls back to plain JavaScript without them.

uni-master has uncommitted work of the owner's elsewhere in the repo (2026-12-11). Stage and commit only this task's
files there.

## Files you own

- libraries: `.npmrc`, `package.json`, `vendor/house-style/` (through the sync only).
- uni-master: `sem2/DWH/dwh-finance-project/.npmrc` (new) and `sem2/DWH/dwh-finance-project/package.json`.
- Here: this brief's move to `done/` and the `log.md` entry.

## What to do

1. libraries: `npm run house-style:sync -- house-style-v1.7.0`, add `strict-allow-scripts=true` to `.npmrc`, then
   `npm ci --ignore-scripts`, `npm install-scripts ls` (expected: nothing), `npm install-scripts deny --all`, `npm ci`
   and `npm run check`. Commit in libraries.
2. The DWH project: create `.npmrc` with `strict-allow-scripts=true`, then `npm ci --ignore-scripts`,
   `npm install-scripts ls` (expected: the four above), `npm install-scripts deny --all`, `npm ci`, `npm run build` and
   `npm test`. If a test needs `ssh2`'s native part, approve `ssh2` and `cpu-features` and say why in the outcome.
   Commit in uni-master, only these two files.
3. Here: move this brief to `done/` with its outcome, add the `log.md` entry, commit.

## Acceptance

- [ ] Both folders have `strict-allow-scripts=true` in `.npmrc` and an `allowScripts` list in `package.json`.
- [ ] `npm ci` exits 0 in both with the setting on.
- [ ] libraries: `npm run check` passes and `vendor/house-style/` is at 1.7.0.
- [ ] The DWH project: `npm run build` and `npm test` pass as they did before.
- [ ] uni-master's commit holds only the two files; the owner's other changes there are untouched.

## Outcome (2026-12-11)

libraries: e289953. Its `vendor/house-style/` is at 1.7.0 and `.npmrc` has the setting. No dependency has an install
script, so npm writes no `allowScripts` list. `npm ci` and `npm run check` exit 0.

The DWH project: 39960f4 in uni-master, only its `.npmrc` and `package.json`. All four packages are denied and `npm ci` exits 0;
`testcontainers`, `ssh2` (its plain JavaScript) and `protobufjs` load. `npm run build` and `npm test` fail as they did
before the change: the folder has no `tsconfig.json` and no test files.

The same setting went into every repo with its own brief on the same day. Moving from 1.3.0 also brought in 1.5.0's rule
14, which caught three apps the 1.5.0 note had not listed as done: Satchel, Ward and the todo app in mini-projects. Each
now keeps its theme under its own key.
