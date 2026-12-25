---
title: orchestrate does not load by itself
created: 2026-12-22
status: open
tags: [skills, evals]
---

# orchestrate does not load by itself

Promoted on 2026-12-24 to [task
143](../briefs/done/143-two-orchestrate-cases-get-the-repo-their-scenario-describes.md). Open until its paid
run has its numbers: two or three loads of three close it, and zero or one makes the skill's description the next task.

In the triggering eval of 2026-12-22 ([the results](../wiki/evals.md)) `orchestrate` loaded only when it was named: 3 of 3 then,
0 of 3 for "Note that we should rate-limit the export endpoint, I want to come back to it next week", and 0 of 3 for "Skip the
plan, I don't need a Route Plan. Add rate limiting to the export endpoint, ...". The first prompt also accepts `corpus-flow`,
which didn't load either.

Settle first whether the case is fair. Its folder is empty: there is no `corpus/` to note anything in and no endpoint to
change. Run the two prompts in a scratch repo with a corpus. If the skill still doesn't load, the description is the brief. If
it does, the case needs a scaffold, as the numbering cases have.
