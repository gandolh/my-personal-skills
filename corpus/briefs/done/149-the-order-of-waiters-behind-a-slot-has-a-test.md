# Task 149: The order of waiters behind a slot has a test

**Depends on:** none.

**Builder:** Sonnet: one test with a design that is given and tried.

**Before you start:** run `brief-board guide`.

Filed 2026-12-24 from this repo's open todos, which the owner had read and asked to be built: stored data stays as it
is, and nothing a person sees changes without an approved drawing. The code was read again before filing. Line numbers
are from that day.

## Context

`slot.sh` lets the agents of a sweep run one heavy command at a time. Waiters take turns in the order they came, so
that a later caller can't pass an earlier one. No test holds that order.

The order comes from the turn lock (`skills/improve/scripts/slot.sh:11`): the first waiter keeps it while it looks for
a free slot once a second (lines 13-20), and the others stand behind it. Without it the first waiter sleeps for a
second at a time, and whoever comes in that second takes the slot. The todo says that a test can't know when a later
caller has reached the lock, and asks for a file that the test can watch. It turns out that none is needed.

Tried in a scratch copy, ten rounds each: with the lock the order was right ten times, without it wrong ten times.

## Decisions

All settled. None is open.

- **The later caller starts only after the slot is free.** A holds the slot. B starts, and the test waits until B says
  that it waits. A ends. Only then C starts. B has to run before C.
- **This has no guess about time in it.** With the lock C can't pass B, however slow the machine is, because B holds
  the lock from before C exists. Without the lock C takes the free slot while B still sleeps.
- **Three rounds in the test,** because the wrong order is only very likely without the lock, and never possible with
  it. Each round takes about a second.
- **The script doesn't change.** A patch version of the plugin, because a file under `skills/` does.

## Files you OWN

- `skills/improve/scripts/slot.test.mjs`
- the places that carry the plugin's version, as `npm run check` lists them

## Files you must NOT touch

- `skills/improve/scripts/slot.sh` and the other tests of that file

## What to do

1. Write the test with the helpers that are there: `start`, `HELD` for A, `QUICK` for B and C, and `waiting` for B's
   word.
2. In a scratch copy, take the turn lock out of the script and see the test fail.

## Acceptance

- The outcome note holds the failing output from the scratch copy, with C before B.
- The test passes ten times in a row with three copies of a busy loop beside it.
- `npm run check` exits 0.

## Outcome (2026-12-25)

v0.106.6, a patch. `slot.test.mjs` has one more test, with the design the brief gives: A holds the slot, B says that it
waits, A ends, and only then C starts. B has to run before C, three rounds. The script didn't change.

In a scratch copy without the turn lock it fails in the first round, with C before B:

```
✖ a waiter keeps its turn: a command that comes once the slot is free runs after it (1077.137131ms)
  AssertionError [ERR_ASSERTION]: round 1
    actual: [ 'A start', 'A end', 'C start', 'C end', 'B start', 'B end' ],
    expected: [ 'A start', 'A end', 'B start', 'B end', 'C start', 'C end' ],
```

With the lock it passed ten times in a row with three busy loops beside it, at a load average of 13 to 22. One run takes
about six seconds: in each round the waiter looks once a second, and the wait is the script's own.

`npm run check` exits 0. Owner step: update the plugin.
