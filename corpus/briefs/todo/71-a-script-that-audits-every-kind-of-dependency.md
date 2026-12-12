# Task 71: A script that audits every kind of dependency

**Depends on:** nothing.

**Builder:** Opus: it reads four kinds of files and three outside sources, and a missed finding looks the same as a clean repo.

**Before you start:** run `brief-board guide`.

## Context

The audit of 2026-12-12 was done by hand over a day: npm, Rust, Python, the base images, the programs on the server. It found things no single tool shows, such as a Node two security releases old in eighteen images. This brief turns the part that can be automated into one read-only command, and writes down the rest as a checklist, so the next audit takes an hour.

## Decisions

All settled. None is open.

- **`scripts/audit-dependencies.mjs <repo>...`**, beside `list-install-scripts.mjs` and in its shape: no packages, read-only, exit 0 when every repo is clean, 1 when there is a finding, 2 when a source couldn't be read or the usage is wrong. A source that didn't answer is never reported as clean.
- **What it reads in each repo** (tracked files only, through `git ls-files`):

| Files | Source | Reports |
|---|---|---|
| `package-lock.json` | `npm audit --json --package-lock-only` | findings by severity, and for each package whether the running app reaches it or only the build |
| `Cargo.lock`, `uv.lock`, `requirements*.txt` with exact pins | OSV's `querybatch` | the advisory and the first fixed version |
| `FROM` lines, `image:` lines, `.nvmrc` | Node's own release list (it marks security releases) and endoflife.date | a Node older than the last security release of its line; a Debian, Alpine, Ubuntu or NixOS release out of support, or within 60 days of it |
| `better-sqlite3`, `electron`, `playwright` in a lockfile | endoflife.date for Electron, Playwright's own browser list | an Electron line out of support; a Chromium more than six major versions behind |

- **"Reaches the running app"** means: in the tree of a workspace's `dependencies`, and that workspace isn't a docs site. The script walks the lockfile from each workspace's `package.json`. It is a hint for the reader, not a verdict, and the output says so.
- **An accepted finding** is a line in the audited repo's `corpus/wiki/` that the script can read: `<!-- audit-accepted: <package>@<version> <date> -->`. It counts as accepted only for that exact version, and it is listed at the end.
- **It sends package names and versions to npm, OSV, nodejs.org and endoflife.date**, and nothing else. A workspace's own name never leaves.
- **What it can't see goes in the checklist**, not in the script: files copied into a repo by hand, the Go version inside a downloaded program, packages on a server, a CMS and its extensions, a pinned Nix snapshot.

## Files you OWN

- `scripts/audit-dependencies.mjs`, its test and its fixtures
- `skills/house-style/references/dependency-audit.md` (new), and its line in `skills/house-style/SKILL.md`
- `corpus/wiki/dependency-audit-2026-12.md` (new), `corpus/wiki/status.md`, `corpus/log.md`
- The version in its places, `docs/history.md`

## Files you must NOT touch

- `scripts/list-install-scripts.mjs`, the house-style folder, any other repo

## What to do

1. The script, tests first, from fixtures: a lockfile with a finding in the app and one in the docs, a `Cargo.lock`, a Dockerfile with an old Node, a Debian past its date, a source that answers 500.
2. The reference page: the three reasons to move a package; the order that works (change the versions, `npm install`, `npm update <names>`, `npm audit fix`); why `--force` is never used (its offers are often downgrades); how to write an override; how to accept a finding; and the checklist of what the script can't see, with how to check each.
3. The wiki page: the December audit's method and its counts for each repo, from a run of the script. Say what was still open on that day.

## Acceptance

- The tests pass, with no network.
- Run over every checkout with a lockfile, it finds at least what each repo's "Security updates" brief lists, for the repos not yet updated. Each difference is explained in the outcome.
- With the network off it exits 2 and says which source failed.
- `bash corpus/lint.sh` is clean.
