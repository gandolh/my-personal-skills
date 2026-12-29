---
title: The pane shows the machine's load
created: 2026-12-29
status: open
tags: [mods, brief-run]
---

# The pane shows the machine's load

From [the transcript review of 2026-12-29](../wiki/transcript-review-2026-12-29.md). Before each dispatch the controller of a brief run looks at the load and the free memory, by rule, with a
call of its own. In the week of the review the machine ran out of room four times with four builders at work, and
the cap on agents was changed about eight times by hand.

The pane could show two figures beside the limits: the load against the number of processors, and the free memory. A
person would see why the run holds back, and when a cap is too high.

Open, and the reason it is not a task yet:

- whether a mod can read the two figures at all (a file read on Linux, something else on macOS and Windows);
- whether the controller should get them from the mod, or go on reading them itself;
- how it looks at 40 columns, where the row under the tabs is nearly full. That needs a drawing.
