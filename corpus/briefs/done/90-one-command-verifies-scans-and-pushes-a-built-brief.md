# Task 90: One command verifies, scans and pushes a built brief

**Depends on:** 83 (it changes `verify-brief.mjs`).

**Builder:** Opus: it decides what may leave the machine.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 from [a read of the session transcripts](../../wiki/transcript-review-2026-12-22.md), which says how each
number was counted. Line numbers are from that day.

## Context

The library has a gate for a built brief: `scripts/verify-brief.mjs`, then `brief-auditor`, then a look at the risky
parts. In 432 builder runs since 2026-11-20 the first two never ran. The rule says "after every builder", nothing asks
for it at the moment it is due, and an auditor on every small brief costs about an eighth of the build again.

One step does happen each time: the push. The controller runs a small script that fetches, scans the outgoing commits
for machine paths and secrets, and pushes. It was copied by hand into seven run folders. If the gate sits in that step,
it runs.

## Decisions

All settled. None is open.

- **`scripts/ship-brief.mjs <repo> <base>`** does four things in order and stops at the first that fails:
  1. runs `verify-brief` on the range, passing `--gate`, `--flaky`, `--untouched` and `--no-audit` through;
  2. fetches, and stops if the branch is behind its upstream;
  3. scans every outgoing commit, message and added line, not only the brief's range;
  4. says whether the auditor is due, and why.
- **It pushes only with `--push`,** fast-forward, to the branch's own upstream. No upstream: it says so and exits 0.
- **The auditor is due** when the range touches sign-in, sessions, tokens, cookies, permissions, money, a database
  migration, a delete, a Dockerfile, a deploy script or a hook, or when `verify-brief` has a test-net or gate-scan hit.
  Then `--push` also needs `--audited "<the auditor's first line>"`, which it prints with the result.
- **Otherwise the auditor isn't due.** "Every builder" goes away in the README, `plan-split-dispatch` and its reference.
- **The scan** uses `denyPatterns` and `VERIFY_BRIEF_DENY`, plus private keys and the common token shapes. A hit stops
  the push. `--reviewed <n>` lets exactly n hits through, so a new one still stops it.
- **`SHIP_GIT`** names a git wrapper for fetch and push, for a machine whose credentials need one.
- **It never forces, never tags and never touches the board.**

## Files you OWN

- `scripts/ship-brief.mjs`, `scripts/ship-brief.test.mjs`
- `README.md` (the agents table and the line under it), `skills/plan-split-dispatch/SKILL.md` (step 7 and "The verify
  gate"), `skills/plan-split-dispatch/references/review-and-verify.md`

## Files you must NOT touch

- `scripts/verify-brief.mjs`, except to export what this script reads. `agent-sources/`, `hooks/`

## What to do

1. Build it against scratch repos with a bare upstream: clean, behind, a path in an old outgoing commit, a secret in a
   message, no upstream, an auditor due without `--audited`.
2. Replay the auditor rule over the last 40 closed briefs of three repos and list which would be due.
3. Replace the "every" rule in the three places. Shorten them; don't add.

## Acceptance

- [x] Each scratch case ends as decided, and the bare upstream is unchanged in every case that stops.
- [ ] The replay's share is in the outcome note, with the briefs. Under 15% or over 40% means the rule is off: adjust the
      patterns once and say what changed.
- [x] `grep -rn "every builder\|on each brief" README.md skills/plan-split-dispatch` finds no rule about the auditor.
- [x] `npm run check` exits 0.

## Outcome (2026-12-22)

- `scripts/ship-brief.mjs` runs `verify-brief`, fetches, scans every outgoing commit and says whether the auditor is due,
  in that order, and stops at the first that fails. With `--push` it sends the commit it scanned, by its hash, to the
  branch's own upstream, and never a tag, even where git is set to push them along.
- **Two lines of `verify-brief` don't stop it by themselves.** A test-net loss makes the auditor due, as decided, so it
  can't also end the run. A diff-grep hit is left to the scan, which reads the same lines and more and takes
  `--reviewed`; it still stops when that commit is already out. `--reviewed 2` with one hit stops too.
- The scan reads the message and the added lines of each commit, merges included, and prints the place and the kind, never
  the text. Files git calls binary are counted and named as not read.
- With no upstream it scans the brief's own range and exits 0.
- **The auditor rule, over the last 40 closes of this repo: 7 due (17.5%),** inside the 15 to 40% the brief asks for, so
  the patterns stayed as they were: 20, 23, 26, 32, 44, 53 and 67. Three touch hooks, four have a test-net loss or a gate-scan
  hit, one deletes files. Tests, markdown, theme tokens and React's `use…` hooks don't count as risky.
- **Not done:** the replay over two more repos, which were not on the machine that built it. An app with sign-in and a
  database will be due more often than this library.
- "Every builder" is gone from the README, `plan-split-dispatch` and its reference, and the reference is no longer than it was.
