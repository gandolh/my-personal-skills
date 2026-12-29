---
title: The controller makes 19 turns for each builder
created: 2026-12-29
status: open
tags: [brief-run, cost]
---

# The controller makes 19 turns for each builder

From [the transcript review of 2026-12-29](../wiki/transcript-review-2026-12-29.md). In the week of 2026-12-22 the sessions that ran the brief runs made 19 turns for each builder they sent, and
each turn re-read 253k tokens on average. Those turns re-read about 60% of what the builders themselves re-read, on
the model with the tightest limit.

What the turns are, read in the ledgers and not counted one by one: a look at the load, the order's text, the gate,
the auditor, the push, the board, the ledger line, and a line to the owner.

Three things stand behind it, and each could become a task:

- **The run's helpers are not in the library.** The run uses scripts that queue the gate, hold heavy commands to a
  number of slots, make and remove a worktree, write an order and push. They live in a run's scratch folder and are
  copied from run to run. The gate itself ran from a copy of the library two minor versions old. In the library they
  would be tested, and one call could do a whole hand-back: gate, auditor's verdict, push, board, ledger line.
- **The library doesn't know the worktree way.** The owner allowed builders side by side in worktrees on 2026-12-27,
  and the run works that way. `brief-run` still says one builder a repo, and `agent-sources/brief-builder.md` says no
  branches and no worktrees. The machine's notes carry the rule for now.
- **The conversation is large when it is re-read.** A smaller compaction window (`claude --autocompact`,
  `/autocompact`, or `autoCompactWindow` in the settings) trades more compactions for a smaller average. By the
  review's ratios 200k to 250k comes out about a tenth under today's. A `SessionStart` hook with the `compact` matcher
  could put the ledger's last lines back after each compaction, so that a smaller window loses nothing the run needs.

To decide first: which of the helpers are the same on every machine, and which belong in the machine's notes.
