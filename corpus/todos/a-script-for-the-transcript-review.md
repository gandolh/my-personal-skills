---
title: A script for the transcript review
created: 2026-12-29
status: open
tags: [scripts, stocktake]
---

# A script for the transcript review

From [the transcript review of 2026-12-29](../wiki/transcript-review-2026-12-29.md). Both reviews so far wrote their scanner from nothing, in a scratch folder: about ten small Python files
that read every transcript of a week and count turns, tokens, calls, waits, gates, hook blocks, compactions, skills
and what a person typed.

A script in the library would print the same tables in under a minute, and a third review would start from the
numbers. What the two reviews had to learn each time:

- an answer is counted once, by its id, and a transcript repeats it on several lines;
- an agent's transcript is in a folder beside its session's, with its type in a small file of its own;
- a call cut by a restart gets its result hours later, so a gap needs a cap;
- three workers read 700 files in 8 seconds, and one reads them in half a minute.

`stocktake` counts a skill's uses from the Skill tool and a person's command. It misses a skill that an agent reads
by path: 143 of 421 builders did that in the week, and 20 used the tool. The same script could give it that count.
Claude Code's `/skill-doctor` prints uses, last use and the tokens of seven days for each skill, and could stand
beside it as a second source.

To decide first: where it lives (`scripts/`, or `skills/stocktake/scripts/`), and that it prints numbers only. No
line of a transcript may reach a file in a repo.
