# Task 98: Stocktake counts what is used

**Depends on:** none.

**Builder:** Sonnet: one script with a settled output.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 from [a read of the session transcripts](../../wiki/transcript-review-2026-12-22.md), which says how each
number was counted. Line numbers are from that day.

## Context

`stocktake` asks for the last use of each skill (`skills/stocktake/references/rubric.md`, item 6). There is no script for
it, so a person or an agent searches the transcripts by hand, takes the file's date for the call's date, and leaves out
the agents. The last full stocktake was on 2026-11-13, at v0.48.0. Since then two agents and half of the verify gate went
unused, and nobody noticed.

Claude Code has `/skill-doctor`, which shows a person each skill's cost and use. A session can't run it or read it.

## Decisions

All settled. None is open.

- **`skills/stocktake/scripts/usage.mjs`** reads the transcripts under the user's `.claude/projects` folder and counts:
  - each skill: Skill calls and typed commands, apart for main sessions and agents, with the first and last date;
  - each agent type: runs, first and last date.
- **The date is the record's own timestamp,** not the file's.
- **It prints two more lists.** *Due:* skills that load by name only and haven't run for 60 days, or not in the window.
  *Never sent:* agents of this library with no run.
- **It says what the window is,** since old transcripts are deleted. "Not in the window" is never written as "never".
- **It prints names, counts and dates.** No text from a transcript, no project name, no path.
- **It skips a line fast:** only a line that holds `"Skill"`, `command-name` or `"Agent"` is parsed. It uses at most four
  workers.
- **`--json`** for the next stocktake to compare with. The page keeps the table, so the history outlives the transcripts.
- **Full mode runs it in step 1, quick mode doesn't.**

## Files you OWN

- `skills/stocktake/` (the script, its test, step 1 and 3 of `SKILL.md`, item 6 of the rubric)

## Files you must NOT touch

- The description of `stocktake`

## What to do

1. Write the script against small made-up transcripts: a Skill call, a typed command, an agent run, a skill's name in
   ordinary text (doesn't count), a broken line (skipped and counted).
2. Replace the search by hand in the rubric and the skill.

## Acceptance

- [ ] On the real transcripts its counts for three skills match a separate `grep` count. Show both.
- [x] It ends in under a minute on 5 GB. Quote the time.
- [x] Its output has no path and no project name.
- [x] `npm run check` exits 0.

## Outcome (2026-12-22)

- `skills/stocktake/scripts/usage.mjs` prints a table of the skills and one of the agents that ran, the skills not in the
  window in one line, then *due* and *agents with no run*. `--json` holds every row. Full mode runs it in step 1.
- A call counts once: a resumed session copies its earlier lines into a new file, so the call's own id is remembered.
  Names that aren't this library's (other plugins, a project's own skills and agents) are counted together without a
  name, because a name can give a project away. Claude Code's own agent types are named.
- **Time:** 4.7 GB in 20 files (made for the test, the disk cache emptied first) in 2.9 seconds with four workers.
- **Counts against `grep`:** on those files both give 132, 116 and 111 for three skills. On this machine's own four
  transcripts both give 2 agent runs and no Skill call.
- **Not done:** the same comparison on the owner's transcripts, which are the real ones the first acceptance line means.
  One command there: `node skills/stocktake/scripts/usage.mjs`.
