# Task 173: The audit reads mise.toml, and says when it disagrees with .nvmrc

**Depends on:** none. Task 174 puts the file into the repos.

**Builder:** Sonnet: one more file for a script that reads its neighbour already.

**Before you start:** run `brief-board guide`.

Filed 2026-12-31 from the owner's words: "For version updates use mise file to be updated for all ppl that clone the repo", and
then "Make them use the nvmrc and mise to cover for more people".

## Context

Each repo pins its Node in `.nvmrc`. nvm reads that file, and mise doesn't, unless a person switches a setting on. So a repo
gets a `mise.toml` too, and then one number stands in two files that can drift apart.

Tried on 2026-12-31 with mise 2026.12.22: a `mise.toml` with a plain `node = "26.15.0"` works right after a clone. One that
takes the number from `.nvmrc`, by a template or by the setting `idiomatic_version_file_enable_tools`, stops with "not trusted"
until the person runs `mise trust`. So the number is written twice, and a script watches it.

## Decisions

All settled. None is open.

- **The audit watches it, not house-style.** `scripts/audit-dependencies.mjs` reads every repo already. A rule in house-style
  would need a release and a sync in more than twenty repos for two lines that change a few times a year.
- **What it says:** a `mise.toml` whose Node isn't the number of the `.nvmrc` in the same folder is a finding with both numbers.
  So is an `.nvmrc` without a `mise.toml` in its folder. A Node in `mise.toml` is checked for security releases like the one
  in `.nvmrc`, once and not twice when the two are equal. A `mise.toml` without a `node` line is left alone.
- **Only `node` under `[tools]` is read:** `node = "x"`, and `node = { version = "x" }`. Anything else there is a note, as a
  floating version is today. No TOML parser is added for that.
- **`ship-brief.mjs` counts `mise.toml` as it counts `.nvmrc`** (`LOCKFILE`): a changed Node asks for the image check.

## Files you OWN

- `scripts/audit-dependencies.mjs`, `scripts/ship-brief.mjs`, their tests and fixtures
- `skills/house-style/references/dependency-audit.md`, `agent-sources/brief-builder.md` (the line on `.nvmrc`), and what is
  generated from them
- `mise.toml` in this repo, the version places the check names, `corpus/log.md`, `corpus/wiki/status.md`

## Files you must NOT touch

- `house-style/`, `scripts/check.mjs` (it reads this repo's `.nvmrc`, and that stays)

## What to do

1. Tests first: equal, different, one missing, no `node` line, the table form, a floating version, a subfolder with its own
   pair.
2. Build it. Then run the audit's version part over this repo and one other checkout, with the new file in a scratch copy.
3. `skills/house-style/references/dependency-audit.md` says that a version update changes both files.

## Acceptance

- A repo with 26.15.0 in one file and 26.14.0 in the other gets one finding that names both.
- `npm run check` exits 0. A patch or a minor release, as the repo's rule says.

## Outcome (2026-12-31)

The audit reads `mise.toml`, in a commit ending in `(brief 173)`, as v0.115.0. It is a minor release, for a new rule.
This repo has its own `mise.toml` with `node = "26.15.0"`.

**The run here shows the comparison of the two files only.** nodejs.org and endoflife.date are refused in this
session, so the script exits 2 and no release list was read. The security-release check of a `mise.toml` Node ran on
the tests' fixtures only.

- This repo: no finding about `.nvmrc` or `mise.toml`. It reports four moderate npm findings in
  `house-style/package-lock.json`, which this task doesn't touch.
- A scratch clone of `oriel`: with no `mise.toml`, one finding, "no mise.toml beside it". With `26.14.0` in it, one
  finding, "node@26.14.0 .nvmrc says 26.15.0". With `26.15.0`, none.

**Choices the brief left open:**

- The finding stands on the `mise.toml` line and takes that file's number: `node@<mise.toml's> .nvmrc says <other>`.
- A leading `v` doesn't count. `26.15` and `26.15.0` are two different numbers.
- A word such as `lts` that differs from `.nvmrc` gets the finding and the floating `unchecked` line.
- `[tools.node]`, a list, and a dotted or inline `tools` key with `node` are listed as `unchecked`, "not a single
  version".
- An accepted `node@<version>` covers these findings too, as it covers every finding with that name and version.

The existing tests' repos that have an `.nvmrc` got a `mise.toml` with the same number, so their expected lines stay.

**Not checked here:** `mise` isn't installed, so this repo's `mise.toml` was not tried with it. Owner step: in a fresh
clone, `mise install` and `node --version` show 26.15.0. Then update the plugin and run
`node scripts/install-agents.mjs`, for the builder's changed line.
