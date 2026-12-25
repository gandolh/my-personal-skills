# Task 141: Two tests of the gate count the work and no longer the time

**Depends on:** none.

**Builder:** Sonnet: two tests and one added `export`.

**Before you start:** run `brief-board guide`.

Filed 2026-12-24 from this repo's open todos, which the owner had read and asked to be built: stored data stays as it
is, and nothing a person sees changes without an approved drawing. The code was read again before filing. Line numbers
are from that day.

## Context

The gate has a test that passes only when an answer comes inside three seconds. On a busy machine it took 3329 ms and
failed with nothing wrong in the code. A second test in the gate measures time in the same way.

**The first** is "answers a line that sets one variable hundreds of times, and still reads the sets before a call"
(`hooks/hooks.test.mjs:890-894`, `performance.now() - started < 3000`). It guards the cap `SETS_TRIED = 8`
(`hooks/agent-guard.mjs:345`). For each command of a line that starts with a variable, `valueOf`
(`hooks/agent-guard.mjs:348`) looks for the sets before it with `settersOf` (line 308) and walks through the line once
for each of the last eight with `reaches` (line 323). Without the cap it would walk once for every set.

Counted with a script outside the repo, how often one question about the last command reads the line from its start:

| Sets on the line | With the cap | Without it |
|---|---|---|
| 100 | 9 | 103 |
| 400 | 9 | 403 |

The todo's other idea, comparing two sizes by time, doesn't work here. With the cap a line four times as long takes 16
times as long (one walk a command, and four times the commands), and without the cap 33 to 40 times: too near each
other for a clock.

**The second** is in the same gate and in no todo. It was found by looking for other clocks. The test that runs two
steps side by side (`house-style/test/check.test.mjs:71-82`) lets both sleep 700 ms and asserts that they ended less
than 400 ms apart. Read in the code; it was not seen to fail.

## Decisions

All settled. None is open.

- **The first test counts reads.** `valueOf` gets an `export`. The test gives it the parsed line (`parseShell` is
  exported) in a `Proxy` that counts how often the first command of the line is read, because every walk starts there.
- **One question reads the line nine times at most:** once to find the sets and eight times for the walks. The test
  holds it at 100 and at 400 sets, asked for the last command of the line.
- **The counted line is `H=npm & $H x; ` that many times and then `H=heavy.sh & $H git push`.** Every set in it is in
  the background, so none of them reaches the last command and no walk ends the search early.
- **The line with 750 sets stays asserted as blocked,** without a clock. A real endless run is stopped by the hook's
  own limit.
- **The cap and the guard's answers don't change.** The `export` changes nothing that runs.
- **The two steps of the second test wait for each other.** Each writes its own file, then waits until the other's
  file is there and ends with code 1 after 20 seconds without it. Steps that run one after the other can never pass,
  on any machine.
- **A patch version of the plugin,** because a file under `hooks/` changes. The house style's version stays: its tests
  aren't shipped.

## Files you OWN

- `hooks/agent-guard.mjs` (the word `export` on `valueOf`, nothing else)
- `hooks/hooks.test.mjs` (that one test)
- `house-style/test/check.test.mjs` (the steps `slowa` and `slowb`, and their test)
- the places that carry the plugin's version, as `npm run check` lists them

## Files you must NOT touch

- `house-style/bin/check.mjs`, `hooks/stop-check.mjs`, and every other test in the two files

## What to do

1. Write the counting test and see it pass. In a scratch copy, make `SETS_TRIED` infinite and see it fail.
2. Keep the 750-set line in a test of its own, without the clock.
3. Change the two steps so that they wait for each other. In a scratch copy, run them one after the other
   (`run("slowa", "slowb")`) and see the first one end with code 1.
4. Search the two folders for other tests that assert a time: `grep -rn "performance.now\|Date.now" hooks
   house-style/test`. Name what you find in the outcome note and leave it.

## Acceptance

- The outcome note holds the output of both tests failing in the scratch copy, one with the cap taken out and one with
  the steps one after the other.
- With three copies of a busy loop running beside it, `node --test hooks/hooks.test.mjs` passes three times in a row.
- No assertion in the two changed tests reads a clock.
- `npm run check` exits 0.

## Outcome (2026-12-25)

v0.106.5, a patch. `valueOf` in `hooks/agent-guard.mjs` has the word `export` and nothing else changed there.

**The guard's test is two tests now.** The line with 750 sets is still asserted as blocked, without a clock. The new one
asks once for the last command of a line whose sets are all in the background, and counts how often the first command
is read: nine times at 100 sets and at 400. In a scratch copy with `SETS_TRIED = Infinity` it fails:

```
✖ reads a line at most nine times for one variable, however often the line sets it
  AssertionError [ERR_ASSERTION]: 100 sets: the line was read 103 times
```

The test also asserts that the counter saw more than one read, so a counter that sees nothing fails too.

**The two steps side by side** write their marker first and then wait for the other's: 400 looks, 50 ms apart, and then
code 1. Two ways of running them one after the other fail. The two steps as two groups:

```
FAIL slowa (20.3 s)
ok   slowb (0.2 s)
--- slowa failed with exit 1.
```

And a runner in the scratch copy that takes a group's steps one by one:

```
✖ runs the steps of `a+b` side by side: each waits for the other's marker, and both finish (20460.942711ms)
  1 !== 0
```

The markers held the time only for the old assertion, so they are empty files now.

**Under load.** With three busy loops beside it, `node --test hooks/hooks.test.mjs` passed three times in a row, 71 tests
each.

**Other clocks:** after the change, `performance.now` and `Date.now` stand nowhere in `hooks/` or `house-style/test`.

`npm run check` exits 0. Owner step: update the plugin.
