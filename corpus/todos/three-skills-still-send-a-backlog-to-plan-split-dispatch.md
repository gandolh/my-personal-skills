---
title: Three skills still send a backlog to plan-split-dispatch
created: 2026-12-22
status: open
tags: [skills]
---

# Three skills still send a backlog to plan-split-dispatch

Brief 92 moved the rules for a run over many briefs into `brief-run` and was not allowed to touch the skills that name the
old place. `plan-split-dispatch` points on to the new skill, so nothing breaks; the reader takes one step too many.

- `skills/corpus-flow/references/workflow-steps.md`, §4, step 2: "`plan-split-dispatch` wave-mode writes one at a wave
  boundary". It is `brief-run`'s wrap-up now, and there are no waves. §2b also says that `plan-split-dispatch` "puts a
  waiting brief in a wave".
- `skills/improve/SKILL.md`, step 6: "the dependency ordering in wave mode", and "`plan-split-dispatch` for a batch".
- `skills/grill-me/SKILL.md`, near the end: "`plan-split-dispatch` to build them".
- `skills/stocktake/SKILL.md`, "Scenarios": the front-door skills are six now, with `brief-run`.

A patch: words only, and no description changes.
