# Task 154: The guard's test counts the work of a whole answer

**Depends on:** none.

**Builder:** Sonnet: two tests in one file, with their counters given here.

**Before you start:** run `brief-board guide`.

Filed 2026-12-27 from this repo's open todos, which the owner had read and asked to be built: stored data stays as it
is, and nothing a person sees changes without an approved drawing. The code was read again before filing. Line numbers
are from that day.

## Context

The builders' fence looks at no more than eight sets of a variable, so that a long line gets its answer inside the
hook's ten seconds. The test that holds this can be fooled by a harmless change of the code, and no test holds the
work of a whole answer.

The cap is `SETS_TRIED` in `hooks/agent-guard.mjs:345`. The test "reads a line at most nine times for one variable" in
`hooks/hooks.test.mjs` hands `valueOf` a line in a `Proxy` and counts how often its first place is read. If `valueOf`
copied the line once and walked the copy, the counter would see one read, whatever the cap. The time of a whole answer
was held by a three-second limit until brief 141 took it out, because it measured the machine.

Both were tried on copies outside the repo:

| What is counted | With the cap | Without it | Without it, line copied |
|---|---|---|---|
| reads of the first place, 100 and 400 sets | 9, 9 | 103, 403 | 1, 1 |
| reads of the first command's `words`, 100 and 400 sets | 9, 9 | 102, 402 | 102, 402 |
| looks into a `Set` in a whole answer, 400 sets against 100 | 16.8 times | 63.2 times | not run |

The third row is the same on each run, because it is a count.

## Decisions

All settled. None is open.

- **The first test counts the reads of `words` on the line's first command,** because each walk reads the words of
  every command, in the line or in a copy of it. The bound stays: more than one and at most nine, at 100 and at 400
  sets.
- **A second test counts the looks into a `Set` during one call of `decide`,** on `H=npm & $H x; ` 100 and 400 times
  and then `H=heavy.sh; $H git push`. Each walk asks a `Set` for each word, so the count follows the work.
  `Set.prototype.has` is counted during the call and put back in a `finally`.
- **Four times the line is less than 32 times the work.** With the cap the work grows with the square (16), without it
  with the cube (64), and 32 is the middle between them.
- **The test also asserts that the counter saw at least one look for each command,** so that a code that asks no `Set`
  any more fails and doesn't pass.
- **No clock in either test,** and the guard's code doesn't change.
- **The line with 750 sets stays asserted as blocked.**
- **A patch version of the plugin,** because `npm run check` asks for one when a file under `hooks/` changes.

## Files you OWN

- `hooks/hooks.test.mjs` (that test and a new one beside it)
- the places that carry the plugin's version, as `npm run check` lists them

## Files you must NOT touch

- `hooks/agent-guard.mjs`, the other tests of the file

## What to do

1. Change the counter of the first test and add the second.
2. In a scratch copy, make `SETS_TRIED` infinite and see both fail. In a second copy, let `valueOf` also walk a copy
   of the line, and see both fail.

## Acceptance

- The outcome holds the failing output of both tests from both scratch copies.
- With three busy loops beside it, `node --test hooks/hooks.test.mjs` passes three times in a row.
- `git diff hooks/agent-guard.mjs` is empty.
- `npm run check` exits 0.

## Outcome (2026-12-27)

v0.106.9, a patch. `hooks/hooks.test.mjs` counts the reads of `words` on the line's first command, and has a second test that counts the
looks into a `Set` during one call of `decide`. `hooks/agent-guard.mjs` didn't change.

In a scratch copy with `SETS_TRIED` infinite both fail:

```
✖ reads a line at most nine times for one variable, however often the line sets it
  AssertionError [ERR_ASSERTION]: 100 sets: the line was read 102 times
✖ answers a line four times as long with less than 32 times the work
  AssertionError [ERR_ASSERTION]: 2031726 looks for 100 sets, 128486826 for 400: 63.2 times
```

In a second copy `valueOf` also walks a copy of the line. Both fail with the same numbers:

```
✖ reads a line at most nine times for one variable, however often the line sets it
  AssertionError [ERR_ASSERTION]: 100 sets: the line was read 102 times
✖ answers a line four times as long with less than 32 times the work
  AssertionError [ERR_ASSERTION]: 2031726 looks for 100 sets, 128486826 for 400: 63.2 times
```

The old test passed with no cap when `valueOf` made that copy after its search for the sets, and failed with "read 1 times" when it made it
before. The new ones fail for both. With the cap and the copied line both pass, so a harmless change of the code doesn't fail them. The
line with 750 sets is still asserted as blocked.

With three busy loops beside it, `node --test hooks/hooks.test.mjs` passed three times in a row, 72 of 72, at a load average of 13 to
20.

`npm run check:fast` exits 0. The full `npm run check` runs once for tasks 154, 155, 156 and 152 together, after the last of them; the
outcome of task 152 has its result. Owner step: update the plugin.
