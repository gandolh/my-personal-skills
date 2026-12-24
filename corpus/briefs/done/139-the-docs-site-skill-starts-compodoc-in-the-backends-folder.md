# Task 139: The docs-site skill starts Compodoc in the backend's folder

**Depends on:** none.

**Builder:** Sonnet: two lines of a template, one gotcha, one small check script with its test.

**Before you start:** run `brief-board guide`.

Filed 2026-12-24 from a docs site built with this skill.

## Context

`skills/corpus-docs-site/references/package-scripts.json:5-6` gives a docs site two scripts that start Compodoc in the
docs folder and point it at the backend with `-p ../backend/tsconfig.json`. Started that way, Compodoc 2.0.0 writes
every source file's **absolute** path into the pages it generates: the "File" line of each class, interface,
injectable, guard, controller and module, the coverage page, `llms.txt` and the reference's search index. A site built
from the template publishes the home folder and the account name of the machine that built it. One site in the estate
did, on 348 pages.

A trial on a copy of one module, same Compodoc, same flags:

| Started in | With | Pages that carry an absolute path | A "File" line reads |
|---|---|---|---|
| the docs folder | `-p ../backend/tsconfig.json` | 10 of 13 | the machine's full path to the file |
| the backend's folder | `-p tsconfig.json` | 0 of 13 | `src/modules/prefs/dto/prefs.dto.ts:31` |

Compodoc writes paths relative to the folder it is started in and falls back to the absolute path for a file outside
it. It also reads `package.json` and `README.md` from that folder, for its overview and dependencies pages.

## Decisions

- **The template starts Compodoc in the backend's folder**: `cd ../backend && compodoc -p tsconfig.json -d
  ../docs/static/reference/backend …`, other flags unchanged. The skill's text already says the folder names are the
  example's; keep that sentence true for the `cd` and the `-d` path.
- **The template ships the check.** A script, `check-reference-paths.mjs`, beside the template's other scripts: it
  exits 1 and names up to five files when a file under the generated reference contains the repository root's absolute
  path or the home folder of whoever runs it. Both strings are computed when it runs. `ref:backend` ends with it. Its
  test runs in this repo's gate, over folders the test makes under the system's temp folder.
- **One gotcha**, in `references/gotchas.md` under a heading a reader would look for ("The reference pages show a path
  from your machine"): the cause, the two-line fix for a site scaffolded before this task, and that the overview and
  dependencies pages now come from the backend's `README.md` and `package.json`. `SKILL.md` gets no new text beyond
  the arrow it already has to the gotchas, and stays under the cut (4,875 tokens today; measure it).
- **TypeDoc is not part of this.** It writes paths relative to the repository; the task doesn't touch `ref:core`.

## Files you OWN

- `skills/corpus-docs-site/references/package-scripts.json`, `references/gotchas.md`, the new script and its test,
  and the line of `SKILL.md` or a reference page that lists the template's scripts, if one does.
- The version, as a patch, in the places the check names; `CHANGELOG.md`; `corpus/` for the closeout.

## Files you must NOT touch

- Any other skill. `references/domutils-compat/`.
- No absolute path of a real machine and no account name in any file, the test included.

## What to do

1. Write the script and its test; see the test fail when the script is made to skip `.html` files.
2. Change the two template lines and add `&& node scripts/check-reference-paths.mjs` to `ref:backend`.
3. Write the gotcha. Measure `SKILL.md` with the repo's measure script.
4. `npm run check`; bump the version; close out; commit.

## Acceptance

- The template's two scripts start Compodoc in the backend's folder, and `ref:backend` ends with the check.
- The check's test passes in `npm run check` and fails against a script that skips `.html` files.
- The gotcha names the fix for an existing site in two lines.
- `SKILL.md` has no cut line and is not larger than before.
- `npm run check` exits 0. No paid eval: the change is one recipe line and one gotcha.

## Outcome (2026-12-24)

v0.106.2, a patch. The template's two scripts start Compodoc in the backend's folder and `ref:backend` ends with
`check-reference-paths.mjs`. The skill's description is the same. No paid eval ran.

**The `cd` stands in parentheses.** `cd ../backend && compodoc … && node scripts/check-reference-paths.mjs` would look
for the check in the backend's folder. In `ref:backend` the `cd` and Compodoc are in a subshell, so the check runs in
the docs folder.

**The check** finds the repository root as `sync-corpus.mjs` does, the nearest folder above it that holds a `corpus/`,
and exits 1 when there is none. On the output of the trial above it names 10 files for the run in the docs folder and
none for the run in the backend's.

**Changed after the first hand-back,** on the controller's review:

- The check looked for the two strings as plain text. With a checkout at `/app`, `src/app.module.ts` holds the root and
  the docs build would fail, and every NestJS project has that file. A string now counts only where it stands as an
  absolute path: nothing that belongs to a path before it, and no longer name after it (`showsPath`). A line break
  written as `\n` in the search index counts as a break. A root or home folder that is `/` or empty is skipped with one
  line.
- The gotcha got its line in the skill's list, number 15. Without one a builder found it only by opening the page. The
  decision above said no new text in `SKILL.md`; the controller's budget was at most 4,900 tokens and no cut line. It
  reads 4,891, before 4,875. Two rows fewer in the table of files to copy pay for part of it: files with the same
  target folder share a row.
- The migration guide says that a migrating site moves Compodoc's start folder too and takes the check.
- The docs task's inputs name the backend's `README.md` and `package.json`. Two reference pages come from them now, and
  a cached build would have missed a change there.
- A test covers the script with no `corpus/` above it.

**The test** is `references/test/check-reference-paths.test.mjs`, 35 cases: 22 for `showsPath`, 11 that run the script,
and two that run the template's own `ref:backend` through npm with a stand-in for Compodoc that writes paths by the rule
above. Compodoc itself isn't installed here and wasn't run. With a script that skips `.html` files eight cases fail,
with a plain text search eleven. The template as it was fails both of its cases, and so does one without the
parentheses.

**No `CHANGELOG.md`:** the plugin has none; the version's paragraph is in `docs/history.md`.

Owner step: update the plugin. A docs site built from the older template takes the two lines and the check in a task of
its own.
