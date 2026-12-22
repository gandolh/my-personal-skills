# Task 90: One command verifies, scans and pushes a built brief

**Depends on:** 83 (it changes `verify-brief.mjs`).

**Builder:** Opus: it decides what may leave the machine.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 from [a read of the session transcripts](../../wiki/transcript-review-2026-12-22.md), which says how each
number was counted. Line numbers are from that day.

## Context

The library has a gate for a built brief: `scripts/verify-brief.mjs`, then `brief-auditor`, then a look at the risky
parts. In 436 builder runs since 2026-11-20 the first two never ran. The rule says "after every builder", nothing asks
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

- [ ] Each scratch case ends as decided, and the bare upstream is unchanged in every case that stops.
- [ ] The replay's share is in the outcome note, with the briefs. Under 15% or over 40% means the rule is off: adjust the
      patterns once and say what changed.
- [ ] `grep -rn "every builder\|on each brief" README.md skills/plan-split-dispatch` finds no rule about the auditor.
- [ ] `npm run check` exits 0.
