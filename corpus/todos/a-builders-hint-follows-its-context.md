---
title: A builder's hint to stop follows its context
created: 2026-12-29
status: open
tags: [agents, cost]
---

# A builder's hint to stop follows its context

From [the agents research of 2026-12-29](../wiki/agents-2026-12.md). The guard tells a builder at 90 calls and again
at 130 that it may end the brief as a part. Calls are a poor measure of how full a builder is. In the week of
2026-12-22, 67 of 418 builders passed 350k tokens, where Claude Code compacts, and only 53 passed 100 calls. A call in
a run of more than 100 calls cost 28k tokens, against 17k in a short one.

A hint that follows the conversation's size would speak at the right time. The hook gets the transcript's path with
every call, and the last answer in it carries the count of tokens that were read.

To find out first:

- what it costs to read the end of a long transcript on every call, and whether once in ten calls is enough;
- at which size a fresh builder is the cheaper way. A new one starts at about 28k tokens and needs about 19 calls
  before its first edit, so the answer is not "as early as possible";
- whether the hint should stay a hint. Task 99 chose a hint over a stop, because a stop in the middle of a step
  leaves a broken tree.
