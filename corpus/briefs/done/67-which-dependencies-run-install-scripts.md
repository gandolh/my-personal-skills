# Task 67: which dependencies run install scripts, and should the harness block them

**Depends on:** none.

**Builder:** opus. A read across the estate's lockfiles, one small script, and a recommendation with its numbers.

**Before you start:** run `brief-board guide`.

## Context

Filed 2026-12-06 by the skill-plugins research ([skill-plugins-2026-12.md](../../wiki/skill-plugins-2026-12.md)).
addyosmani/agent-skills' security skill blocks dependency install scripts by default, allows the few packages that
need one, and checks the result with a frozen install. An install script is code from the registry that runs on
`npm install` or `npm ci`, before any review; it is the usual route of a supply-chain attack. house-style's harness
sets nothing about it today, so every estate repo runs every dependency's install script.

Nobody knows yet how many estate dependencies need one (native builds, downloaded binaries), so the first step is a
count, not a rule. A default that breaks half the repos' installs is worse than none.

## Decisions

All settled. None of them is open.

- **Count first, from the lockfiles.** npm lockfiles (v2 and v3) mark a package that has an install script with
  `"hasInstallScript": true`. Read the lockfiles; install nothing, and run no repo's scripts.
- **The library's share is the harness and the method, not the rollout.** If the count says block by default, the
  change goes into house-style's harness files and its adoption doc. Each repo takes it later, in a brief of its own.
- **The rule is decided by the numbers, by this test:** block by default when the packages that need a script are few
  enough to list by name in the harness (about ten or fewer across the estate) and each has a known way to run its
  script on purpose. Otherwise write down why not, and stop.
- **Verify with a real frozen install** in at least two repos with the setting on, one of them a repo with a native
  dependency, before recommending it.

## Files you OWN

- `scripts/list-install-scripts.mjs` and `scripts/list-install-scripts.test.mjs` (new).
- `corpus/wiki/install-scripts-2026-12.md` (new).
- If the test above says block: house-style's harness files that set npm config, and its adoption doc.

## Files you must NOT touch

- Any other repo. Read their lockfiles; change nothing in them.
- `hooks/`, `agent-sources/`, and every skill outside house-style.

## What to do

1. Write `scripts/list-install-scripts.mjs <lockfile>...`: for each lockfile, the packages with
   `"hasInstallScript": true`, their versions, and whether each is a direct dependency. Plain text, one line per
   package, sorted; exit 0 when it read every file (an empty list is still 0), 1 on a file it couldn't read or parse,
   2 on bad usage. Test it on fixture lockfiles.
2. Run it on the `package-lock.json` of every estate repo that has one. Name repos by name, never by path.
3. For each package found, say why it has a script (a native build, a binary download, a postinstall message, a
   telemetry ping), from its own `package.json` and README at that version. Note the ones that work without it.
4. Read what npm offers to run one package's script on purpose while the default is off, in the npm version the
   estate uses, from npm's own docs. Note what turning scripts off does to a repo's own `prepare` or `postinstall`.
5. Apply the decision test. If it says block: change house-style's harness files and adoption doc, then turn the
   setting on in a scratch copy of two repos and run a frozen install and the repo's check in each. If it says don't:
   write down why, with the numbers.
6. Write `corpus/wiki/install-scripts-2026-12.md`: it opens with what was found and what to do, then the table (repo,
   package, version, direct or not, why it has a script, needed or not), the npm mechanism with its doc link, and
   the verdict. Under 200 body lines. Add the `log.md` entry and run `bash corpus/lint.sh --index`.

## Acceptance

- `node --test scripts/list-install-scripts.test.mjs` passes: a lockfile with none, one with several, a nested
  package, a file that isn't JSON (exit 1), no arguments (exit 2).
- The wiki page lists every estate repo with a `package-lock.json` (or says which were skipped and why), and every
  package marked `hasInstallScript`, each with the reason it has one.
- If the verdict is to block: the output of a real `npm ci` and the repo's check, run with the setting on in two
  repos' scratch copies, one with a native dependency, is quoted on the page. A test the builder writes can't stand
  in for this.
- No other repo has a changed file (`git status --short` in each is as before).
- `bash corpus/lint.sh` is clean.

## Outcome (2026-12-11)

Built on the board as my-personal-skills-67, moved to Done. Commits `ea272ec` (the lister and its test), `3aa8c28`
(house-style 1.7.0, v0.92.0), `c0f1f68` (the wiki page), `c808ce4` (two corrections, v0.92.1). The verdict is
**block by default**; [install-scripts-2026-12.md](../../wiki/install-scripts-2026-12.md) has the numbers.

- `scripts/list-install-scripts.mjs` prints one line per flagged package: lockfile, name, version, `direct`,
  `transitive` or `workspace`, and the `dev`, `optional`, `dev-optional` and `os:` flags (more than the brief asked,
  so `fsevents` and devDependencies read at a glance). The test saw all six cases fail before the script existed.
- 44 lockfiles in 32 repos, 124 rows, 20 packages. Three need their script on Linux: `better-sqlite3` 11.x and 12.x,
  `node-pty` 1.1.0 and `electron` 41.7.0. 13.0.3 of `better-sqlite3` ships prebuilds and doesn't.
- npm 11.19.1 has the mechanism: `strict-allow-scripts=true` in `.npmrc` and `allowScripts` in the root
  `package.json`, written by `npm install-scripts approve` and `deny`. `ignore-scripts=true` was turned down: it also
  drops the `pre` and `post` scripts of `npm run`, and 13 repos build in a `pretest`.
- house-style 1.7.0: its `.npmrc`, CHANGELOG, README and `package.json`, tagged `house-style-v1.7.0` (local; moved
  once in this run to the corrections commit). The adoption reference gains the step and the table.
- Checked on scratch copies of SocialEvents (`better-sqlite3` approved, `bcrypt` and `esbuild` denied) and oriel
  (`esbuild` denied): `npm ci` and `npm run check` exit 0 with the setting on, the approved binding was built, and
  the denied esbuild kept its JS shim.
- Beyond the files the brief owned: `ATTRIBUTION.md` (the credit to addyosmani/agent-skills), house-style's README,
  CHANGELOG, `package.json` and lockfile version, and the five version places.
- Left: each repo takes 1.7.0 in a brief of its own. A subfolder project with its own lockfile needs its own `.npmrc`
  line. Owner step: the plugin update to 0.92.1.
