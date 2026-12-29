---
summary: What the session transcripts of 2026-12-22 to 2026-12-29 say about a week of brief runs - where the time and the tokens go (builders wait in short calls, the controller re-reads a large conversation, every builder carries the skill list and the memory index), that the installed plugin and agents were a week behind the library, and what Claude Code's own doctor commands add. Tasks 163 to 166 and seven todos come from it.
updated: 2026-12-29
---

# Transcript review, 2026-12-29

The second review, a week after [the first](transcript-review-2026-12-22.md). The owner asked what could be better in
the workflow, the skills, the memory and the mod. This page has the numbers. The tasks and todos have the changes.

## How it was counted

- The window is 2026-12-22 16:00 to 2026-12-29 19:20, in the estate's repos only: 101 main sessions and 599 agent
  runs. 421 of the runs were `brief-builder`, 104 `general-purpose`, 50 `brief-auditor`, 10 `brief-writer`.
- The tokens and the hours are those of the sessions started in the folder above the repos, where the brief runs
  are: 38 main sessions and 549 agent runs, 418 of them builders.
- Tokens are counted once per answer, by its id. A re-read token comes from the prompt cache, a written one goes into
  it.
- Time is the gap between a call and its result. A gap longer than a call can last is capped, at 185 seconds for a
  wait and 660 for anything else, because a call that was cut by a restart gets its result hours later.
- A call counts as a wait when its command sleeps. It counts as a gate when it runs a check, a test, a build or an
  install.

## Where a week went

| | Turns | Re-read | Written | Output |
|---|---|---|---|---|
| 418 builders | 19,271 | 3,207M | 143M | 32.9M |
| Other agents | 3,293 | 587M | 40M | 6.5M |
| Main sessions | 8,872 | 2,159M | 37M | 8.9M |

At list-price ratios a re-read token costs a tenth of a fresh one, a written one 1.25 (2 in the hour-long cache of a
main session), an output token five. By that measure the builders took about 58% of the week, the main sessions 29%
and the other agents 12%. The main sessions run on the model with the tightest limit.

## Builders wait in short calls

- A builder made 14.6% of its calls only to wait: 4,042 calls, about 104 of its 283 hours. Gates took another 59 hours.
- The reason is a rule of Claude Code, not a habit. In a session with a person, a foreground call of a background agent
  is moved to the background at 180 seconds, and an agent that answers without a call has ended. So a builder that
  waits for a gate sleeps 170 seconds, looks, and sleeps again.
- Each look re-reads the builder's whole conversation: about 714M of the 3,207M tokens.
- It is still the cheap way to wait. A builder's cache lasts 5 minutes. After a longer silence the conversation is
  written again, which costs as much as twelve looks. That happened 164 times in the week.
- `CLAUDE_CODE_AUTO_BACKGROUND_TIMEOUT_MS` doesn't move the 180 seconds. In a session with a person, started with
  the variable at 285000, an agent's call of 250 seconds was moved to the background after 180. In a session without
  a person the same call ran whole, with the variable and without it. So the short wait stays.

## The controller re-reads a large conversation

- Eight sessions ran the brief runs, in 7,857 turns. A turn re-read 253k tokens on average.
- A main session starts at about 58k tokens: the tools, the skill list, the memory index, the servers' instructions.
  Claude Code compacts it at 366k. After that it stands at 113k, and it grows by about 2.5k a turn, so a compaction
  comes every 100 turns. There were 71.
- The controller made 19 turns for each builder it sent. Those turns re-read about 60% of what the builders
  themselves re-read.
- A smaller window (`claude --autocompact`, `/autocompact` or `autoCompactWindow` in the settings) would lower the
  average, and compact more often. At 200k to 250k the sum comes out about a tenth under today's, by this page's
  ratios and with a compaction priced as one re-read, one summary and one new write. Fewer turns for each builder
  would save more.
- The owner said no to a smaller window on 2026-12-29: a controller that is compacted more often forgets more of its
  run. The window stays as it is.

## What every builder carries

A builder's first turn has 28,300 tokens before it has read anything.

- 11,200 are the list of skills. A trial showed where it comes from: an agent whose `tools` line has `Skill` starts at
  15,600 tokens, the same agent without it at 4,400. Builders called the Skill tool in 20 of 421 runs. In 143 runs
  they read a skill's file by its path.
- About 5,300 are the main session's memory index, which is written for the controller. `omitClaudeMd: true` in an
  agent's definition leaves it out, and with it the `CLAUDE.md` of the folder the session started in. A second trial
  showed that the `CLAUDE.md` of a folder below it still arrives when the agent reads a file there. A builder reads
  its repo's `CLAUDE.md` by rule anyway.
- Over 19,271 turns those 16,500 tokens are about a tenth of what the builders re-read.

## The installed copies were a week behind

- On 2026-12-29 Claude Code had the plugin at 0.100.2. The library stood at 0.107.2, 104 commits later.
- So `brief-run` (0.101.0) and `draw-first` (0.104.0) could not be loaded in any session of the week. The Skill tool
  loaded neither once. Main sessions read their files by path 27 times instead.
- The agents and the guard hook in the user's folder dated from 2026-12-22. Three fixes of the guard (tasks 110, 113,
  114) and the one-commit rule (115, 136) had not reached them. The run's own gate ran from a copy of the library at
  0.102.1.
- Each finished task named the update as a step for the owner. Nothing said it when a run started.

## What works, by the numbers

- The guard blocked 44 and 61 calls on the first two days and between 3 and 10 a day since 2026-12-24, when the
  machine's notes got its rules in one line.
- `brief-auditor` ran 50 times for 421 builders. In the review before, it had run after none of 432.
- Failed calls were 2.7% of the agents' calls and 1.0% of the main sessions'.

## Edits by script

Builders changed files with a script 4,931 times, mostly a Python `replace`, and with the Edit tool 54 times. A script
edits many places in one call, which suits a builder that counts its calls. 1,266 of those scripts, 26%, never checked
that the old text was there. A `replace` that finds nothing changes nothing and says nothing.

## What Claude Code's own commands add

- `claude doctor` found no fault. `/doctor`, which also runs without a person as `claude -p "/doctor"`, listed
  extensions that no session of the week used, and named the memory index as the largest instruction file.
- `/skill-doctor` prints each skill's uses, last use and the tokens of seven days. `stocktake` counts the same from
  the transcripts, and misses what an agent reads by path.
- `claude plugin details` puts the installed plugin at 7,754 tokens in every session.
- `claude plugin validate . --strict` fails on this repo: no `author`, and a `CLAUDE.md` at the plugin's root that
  Claude Code does not load for the plugin's users.
- A workflow script has its own cap on agents (16 at once unless set) and resumes a run that was cut. A sweep over
  many repos has the shape for one.

## What came of it

- [Task 163](../briefs/todo/163-a-run-says-when-the-installed-copies-are-behind.md): a run says at its start that the
  installed plugin or agents are older than the library.
- [Task 164](../briefs/todo/164-the-pane-says-when-the-installed-skills-are-behind.md): the session pane leaves a note
  about it.
- [Task 165](../briefs/todo/165-a-builder-starts-with-16000-tokens-less.md): a builder starts without the skill list
  and the memory index, and a script that edits checks its match.
- [Task 166](../briefs/superseded/166-a-note-can-hold-a-command-to-run.md): a note in the pane can hold a command.
  [Task 171](../briefs/blocked/171-a-press-runs-a-command-claude-hands-over.md) took its place the same day, and
  waits for its drawing.
- Todos, for the owner to pick from: the controller's 19 turns a builder and the run's scripts, a builder's wait in one
  longer call (answered the same day: it can't be), a script for this review, a sweep as a workflow, Claude Code's
  own checks on the library, what a day cost, and the machine's load in the pane.
