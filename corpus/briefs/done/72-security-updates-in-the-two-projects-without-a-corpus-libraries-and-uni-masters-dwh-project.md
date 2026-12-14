# Task 72: Security updates in the two projects without a corpus: libraries and uni-master's DWH project

**Depends on:** Task 70 (house-style 1.9.0), for libraries only. The DWH project doesn't wait.

**Builder:** Sonnet: pinned versions and the checks that prove them.

**Before you start:** run `brief-board guide`.

## Context

Two projects with an `npm audit` full of findings keep no corpus, so their brief lives here, as Task 68 did. The DWH homework talks to its database through a driver with a critical fault. The libraries repo has findings only in its lint tools. This brief takes both to zero.

It comes from the audit of every dependency in the estate on 2026-12-12. Every other repo got its own brief that day.

## What changes

| Repo, folder | `npm audit` today | After |
|---|---|---|
| libraries, root | 8 (8 moderate) | 0 |
| uni-master, `sem2/DWH/dwh-finance-project` | 14 (3 critical, 2 high, 9 moderate) | 0 |

The After column was tested on a copy of each lockfile only. No install and no test has run with the new versions yet.

- **libraries:** house-style 1.9.0, `eslint` 10.9.1 to 10.17.0, `typescript-eslint` 8.72.2 to 8.75.0.
- **The DWH project:**

| Package | Now | To | Why |
|---|---|---|---|
| `mongodb`, under `mongoose` | 7.7.0 | 7.9.1 | **critical**: a crafted DNS answer can send the database traffic elsewhere |
| `mongoose` | 9.11.3 | 9.13.4 | filters and hidden fields that a crafted query gets around |
| `zod` | 4.4.3 | 4.6.7 | memory exhaustion while validating a large constrained list |
| `hono`, `@hono/node-server`, under the MCP package | 4.13.13, 2.1.5 | 4.13.26, 2.1.11 | checks that a crafted path skips |
| `glob`, by the override `"glob": "^14.0.9"` | 13.0.6 | 14.0.9 | a crafted pattern gets past its limits |

## Decisions

All settled. None is open.

- **The homework was handed in, and it stays runnable.** Only the versions change; its code and its report don't.
- **Never `npm audit fix --force`.** What it offers are downgrades.

## Files you OWN

- libraries: `package.json`, `package-lock.json`, `vendor/house-style/` through the sync only
- uni-master: `package.json` and `package-lock.json` in `sem2/DWH/dwh-finance-project/`
- Here: this brief's move to `done/`, `corpus/wiki/status.md`, `corpus/log.md`

## Files you must NOT touch

- The rest of uni-master. Stage by name there, and only these two files.

## What to do

1. libraries: `npm run house-style:sync -- house-style-v1.9.0`, the two pins, `npm install --ignore-scripts`, `npm update --ignore-scripts minimatch`, `npm ci`, `npm run check`. Commit there.
2. The DWH project: `zod` and the override in `package.json`, `npm install --ignore-scripts`, `npm update --ignore-scripts mongoose mongodb hono @hono/node-server glob minimatch`, `npm audit fix --ignore-scripts`, `npm ci`, `npm run build`, `npm test -- --run`. The tests start MongoDB in Docker. Commit there.

## Acceptance

- `npm audit` reports 0 in both, and `npm ci` passes with install scripts still blocked.
- `npm run check` in libraries exits 0. In the DWH project the build and the tests do.
- `bash corpus/lint.sh` is clean here.

## Outcome (2026-12-14)

libraries a608fb0 (it has no remote, so it stays local): house-style synced to 1.9.0, `eslint` 10.17.0 and
`typescript-eslint` 8.75.0. `npm audit` went from 8 to 0, `npm ci` passes with install scripts blocked, and
`npm run check` passes with the same 5 test files and 123 tests as before. The sync also brought 1.8.0's rule 18,
which finds nothing in `packages/theme`.

uni-master 3710b08, only the DWH project's `package.json` and `package-lock.json`: `zod` `^4.6.7` and the override
`"glob": "^14.0.9"`, then the updates. Installed: `mongodb` 7.9.1, `mongoose` 9.13.4, `zod` 4.6.7, `hono` 4.13.27 and
`@hono/node-server` 2.1.12 (one patch past the brief's table each), `glob` 14.0.9. `npm audit` went from 14 (3
critical, 2 high, 9 moderate) to 0, and `npm ci` passes with install scripts blocked. The override also moves
`archiver-utils`' `glob` 10 (under testcontainers) to 14; it calls `glob.sync`, which 14.0.9 still has, and
`archiver` loads.

**Unmet:** the DWH project's `npm run build` and `npm test -- --run` exit 1, as they did before any change: the
folder has no `tsconfig.json` (so `tsc` prints its help) and no test files (vitest: "No test files found"). Brief 68
recorded the same. The brief keeps the code as handed in, so neither was added. In their place: a typecheck with
explicit flags (`tsc --noEmit --skipLibCheck --module nodenext --target es2022` over `src/`) gives the same 58 errors
before and after, and `mongoose`, `mongodb`, `zod`, `hono`, `@hono/node-server`, the MCP SDK, `testcontainers` and
`@fastify/static` all import.
