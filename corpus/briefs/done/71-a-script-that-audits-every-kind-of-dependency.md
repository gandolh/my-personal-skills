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

## Outcome (2026-12-14)

Done in a5d23d7, v0.94.0: `scripts/audit-dependencies.mjs`, its 9 tests and their fixtures under
`scripts/fixtures/audit-dependencies/`, the house-style skill's
[references/dependency-audit.md](../../../skills/house-style/references/dependency-audit.md) with its line in
`SKILL.md`, and [wiki/dependency-audit-2026-12.md](../../wiki/dependency-audit-2026-12.md), which has the method,
the counts for each repo and every difference from the briefs.

Acceptance:

- **The tests pass with no network.** Every source has a base URL (`AUDIT_NPM_REGISTRY`, `AUDIT_OSV_API`,
  `AUDIT_NODE_DIST`, `AUDIT_EOL_API`), and the tests serve all four from a local server. The test file passes inside
  `unshare -rn` with only loopback up (9 of 9), and `node --test scripts/*.test.mjs hooks/*.test.mjs` passes (98).
- **The run over every checkout finds at least what the briefs list.** 29 checkouts, Readarr left out as a fork
  exempt from estate sweeps. npm's count is the same as on 2026-12-12 in all 28 lockfiles not yet updated, every
  Node, Debian and Chromium row of the open security briefs has its line, and the `app` packages match the reach
  sections of almanac 22, brief-board 34, lantern 33, gazette 27 and game-engine 62. oriel's `node:24-slim` comes
  out as an unchecked line, not a finding. The wiki page explains each difference.
- **With the network off it exits 2 and names the source.** `unshare -rn node scripts/audit-dependencies.mjs` over
  almanac, imbatranimOS and uni-master exits 2 with an `ERROR` line for npm, OSV, nodejs.org and endoflife.date,
  and prints no finding.
- **`bash corpus/lint.sh` is clean.**

A workspace's own name never leaves: npm 11.19.1's `npm audit --package-lock-only` sends registry packages only,
with the bulk request answered or failing, so the script runs `npm audit` as the brief says and builds no request
of its own. Two tests hold it, and a run over every checkout against a recording server sent none of the 172 root,
workspace or linked names in 32 lockfiles.

Calls made in the build:

- `better-sqlite3` is printed as an unchecked hand check: no source maps its version to the SQLite inside it.
- Playwright's browser list comes from the `playwright-core` tarball on the npm registry, so nothing goes to a
  fifth host. Its Chromium is measured against Chrome's newest stable on endoflife.date (159 on 2026-12-14), not
  against the newest Playwright's.
- Debian's end is endoflife.date's `support` date, the end of regular security support (Debian 12: 2026-07-11);
  the other releases use `eol`. A Node line out of support or within 60 days is a finding too, from the same list.
- A floating tag (`node:24-slim`, a bare `-alpine` on any image, an `.nvmrc` of `24`) and an unpinned requirement
  are unchecked lines, never findings or clean.
- Electron and Chromium lines carry the same `app` or `build` hint as npm's.
- Accepted findings don't count toward exit 1, so a repo whose findings are all accepted exits 0. An accepted
  version covers every advisory on it, including one published later.

The differences from the briefs, in short (the wiki page has them in full):

- npm's counts: equal in 28 lockfiles; libraries, `house-style/` and the DWH project went to 0 with briefs 70
  and 72; presentation-sites' saloon bots lockfile is new and clean.
- Package rows with no line: moves with no advisory (`better-sqlite3` and its types, the lint tools, the copies
  the shared `npm update` list carries), parents whose finding npm puts on a dependency (`@fastify/static`,
  `@nestjs/platform-express`, `concurrently`, `react-router-dom`), and `playwright`, which is the Chromium line.
- Reach: the same `app` packages as the reach sections of almanac 22, brief-board 34, lantern 33, gazette 27,
  game-engine 62, atrium 45 (none), just-a-bot 27 and trips 32. imbatranimOS adds `dompurify` and
  `follow-redirects`: the script counts the web app's workspace, and 169's section speaks of the server.
- Chromium: eleven majors behind Chrome 159 for gazette and newspapper, where their briefs count twelve to
  Playwright 1.66.0's Chromium 160. Test-only Playwright in atrium, satchel and wicket is flagged as
  `build`; their briefs leave it.
- The wayland host: `serde_json` as imbatranimOS 169 plans, and `cgmath`'s RUSTSEC-2026-0197 (unsound), which 169
  doesn't name, beside the unmaintained one it keeps.
- oriel's `node:24-slim` is unchecked, not a finding.
- Outside the script: vps-deploy 64 and 65 and atrium's Calibre, all on the checklist. postern has 19 findings and
  no brief, retired on 2026-12-10. Five projects of the hand audit have no checkout now.

Controller's change before the push (2026-12-14): the wiki page's wzd_auth row points to its own brief 13 in
place of counts. The script's run covered it like every other repo.
