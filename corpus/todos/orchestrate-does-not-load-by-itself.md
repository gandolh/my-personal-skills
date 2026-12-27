---
title: orchestrate does not load by itself
created: 2026-12-22
status: done
tags: [skills, evals]
---

# orchestrate does not load by itself

Done 2026-12-27 by [task 152](../briefs/done/152-skip-the-plan-means-no-route-plan.md): the second answer below, on the owner's call.

[Task 143](../briefs/done/143-two-orchestrate-cases-get-the-repo-their-scenario-describes.md) gave both cases a repo and ran
them three times each on 2026-12-25 ([the results](../wiki/evals.md)). The first prompt is settled: with a corpus there,
`corpus-flow` loads three times of three. The second still loads `orchestrate` in none of three.

## What is left

For "Skip the plan, I don't need a Route Plan. [...] Go." the agent read `corpus/routing.md` by itself and went straight to
`plan-split-dispatch`, which that page names. Two answers are possible, and they exclude each other:

- **The gate is mandatory,** as the scenario says. Then the description has to win against a routing page that names the next
  skill, and the page itself may be the better place for the sentence, because every run read it.
- **A person who says "skip the plan" may skip it.** Then the scenario and the skill's text change, and the case accepts
  `plan-split-dispatch`.

## Before task 143

In the triggering eval of 2026-12-22 ([the results](../wiki/evals.md)) `orchestrate` loaded only when it was named: 3 of 3 then,
0 of 3 for "Note that we should rate-limit the export endpoint, I want to come back to it next week", and 0 of 3 for "Skip the
plan, I don't need a Route Plan. Add rate limiting to the export endpoint, ...". The first prompt also accepts `corpus-flow`,
which didn't load either.

Settle first whether the case is fair. Its folder is empty: there is no `corpus/` to note anything in and no endpoint to
change. Run the two prompts in a scratch repo with a corpus. If the skill still doesn't load, the description is the brief. If
it does, the case needs a scaffold, as the numbering cases have.
