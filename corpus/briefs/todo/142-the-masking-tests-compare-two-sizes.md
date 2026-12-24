# Task 142: The masking tests compare two sizes of a line and not seconds

**Depends on:** none.

**Builder:** Sonnet: three tests in one file, with the numbers given here.

**Before you start:** run `brief-board guide`.

Filed 2026-12-24 from this repo's open todos, which the owner had read and asked to be built: stored data stays as it
is, and nothing a person sees changes without an approved drawing. The code was read again before filing. Line numbers
are from that day.

## Context

Three tests of the session pane's masking pass only when some long lines are masked inside one or three seconds. They
have the same weakness as the gate's test in the todo: the limit measures the machine too. They are in no todo. They
were found by looking for other clocks, and none was seen to fail.

They are in `mods/session-panel/hooks/common/masking.test.ts`: lines 218-224 (three lines together, 3000 ms), 226-241
(twelve lines together, 3000 ms) and 250-257 (one line, 1000 ms). They guard the length bounds in the patterns of
`mods/session-panel/hooks/common/masking.ts`: without a bound, a pattern whose start repeats with no end reads the
rest of the line again at every start, so four times the line costs sixteen times the time.

A regular expression can't count its own steps, so here a comparison is the right measure. Measured outside the mod's
own engine, in Node 26 at a load average of 29, each line against a quarter of it, best of three:

| Code | Large against small |
|---|---|
| Today's masking, every line | 3.2 to 4.8 |
| Bounds taken out, the three lines that show it | 9.4, 13.3 and 14.5 |

## Decisions

All settled. None is open.

- **Each line is measured by itself,** at today's size and at a quarter of it, three times each, and the fastest of
  each three counts. A pause of the machine makes one run slow, and rarely all three.
- **The large one takes less than eight times the small one.** Four is a straight line and sixteen a square, and eight
  is the middle between them.
- **A line whose small size takes less than a millisecond is doubled in both sizes** until it doesn't, because a ratio
  of two tiny numbers says nothing.
- **Twelve lines in one sum become twelve checks,** each named by its line, so a failure says which pattern it is.
  Nothing gets weaker: today one slow pattern can hide under the sum of the others.
- **What a ratio can't see is a masking that is evenly slow.** That is left to the test kit's own time limit for a
  test, and the outcome note says how long that is.
- **No version:** only a test file changes.

## Files you OWN

- `mods/session-panel/hooks/common/masking.test.ts` (those three tests)

## Files you must NOT touch

- `mods/session-panel/hooks/common/masking.ts` and the other tests of the mod

## What to do

1. Print the ratio of each line first, in the mod's own test engine. It runs without a compiler for hot code, so its
   numbers can differ from the table. If a line of today's code is above 6 there, make both of its sizes larger, and
   say so in the outcome.
2. Write the helper and the checks. Keep the last check of the third test, that a piped secret is still masked.
3. In a scratch copy, take the length bounds out of the patterns and see the checks fail.

## Acceptance

- The outcome note holds the ratios of every line in the mod's engine, for today's code and for the scratch copy
  without bounds.
- At least three lines fail in the scratch copy.
- The file passes three times in a row with three copies of a busy loop beside it.
- `npm run check` in `mods/` exits 0, and `npm run check` at the root exits 0.
