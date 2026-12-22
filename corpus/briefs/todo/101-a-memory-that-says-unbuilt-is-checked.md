# Task 101: A memory that says "unbuilt" is checked

**Depends on:** none.

**Builder:** Sonnet: one read-only script.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 from [a read of the session transcripts](../../wiki/transcript-review-2026-12-22.md), which says how each
number was counted. Line numbers are from that day.

## Context

The agent's memory for the estate's workspace held 119 notes on 2026-12-22. They named 50 briefs as not built. 35 of those
were done, in 10 notes. A session that trusts such a line plans finished work again, or tells the owner that it is still
waiting. The brief's folder and the board both have the true state; the note is a copy that nobody updates.

## Decisions

All settled. None is open.

- **`scripts/check-memory.mjs <memory folder> <workspace folder>`** reads and reports. It writes nothing.
- **What it reports,** each with its file and line:
  1. a sentence that calls a brief unbuilt, not built or not started while the brief is in `done/` or `superseded/`;
  2. a double-bracket link with no note behind it;
  3. a note that `MEMORY.md` doesn't list, and a line in `MEMORY.md` whose file is gone.
- **A brief is found by a repo's name followed by a number or a range,** such as "atrium 51-52". A repo is any folder up to
  two levels down that has `corpus/briefs/`. Other names for a repo come from `--alias old=folder`.
- **A number it can't place is counted, not reported.** The last line says how many claims it checked, how many were wrong
  and how many it couldn't place.
- **Exit 1 when it finds something,** 0 when clean, 2 when a folder is missing.
- **The rule that stops new ones is one line in `corpus-flow` §4,** where it says what goes in the agent's memory: a memory
  may name a brief, never its state. The line replaces words; §4 doesn't grow.
- **`brief-run` (92) runs it at the wrap-up.** If 92 is still open when you finish, its text already says so.

## Files you OWN

- `scripts/check-memory.mjs`, `scripts/check-memory.test.mjs`
- `skills/corpus-flow/SKILL.md` (§4, one line), `README.md` (the script's row)

## Files you must NOT touch

- Any real memory folder. `skills/stocktake/`

## What to do

1. Build it against a made-up memory and a made-up workspace: a true claim, a wrong one, a range that is half done, a repo
   named by an alias, a number with no repo, a dead link, a note that isn't listed.
2. The session runs it on the copy of the memory from before the clean-up of 2026-12-22, and gives you the output.

## Acceptance

- [ ] On that copy it reports at least 32 of the 35 wrong claims, and at most 3 of its reports are wrong when checked by
      hand. The outcome note has the two counts and no text from the memory.
- [ ] It finishes in under 5 seconds on 120 notes and 40 repos.
- [ ] `wc -c skills/corpus-flow/SKILL.md` is no higher than before.
- [ ] `npm run check` exits 0.
