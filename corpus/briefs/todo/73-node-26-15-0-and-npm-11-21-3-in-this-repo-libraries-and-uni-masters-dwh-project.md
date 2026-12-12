# Task 73: Node 26.15.0 and npm 11.21.3 in this repo, libraries and uni-master's DWH project

**Depends on:** Task 72 (their security updates). Both change the same files, so build that one first.

**Builder:** Sonnet: version numbers, and the checks that prove them.

**Before you start:** run `brief-board guide`.

## Context

Every repo in the estate got a brief to move from Node 24 to Node 26.15.0 on 2026-12-12. This one covers the skill library and the two projects that keep no corpus: libraries, and the DWH homework in uni-master.

Node 26 has been the version with long-term support since 2026-10-28. Node 24 gets security fixes only, until April 2028. 26.15.0 brings npm 11.21.3, so npm needs no step of its own.

## What changes

| Repo | Where | What | Now | To |
|---|---|---|---|---|
| this one | `.nvmrc` | the repo's Node | no file | 26.15.0 |
| this one | `house-style/package.json` | `@types/node` | 24.19.1 | 26.6.12 |
| libraries | `.nvmrc` | the repo's Node | no file | 26.15.0 |
| libraries | `package.json` | `engines.node`, `engines.npm` | `>=24`, not set | `>=26`, `>=11.21.3` |
| libraries | `package.json` | `@types/node` | 24.19.1 | 26.6.12 |
| libraries | `README.md` | what it asks for | Node 24 or newer | Node 26 or newer |
| uni-master | `sem2/DWH/dwh-finance-project/.nvmrc` | the project's Node | no file | 26.15.0 |
| uni-master | `sem2/DWH/dwh-finance-project/package.json` | `@types/node` | `^25.6.2` | 26.6.12 |

## What was tried

On 2026-12-12 libraries, with the lockfile Task 72 will leave, ran on Node 26.15.0 in a container. `npm ci`, the typecheck and the build passed. 94 tests failed in `packages/theme/src/boot.test.ts`, `packages/theme/src/store.test.ts`, all because Node 26 has its own `localStorage` and it hides the one the test page sets up. The `execArgv` line below is the cure.

This repo and the DWH project have not run on Node 26 yet.

## Decisions

All settled. None is open.

- **house-style keeps its `engines` range.** It already allows 26, and the repos that vendor it move one at a time.
- **house-style's README gets one new line.** It says that a Vitest config whose tests run in happy-dom or jsdom needs `execArgv: ["--no-experimental-webstorage"]` from Node 25 on, and why: Node has its own `localStorage` there, and it hides theirs. Nothing in the vendored files changes, so this is no new house-style release.
- **The homework stays runnable.** Its code and its report don't change.
- **npm 11.21.3, not 12.** It comes with Node 26. npm 12 comes with Node 27.

## What to do

1. `nvm install 26.15.0`. It doesn't change the default. Run every command below through `nvm exec 26.15.0`.
2. This repo: the table's lines and the README line, then `npm ci` and the tests in `house-style/`, and `node --test` on the folders that `ATTRIBUTION.md` and `evals/README.md` name. Commit.
3. libraries: the table's lines, `npm install --ignore-scripts`, `npm ci`, `npm run check`. If a web test says `Cannot read properties of undefined (reading 'clear')`, add the `execArgv` line above to the Vitest config. Commit there.
4. The DWH project: the table's lines, `npm install --ignore-scripts`, `npm ci`, `npm run build`, `npm test -- --run`. The tests start MongoDB in Docker. Commit there.

## Files you OWN

- Here: `.nvmrc`, `house-style/package.json` and its lockfile, the one line in `house-style/README.md`, `corpus/wiki/status.md`, `corpus/log.md`
- libraries: `.nvmrc`, `package.json`, `package-lock.json`, `README.md`, and the Vitest config for `execArgv` only
- uni-master: `.nvmrc`, `package.json` and `package-lock.json` in `sem2/DWH/dwh-finance-project/`

## Files you must NOT touch

- The rest of uni-master. Stage by name there, and only these three files.
- The skills, and the vendored files of house-style.

## Acceptance

- The checks of steps 2 to 4 exit 0 on 26.15.0.
- libraries runs the same number of tests as before.
- `bash corpus/lint.sh` is clean.
