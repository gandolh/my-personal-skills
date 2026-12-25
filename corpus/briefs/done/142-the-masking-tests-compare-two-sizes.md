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

## Outcome (2026-12-25)

Only `masking.test.ts` changed, and no version. The three tests are sixteen now, one for each line, named by it. Each
takes the fastest of three runs at a quarter of the line and at the whole line, and the whole one takes less than eight
times as long. The check that a piped secret is still masked is a test of its own.

**The mod's engine is not Node, and the brief's sizes show nothing in it.** At today's sizes the lines of the copy
without bounds took as long as those of today's code, give or take, because the engine reads such a line in a straight
line up to about 300,000 characters. Above that it turns: one line went from 122 ms at 300,000 characters to 52 seconds at
320,000. It also skips a pattern whose fixed text isn't in the line at all. So two things differ from the brief:

- **Every line is 400,000 characters long, and its small one 100,000,** in place of the old 60,000 to 250,000.
- **Three lines end with the text a pattern needs:** the dots with `https://y`, the start of a token with
  `x-my-token: y`, the open JSON token values with `"value"`.

Two more lines were changed because their time was mostly noise, the case the brief's first step names. The webhook's
address came out at 6.6 to 10.6, so words follow it now. The word `key` came out at 6.6 once, and is four times as long.

**The ratios in the mod's engine,** large against small, in milliseconds. Today's code: one run of each size in a process
of its own. Before that, six runs of the test itself, three of them beside three busy loops: every line between 2.3 and
5.7. Without bounds: the 43 upper bounds that start at 0 or 1 taken out in a scratch copy.

| Line | Today | Ratio | Without bounds | Ratio |
|---|---|---|---|---|
| dots without spaces, and an address | 6.0, 23.7 | 3.9 | 6.4, 25.6 | 4.0 |
| the word key without spaces | 29.4, 116.4 | 4.0 | 28.7, 114.7 | 4.0 |
| the start of a token, and a header | 12.7, 48.9 | 3.9 | stopped after 420 s | above 8 |
| aws --value | 10.1, 41.9 | 4.1 | 9.6, 40.9 | 4.3 |
| variables with open fields | 7.5, 33.9 | 4.5 | 7.4, 34.2 | 4.6 |
| glab variable set | 15.3, 65.7 | 4.3 | 14.9, 63.0 | 4.2 |
| JSON with open token values | 23.9, 106.0 | 4.4 | 49.6, 21403.2 | **431.5** |
| JSON with open values after a secret's name | 33.4, 161.6 | 4.8 | 58.1, 30691.1 | **528.1** |
| a webhook's address | 7.0, 26.6 | 3.8 | 8.8, 40.2 | 4.6 |
| lines of a credentials file | 18.4, 75.4 | 4.1 | 28.0, 124.1 | 4.4 |
| --secret-string with escapes | 4.5, 20.2 | 4.5 | 7.6, 35.0 | 4.6 |
| a list with open values | 15.2, 54.7 | 3.6 | 21.4, 84.1 | 3.9 |
| escaped JSON in a body | 29.7, 98.5 | 3.3 | 88.7, 17654.8 | **199.1** |
| words echoed to a login | 83.8, 343.7 | 4.1 | 119.5, 487.6 | 4.1 |
| YAML values after a secret's name | 22.9, 100.2 | 4.4 | 40.8, 149.9 | 3.7 |
| many echo commands | 4.5, 19.7 | 4.3 | 6.4, 31.4 | 4.9 |

So three lines fail without the bounds, and a fourth ran for seven minutes and was stopped, which no small size explains.
A failing line is slow: the kit can't stop a pattern that is running, so a missing bound shows after minutes.

**What a ratio can't see** is a masking that is evenly slow. The kit fails a test that takes longer than its limit, five
seconds when the test names none. These name 60 seconds, so that a busy machine doesn't break them the way it broke the
old ones; the slowest took 2.4 seconds beside the busy loops.

**Under load.** The file passed three times in a row with three busy loops beside it, 26 tests each. It takes 8.5 seconds
in the full check.

`npm run check` exits 0 in `mods/` and at the root.
