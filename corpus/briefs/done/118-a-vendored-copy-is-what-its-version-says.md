# Task 118: A vendored copy is what its version says

**Depends on:** none. It touches no library's source. Build it after
[task 117](117-a-theme-picked-in-one-tab-shows-in-the-others.md) and any other open brief that changes a library's
version, because its new test holds the versions they change.

**Builder:** Sonnet: two scripts and their tests.

**Before you start:** run `brief-board guide`.

Filed 2026-12-23 by the third improvements sweep over the estate's repos. The code was read again before filing. Line
numbers are from that day.

## Context

In the libraries repo. An app's copy of a library says a version, for example `push 1.1.0`. Nothing makes sure that
the code under it is that version's code.

It has gone wrong once. On 2026-12-20 `push` changed nineteen minutes after its first commit, and its version stayed
1.0.0 (`9b616a4`, then `aeef471`). Almanac and satchel had already taken the first build, so both have two different
`push 1.0.0` in their history. `npm run versions` showed no difference, because it reads only the first line of each
copy's README.

What was run in a copy of the repo on 2026-12-23:

| What was done | What happened |
|---|---|
| The library's source changed, its version didn't, and it was vendored again over the first copy | Exit 0. The same heading, other code |
| An app's copy was edited by hand, then vendored over | Exit 0. `versions` had shown nothing, and the edit was gone without a word |
| `import { hostname } from "node:os"` in the browser bundle of push | typecheck, lint, conventions and tests all pass |
| `package.json` names an entry file that doesn't exist | All pass. The build fails only when somebody vendors |
| An export removed from `theme` that its README promises | All pass |
| Two vendor runs of one library, 0.7 to 1.3 seconds apart, 70 pairs | 3 of 140 runs stopped with `ENOENT … packages/push/dist/push.js` and left an empty `vendor/push/` |

The last one comes from the shared `dist/`: each run deletes it first (`scripts/build-library.mjs:125`) while another
may be copying from it. Several agents work on this estate at a time, one in each app, so two runs can meet.

## Decisions

All settled. None is open.

- **A run of the vendor script builds into a temporary folder of its own** and removes it at the end, also after a
  failure. `buildLibrary` takes the output folder as an argument, with `packages/<name>/dist` as the default for `npm
  run build`.
- **It builds first, then compares, then writes.** A run that fails leaves the app's folder as it was.
- **The same version with other code stops the run.** When the copy's README says the version that is being vendored
  and one of its bundles differs from the new build, the script writes nothing, exits 1 and names the files. The
  message says that either the copy was edited or the library changed without a new version, and what to do: give the
  library a new version, or delete the copy's folder and vendor again.
- **No flag to go past it.** Deleting the folder is the way, and git shows what it did.
- **Only for the libraries in `packages/`.** Ward's copy goes out as its own repo made it.
- **`npm run check` builds every library in `packages/`,** in a new test file, into a temporary folder. It holds what
  `CLAUDE.md` leaves to review: a bundle whose name ends in `-server` doesn't import React, the first entry's bundle
  imports nothing from `node:`, the version is the same in `package.json`, at the top of the changelog and in the
  README's table, and the names exported by the `.d.ts` files are the names in the API blocks of the library's README
  (the blocks before "Using it"). They agree today.
- **`versions` stays as it is.** It lists, and the vendor script now makes its answer true.

## Files you OWN

- `scripts/build-library.mjs`, `scripts/vendor.mjs`, `test/build-library.test.ts`, `test/vendor.test.ts`, a new
  `test/libraries.test.ts`
- `README.md`: "Vendoring a library" and "Upgrading a consumer"
- `CLAUDE.md`: rules 4 and 5 (what is now checked), and the two lines in "Places that mislead" about a `packages/`
  that is still empty, which go

## Files you must NOT touch

- `packages/`, `ward/`, `vendor/`, `scripts/versions.mjs`, `scripts/checkouts.mjs`
- Every other repo. The tests write into a temporary folder with made-up checkouts, as they do today.

## What to do

1. Write the tests for the vendor script: other code under the same version, an edited copy, the same build twice
   (which passes and changes nothing), a new version over an old one, and a build that fails over an existing copy.
2. Give `buildLibrary` its output folder, and put the build before the write in `vendor.mjs`.
3. Add the comparison and its message.
4. Write `test/libraries.test.ts`. Break each rule once in a library and see the test fail, then put it back.
5. Update the README and `CLAUDE.md`.

## Acceptance

- Each of the first five rows of the table is stopped, by the vendor script or by the check. Say in the outcome which
  one stopped it.
- After a vendor run, `packages/<name>/dist` is as it was before, and nothing is left in the temporary folder.
- `npm run check` exits 0. Nothing deploys.

## Outcome (2026-12-24)

Built in the libraries repository, the commit ending in `(brief 118)`. `npm run check` exits 0 there. No file under
`packages/` changed, no app was touched, and there is no plugin version for this.

**What stops each row of the table now:**

| Row | Stopped by | What it says |
|---|---|---|
| The source changed, the version didn't | the vendor script, exit 1 | "the copy says push 1.1.1, and so does this build, but the code is not the same (push-server.d.ts, push-server.js)", then the two causes and the two ways on |
| An edited copy | the vendor script, exit 1 | the same, naming `push.js` |
| `node:os` in the browser bundle | the check | "keeps Node's own modules out of its first bundle" fails with `push.js: expected [ 'node:os' ]` |
| An entry file that doesn't exist | the check | the build in `test/libraries.test.ts` fails: `"library.entries[1]".entry names no file` |
| An export removed that the README promises | the check | "exports the names its README documents" fails and lists the name |
| Two runs close together | nothing to stop | 70 pairs, 0.7 to 1.3 seconds apart: 0 of 140 runs stopped, every copy whole. The old script on the same afternoon: 1 of 140, with an empty copy |

**The vendor script** builds, compares, then writes only the files that differ, the README last. The same build again
writes nothing and says so. A bundle that is missing from the copy counts as different. The folder in the app is made
after the build, so a failed first run leaves no empty `vendor/`.

**`test/libraries.test.ts`** reads imports and exports with TypeScript's parser. It also refuses a Node module without
the `node:` prefix: `import { hostname } from "os"` builds without a warning, so the first form of the test missed it.

**Tests.** Eight new ones for the two scripts, seven of which failed before the change; the eighth, a new version over an
old one, worked already. Four for each library. Then ten breaks of the scripts and nine of a library, all caught, in a
copy of the repository, so that nobody vendored from a broken one.

**The copies in the apps** were compared with the build, reading only: the six copies of push 1.1.1 are this build, byte
for byte. The copies of `theme` are at 1.0.0 and 1.1.0, so 1.2.0 goes over them.

**Good to know:** a newer rollup or TypeScript can write other code from the same source. The vendor script then stops
for a copy of the same version, and deleting the copy's folder is the way on.

**Not in the commit:** the lines for the libraries' `CLAUDE.md` (rules 4 and 5, and the two lines about an empty
`packages/`). They are handed over as a patch, to be applied on their own.

Owner steps: push libraries.
