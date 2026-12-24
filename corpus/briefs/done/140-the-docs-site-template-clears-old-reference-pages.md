# Task 140: The docs-site template clears old reference pages

**Depends on:** none. Task 139 is built: the template starts Compodoc in the backend's folder and ends with
`check-reference-paths.mjs`.

**Builder:** Sonnet: one template line, three small rules in a script that has its tests, one gotcha.

**Before you start:** run `brief-board guide`.

Filed 2026-12-24 from the first site that took task 139's fix.

## Context

That site found three things task 139's template doesn't have yet.

- **Compodoc only adds and overwrites.** A page of a class that was deleted stays in `static/reference/backend/` and
  is published with the next build: 32 such pages in that site, 30 of them still carrying the build machine's path
  after the fix, which then failed its own check. The site's `ref:backend:gate` now empties the folder first.
- **A folder that exists and holds no file passes the check.** After `ref:backend` that means Compodoc wrote nothing.
  The site's copy of the check fails there, with a line that asks whether Compodoc ran. The template's copy exits 0
  for a missing folder, which is right for a site with no backend reference, and says "0 file(s)" for an empty one.
- **Two shapes of a path that `showsPath` doesn't see**, both noted by task 139's builder: a file address
  (`file:///srv/site/src/x.ts`: the character before the path is `/`), and a path that ends a sentence (`built in
  /srv/site.`: the full stop counts as the name going on).

## Decisions

- **`ref:backend:gate` empties the reference folder before Compodoc runs**, in a form that works on any machine: a
  one-line `node -e` with `fs.rmSync(…, { recursive: true, force: true })` before the `cd`. Not in the check script:
  the check reads, it doesn't delete.
- **An empty folder fails; a missing one passes.** Exit 1 with one line that names the folder and asks whether
  Compodoc ran. The missing-folder case keeps its exit 0 and its line.
- **A scheme's slashes start a path.** `://` straight before the path counts as a start; `docs//app/x.ts` still
  doesn't. **A full stop ends a path when nothing that belongs to a name follows it:** `/srv/site.` before a space, a
  quote, `<` or the end counts; `/srv/site.old/x.ts` and `/app.module.ts` still don't.
- **The gotcha says it in one more sentence** (existing sites take the emptying line too). `SKILL.md` changes only if
  a line there shows the template's scripts; it keeps no cut line and at most 4,900 on invoke.

## Files you OWN

- `skills/corpus-docs-site/references/package-scripts.json`, `references/check-reference-paths.mjs`,
  `references/test/check-reference-paths.test.mjs`, `references/gotchas.md`.
- The version, as a patch, in the places the check names; `docs/history.md`; `corpus/` for the closeout.

## Files you must NOT touch

- Any other skill; `references/domutils-compat/`; `hooks/`.
- No absolute path of a real machine and no account name in any file. The tests use made-up paths such as `/app` and
  `/srv/site`, and folders they make under the system's temp folder.

## What to do

1. Tests first, each seen to fail: the file address; the path at a sentence's end; the two that must still not match;
   an empty folder; and the template's `ref:backend:gate` run through npm over a folder that holds an old page, with
   the stand-in for Compodoc the existing template tests use: the old page is gone afterwards.
2. The three rules in the script, then the template line.
3. The gotcha's sentence. Measure `SKILL.md`.
4. Break each new rule once and name the test that caught it. `npm run check`; bump the version; close out; commit.

## Acceptance

- Through npm, the template's reference build over a folder with an old page leaves no old page.
- The check exits 1 on an empty folder and 0 on a missing one, each with its line.
- `showsPath` sees a file address and a path at a sentence's end, and still passes `docs//app/x.ts`,
  `/srv/site.old/x.ts` and `src/app.module.ts`.
- Every existing case of the test file passes unchanged.
- `SKILL.md` has no cut line and at most 4,900 on invoke. `npm run check` exits 0. No paid eval: one template line and
  three rules of a build check.

## Outcome (2026-12-24)

v0.106.3, a patch. The three rules are in `check-reference-paths.mjs`, the template's `ref:backend:gate` empties the
reference folder before the `cd`, and gotcha 15 shows the new line and says that existing sites take it too. `SKILL.md`
shows none of the template's scripts, so it didn't change: 4,891 tokens on invoke, no cut line. No paid eval ran.

**The rules, as built:**

- `://` straight before the path is a start. `https://app/x.ts` still doesn't show `/app`: there the path's own slash
  is the second of the two.
- A full stop goes on with a name when a letter, a digit, `.`, `_`, `~`, `-` or `/` follows it. The slash isn't in the
  decision's list: `/srv/site./x.ts` is a folder called `site.`, another path.
- The check counts files, so a reference folder that holds only empty folders fails as well. It looks before it
  computes the two strings, so the failure is one line for every home folder.

**The test** has 47 cases, before 35, and the 35 are unchanged: five more that `showsPath` sees, four more that it
doesn't, two empty folders, and the template's `ref:backend` through npm over a folder with a page of a deleted class.
Eight of the twelve failed on the old code. The other four are the shapes that must stay hidden; they passed before and
fail when a rule is made wider. Each rule was broken in a copy, once by taking it out and once by making it too wide,
and a test failed each time. Compodoc isn't installed here and wasn't run.

**Left open:** the folder is gone after the emptying step. If Compodoc then exits 0 and doesn't even make the folder,
the check finds none and passes, as the decision on a missing folder says. An empty folder fails only when Compodoc
made it.

Owner step: update the plugin. A docs site built from an older template takes the new line, and the check with its three
rules, in a task of its own.
