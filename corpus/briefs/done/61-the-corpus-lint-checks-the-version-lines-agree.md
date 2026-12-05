# Task 61: the corpus lint checks the version lines agree

**Depends on:** none.

**Builder:** sonnet. One small script with its test and one line in the lint.

**Before you start:** run `brief-board guide`.

## Context

Filed 2026-12-04 by task 60 ([viby-toolkit-2026-12.md](../../wiki/viby-toolkit-2026-12.md), idea 1). viby-toolkit's
release checker and its own gate fail when two manifests name different versions. The idea is taken, no text or code:
the repository has no licence.

`corpus/CLAUDE.md` ("Skill changes") says every skill change bumps the version in five places across four files: `.version` in
`.claude-plugin/plugin.json`, `metadata.version` and the `personal-skills` entry's `version` in
`.claude-plugin/marketplace.json`, the "Version X.Y.Z" on the README's `**Status:**` line, and a paragraph in
`docs/history.md` that starts with `vX.Y.Z`. Nothing checks it. The library's history has five commits where the
places disagreed: `82903fb`, `436e3ff` and `0ca3753` (the marketplace a version behind) and `1b6325f` and `ed965f4`
(the README still at 0.30.0 at v0.31.0 and v0.31.1). All five say 0.72.0 today.

## Decisions

All settled. None of them is open.

- **A new script, `scripts/check-version.mjs`,** in the style of `scripts/check-skills.mjs`: Node built-ins only, an
  exported pure function (`checkVersions(root)` returning the exit code and the lines to print) and a CLI wrapper
  behind the same `import.meta.url` guard. It takes an optional root, defaulting to the repo root.
- **What it compares:** `plugin.json`'s version is the reference. Each of the three other version fields must equal
  it, and `docs/history.md` must hold a line that starts with `v<version> ` (a patch version counts: `v0.31.1 `).
- **Exit codes:** 0 when every place agrees, with one line naming the version and the five places; 1 with one line
  per place that disagrees, naming the file, the field and the version found; 2 when a file, a field or the README
  line is missing or a JSON file doesn't parse. A missing input is never a pass.
- **The lint runs it** right after `check-skills.mjs`, inside the same `command -v node` guard, the same way
  (`|| fail=1`).
- **The test, `scripts/check-version.test.mjs`,** runs on `node:test` against scratch trees made with `mkdtempSync`,
  never the real files: all agree (0); the README behind (1); one of the two marketplace versions behind (1); no
  history paragraph for the version (1); a patch version that agrees (0); `marketplace.json` missing (2).
- **No version bump.** Scripts and the lint only, no skill changes; script-only changes have shipped without a bump
  before (`verify-brief`, `ebb7678`).
- **Credit:** `ATTRIBUTION.md` "## Influences" gets a viby-toolkit entry if none exists yet: the repository's name
  linked, "(read at `15362dba75a0`, 2026-12-04; no license file, so ideas only, no text or code copied)", and what was
  taken. If an entry exists (another task-60 follow-up wrote it), add this idea to its list.

## Files you OWN

- `scripts/check-version.mjs` (new), `scripts/check-version.test.mjs` (new)
- `corpus/lint.sh` (the one call)
- `corpus/CLAUDE.md` ("Skill changes": one clause saying `bash corpus/lint.sh` checks the five places agree)
- `ATTRIBUTION.md` (the Influences entry)
- `corpus/wiki/status.md`, `corpus/log.md`

## Files you must NOT touch

- `skills/`, `agents/`, `agent-sources/`, `hooks/`, `evals/`.
- The version files themselves (`plugin.json`, `marketplace.json`, the README, `docs/history.md`), unless the new
  script finds them disagreeing today; then fix only the line that is wrong and say so in the outcome note.

## Steps

1. Write the script and its test.
2. Run it on the repo; it should print 0.72.0 (or whatever the version is when you start) and exit 0.
3. Add the call to `corpus/lint.sh` and the clause to `corpus/CLAUDE.md`.
4. Add the credit.

## Acceptance

- [ ] `node scripts/check-version.mjs` exits 0 on the repo and prints the version and the five places.
- [ ] `node --test scripts/check-version.test.mjs` passes, with the six cases in Decisions.
- [ ] `bash corpus/lint.sh` runs the new check and exits 0.
- [ ] `node --test scripts/*.test.mjs` and `node scripts/check-skills.mjs` exit 0.
- [ ] `ATTRIBUTION.md` credits viby-toolkit for the idea, with no text copied.

## Owner steps

- None. Nothing ships with the plugin.

## Owner decisions

- Asked 2026-12-03 (owner, task 60): "maybe we can borrow some ideas for our personal skills" from viby-toolkit.
  Which places are compared, the exit codes and no bump are task 60's calls.

## Outcome (2026-12-05)

Built as decided (`6031e1c`). No version change. Not on brief-board: no board is reachable from this session.

- `scripts/check-version.mjs` exports `checkVersions(root)` and runs behind the same `import.meta.url` guard as
  `verify-brief.mjs`. On the repo it prints `version 0.76.0 in all five places` and exits 0; the five places agreed
  before the change, so no version file was touched.
- `scripts/check-version.test.mjs`: the six cases in Decisions, plus one that runs the CLI on a tree with no
  `marketplace.json` and checks it exits 2 and prints the line (7 tests).
- `corpus/lint.sh` runs it after `check-skills.mjs`, in the same `command -v node` guard, and its header names it.
  `corpus/CLAUDE.md`'s "Skill changes" says the lint checks the five places agree.
- `ATTRIBUTION.md`'s Influences credits `CrySteRz/viby-toolkit` (read at `15362dba75a0`, no license file, ideas only).
  The corpus never named the repository's owner; the GitHub search found it.
- **Checks run.** `node scripts/check-version.mjs` exit 0; `node --test scripts/*.test.mjs` 28 of 28;
  `node scripts/check-skills.mjs` exit 0 (34 skills); `bash corpus/lint.sh` exit 0.
- **Checks skipped.** Running the script on the five old drift commits: this checkout is shallow, so they aren't here.
  The test's README-behind and marketplace-behind cases are the same shapes.
- **Owner steps.** None.
