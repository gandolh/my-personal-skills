---
title: A three-second test fails on a busy machine
created: 2026-12-24
status: promoted
tags: [hooks, tests]
---

# A three-second test fails on a busy machine

Promoted on 2026-12-24 to [task 141](../briefs/done/141-two-gate-tests-count-the-work-and-no-longer-the-time.md) and
[task 142](../briefs/todo/142-the-masking-tests-compare-two-sizes.md).

`hooks/hooks.test.mjs`, "answers a line that sets one variable hundreds of times, and still reads the sets before a
call", passes only when the call returns inside 3000 ms of wall-clock time. It guards against an answer that grows
with the square of the line. On 2026-12-24 it took 3329 ms and failed the gate while three other heavy jobs ran (load
average near 26); a minute later, alone, it passed.

The limit measures the machine as well as the code. Options: count the work (how many times the reader visits a set)
instead of the time; or compare two sizes and assert the ratio, which a busy machine slows equally. Raising the
number only moves the day it fails.
