# Task 137: The docs-site skill carries a small layer in place of `domutils`

**Depends on:** none.

**Builder:** Sonnet: five files go in as they are, one test step, one section.

**Before you start:** run `brief-board guide`.

Filed 2026-12-24 from a trial of that day, after the owner's answer: a troublesome package is replaced, or we write a
small one of our own, before it is accepted.

## Context

Every docs site that `corpus-docs-site` scaffolds carries the package `domutils` at 2.8.0 and 3.2.2, through
Docusaurus 3.10.2: `html-webpack-plugin` over `renderkid`, the blog plugin and the local search plugin over `cheerio`,
and `svgo` over `css-select`. `npm audit` names six advisories against every version up to 4.0.2, two of them high.
All six are about deeply nested or wide documents: time that grows with the square of the size, or a call stack that
overflows. They are fixed in 4.1.0.

No release of the packages above it asks for 4.1. A plain override to `^4.1.2` gives a clean audit and a docs build
that fails with `adapter.isTag is not a function`: the 4 line no longer exports seven names that `css-select` 4 and 5
and `cheerio-select` 2 call.

The trial, in copies of two docs builds on 2026-12-24:

| | Before | With the layer |
|---|---|---|
| `npm audit`, with and without dev packages | 33 high | 0 |
| The docs build | exit 0 | exit 0 |
| Built files | 62 and 108 | the same count, every file byte for byte the same |
| `search-index.json` | 873,729 and 1,610,268 bytes | byte for byte the same |
| A search in a browser | a hit opens | a hit opens |

The layer is a folder package of 29 lines, `domutils-compat`. It exports everything the fixed `domutils` exports and
adds the seven names back. It walks no tree itself. The real package is installed under the name `domutils-upstream`,
so `npm audit` still checks its true name and version: pointed at 3.2.2 in the trial, it was flagged again.

What failed in the trial, so nobody tries it again:

- `"domutils": "file:./vendor/domutils-compat"` as a plain override. npm reads the path against each package that
  depends on it, writes links to folders that don't exist, and `npm audit` then shows a clean result over a broken
  lockfile.
- The dependency and the `$domutils` override in one step, on a lockfile that still holds a nested copy: the same
  broken links, and neither a second install nor `npm dedupe` repairs them.
- An override alone with `npm install`: in one of the two repos the lockfile stayed as it was until
  `npm update domutils`.
- A newer `cheerio`, `cheerio-select` or `css-select`: the newest of each still asks for the 3 line, or calls a
  function its neighbour no longer exports. Read on the registry, not run.

## Decisions

All settled. None is open.

- **The folder's home is this skill:** `skills/corpus-docs-site/references/domutils-compat/`, with `package.json`,
  `index.js`, `index.d.ts`, `README.md` and `test/compat.test.js`. The five files go in byte for byte as the trial
  left them; the order names where they are. They already follow the house Prettier config.
- **A repo holds a copy without `test/`,** beside the `package.json` that owns its docs lockfile, in
  `vendor/domutils-compat/`. The copies are made by each repo's own task, not by this one.
- **The tests run in `npm run check`.** There are 13: the seven names, what each caller in the tree calls on a small
  tree, and every call on 100,000 nodes deep and on 100,000 nodes wide, each under 2,000 ms on the monotonic clock.
  The root gets `"domutils-upstream": "npm:domutils@^4.1.2"` as a dev dependency, so the folder's import resolves
  from the root. No `node_modules` and no lockfile inside the folder.
- **The recipe has two steps and the README holds it.** First the override to `^4.1.2` alone, `npm install`,
  `npm update domutils`. Then the folder as a dependency, the override changed to `"$domutils"`, and `npm install`
  twice. Never one step, never a lockfile edited by hand.
- **`SKILL.md` gets one section of at most eight lines,** "The docs lockfile and `domutils`", under "Gotchas": what
  the layer is, that a new site takes it in Phase 1, the two steps by name, and the check that proves it
  (`npm ls domutils` exits 0 with every user on `./vendor/domutils-compat`, and both audits name no `domutils`). It
  points at the README for the rest. The description doesn't change.
- **"Deliverables checklist" gets one line:** both audits clean, and `npm ls domutils` as above.
- **A minor version.** No paid eval: the skill isn't a front-door one and its description is unchanged.
- **The day it goes** is in the README already: when `cheerio`, `cheerio-select`, `css-select`, `htmlparser2` and
  `renderkid` ask for `domutils` 4.1 or newer themselves.

## Files you OWN

- `skills/corpus-docs-site/references/domutils-compat/` (new)
- `skills/corpus-docs-site/SKILL.md`: the new section and the checklist line
- `package.json` and `package-lock.json`: the one dev dependency
- `scripts/check.mjs`, only if the tests step doesn't find the new test by itself
- the version, in the places the check names

## Files you must NOT touch

- `house-style/`, `mods/`, `agent-sources/`, every other skill
- The five files' content

## What to do

1. Copy the five files in and compare their checksums with the list the order gives.
2. Add the dev dependency and run the 13 tests from the root. Then break `isTag` and `findOneChild` once each and see a
   test fail.
3. Make `npm run check` run them: see it fail with a broken `isTag`, then pass.
4. Write the section and the checklist line. Run `node skills/stocktake/scripts/measure.mjs` and say the skill's line
   before and after.

## Acceptance

- The five files in the repo have the checksums of the trial's files.
- `npm run check` runs the 13 tests and exits 0; with `isTag` broken it exits 1.
- `npm audit` at the root names no `domutils`.
- `corpus-docs-site` shows no cut line in `measure.mjs`, and its description is unchanged.
- Owner step after the release: update the plugin.

## Outcome (2026-12-24)

v0.106.0, a minor. The five files are in `skills/corpus-docs-site/references/domutils-compat/` with the checksums of the
trial's files. No paid eval ran.

**The dev dependency** is the root's first, so the root now has a `package-lock.json`, which it didn't have before, and
needs one `npm ci`. The check's "installs" step says so when `node_modules` is missing at the root. `npm audit` there
finds 0. The description in the root `package.json` said "No dependencies" and names the one now.

**The check** took only files that end in `.test.mjs`. `scripts/check.mjs` takes `.test.js` as well, with the same three
exclusions: house-style, fixtures and vendored files. No other `.test.js` file is in the repo. With `isTag` broken,
`npm run check` exits 1 on the "tests" step alone; with the file put back it exits 0.

**Broken once each** in a copy: `isTag` true for `tag` only, `findOneChild` with `filter`, and `findOneChild` gone. Each
failed the test on the seven names. `findOneChild` with `findLast` passes all 13: the test asks for a name that stands
once among the children, so it can't tell the first match from the last. The five files were not this task's to change.

**One line of the Acceptance isn't met, and wasn't before.** `corpus-docs-site` shows a cut in `measure.mjs` at line
235, before this task and after it: 6,139 tokens now, 5,864 before, and the cut is at 5,000. The new section and the
checklist line stand after it. Taking the cut away means moving about 1,100 tokens of other text into `references/`,
which this task doesn't own.

Owner steps: update the plugin, and run `npm ci` once at the root of a checkout before its next full check.
