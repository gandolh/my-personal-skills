---
title: Try a sweep over many repos as a workflow
created: 2026-12-29
status: open
tags: [improve, agents]
---

# Try a sweep over many repos as a workflow

From [the transcript review of 2026-12-29](../wiki/transcript-review-2026-12-29.md). Claude Code can run a script that
sends agents in a fixed order (the Workflow tool). It has a cap on agents at once, 16 unless the script sets one, and
it resumes a run that was cut: the agents that finished are not sent again.

An `improve` sweep over many repos has that shape: one read-only agent a repo, the same prompt, a result in a fixed
form, then one pass that ranks them. Today the controller sends each agent by hand and writes the ledger line itself.
In the week of the review a restart cut agents four times, and each time the controller rebuilt from the ledger what
was still owed.

To find out first, with three repos: whether a workflow's agent can be one of the installed agents with its hooks
(the docs name only the built-in kinds), whether its cap can be the run's, and what a resume costs.

A brief run is not the same shape. A builder's result decides what is sent next, and the gate between them is the
controller's.
