# Task 155: A raised length bound in the session panel's masking fails the lint

**Depends on:** none.

**Builder:** Sonnet: one lint entry with its selector given, and a helper of one test.

**Before you start:** run `brief-board guide`.

Filed 2026-12-27 from this repo's open todos, which the owner had read and asked to be built: stored data stays as it
is, and nothing a person sees changes without an approved drawing. The code was read again before filing. Line numbers
are from that day.

## Context

The session pane masks secrets with long regular expressions. Each has upper bounds on its gaps, because a gap without
one makes a long line take minutes. A bound that somebody raises a lot makes every line slow, and no test sees it.

The bounds are in `mods/session-panel/hooks/common/masking.ts`: 42 of them today, 500 at most, and one of 20,000 for
the text of a private key (line 93). The tests of brief 142 compare a line with a quarter of it
(`mods/session-panel/hooks/common/masking.test.ts`, "masking a line four times as long takes less than eight times as
long"). They see a bound that is missing. With a bound of 20,000 in place of 64 both sizes get slower alike, and the
ratio stays near four.

The same tests take the fastest of three runs. On a machine with many more busy programs than processors a good line
could come out above eight. That was read in the code and never seen: beside three busy loops every line stayed
between 2.3 and 5.7.

## Decisions

All settled. None is open.

- **The bounds are a lint rule and not a test,** because a pattern can't count its own steps and a clock would measure
  the machine. The rule reads the number, names the reason, and also runs in the fast check.
- **It is an entry of its own in** `mods/eslint.config.js` for `*/hooks/common/masking.ts`: `no-restricted-syntax`
  with `...restrictedSyntax` from `house-style/eslint.config.js` first, because an entry replaces the rule's earlier
  options, and then this selector:

  ```js
  const BIG = String.raw`/\{\d+,\s*(?:50[1-9]|5[1-9]\d|[6-9]\d\d|\d{4,})\}/`;
  const selector = `Literal[regex.pattern=${BIG}], TemplateElement[value.raw=${BIG}], Literal[value=${BIG}]`;
  ```

  Tried on the file with the repo's own parser, outside the repo: today it finds line 93 alone. With every 64 made
  20,000 it finds 13 places, and with one 500 made 501 it finds that one.
- **The limit is 500,** the largest one that a pattern tries at many places of a line. Each start of a pattern reads
  up to its bound, so the bound is what a character can cost.
- **The private key keeps its 20,000** with a disable comment on that line and its reason: a key's text is that long,
  and the pattern starts only at the fixed words in front of a key.
- **The ratio tests get more rounds only when a line would fail.** Three rounds as today. A ratio below eight passes.
  One above 32 fails at once, since no pause makes four into 32. Between the two, up to six more rounds, and the
  fastest of each size counts. The bound of eight stays, so no assertion gets weaker.
- **That second part is built only if the fault can be shown:** the file beside three times as many busy loops as the
  machine has processors, for as long as three runs of it take. If no line goes above eight, leave the helper as it is
  and say so.
- **No version of the mod:** nothing that ships behaves differently.

## Files you OWN

- `mods/eslint.config.js`, `mods/session-panel/hooks/common/masking.ts` (the one comment),
  `mods/session-panel/hooks/common/masking.test.ts` (the helper and the loop over the long lines)

## Files you must NOT touch

- `house-style/`, the patterns, the other tests of the file

## What to do

1. The lint entry and the comment. In a scratch copy raise one bound inside a regular expression, one in a text and
   one in a template, and see the lint fail for each.
2. In the same copy put an enum into `masking.ts` and see the house style's own message still come.
3. The run beside the busy loops, and then the helper or the sentence that nothing was changed.

## Acceptance

- The outcome has the lint's output for each of the three raised bounds and for the enum.
- The lint finds nothing on the unchanged patterns.
- The outcome names the highest ratio of the run beside the busy loops, with the number of loops and processors.
- If the helper changed: the same run passes three times in a row, and a scratch copy without the bounds still fails
  for the three lines that failed in brief 142.
- `npm run check` in `mods/` exits 0, and `npm run check` at the root exits 0.

## Outcome (2026-12-27)

No version. `mods/eslint.config.js` has the entry `mods/masking` with the brief's selector behind the house style's own. The private
key's line has its disable comment, and no pattern changed. The helper of the ratio tests changed, because the fault could be shown.

**The lint.** It finds nothing on the unchanged patterns, and found line 93 alone before the comment stood there. In a scratch copy, one
change at a time:

```
regular expression, {0,64} made {0,20000}
  97:3  error  Keep a pattern's length bound at 500 or less: ...  no-restricted-syntax
text, {0,40} made {0,600}
  13:3  error  Keep a pattern's length bound at 500 or less: ...  no-restricted-syntax
template, {0,64} made {0,501}
  25:3  error  Keep a pattern's length bound at 500 or less: ...  no-restricted-syntax
an enum at the end of the file
  355:8  error  Write a union of string literals, or an `as const` object, instead of an enum  no-restricted-syntax
```

With 500 in the regular expression it passes, with 501 it fails.

**The ratio tests beside 48 busy loops on 16 processors.** With the old helper each of three runs failed, one or two lines in each. The
highest ratio was 20.98 (the word key without spaces); the others above eight were 11.74, 9.87 and 8.55. No line failed in two runs.

**Six more rounds alone didn't mend it.** Two of three runs with them still failed, with three lines that stood at 10.79, 11.78 and 12.71
after the sixth round. A quarter of a line can end before the machine gives the processor to another program, and the whole line never does. So
the quarter's best time comes out at full speed and the whole line's never, however many rounds there are.

**So the quarter is read four times in a row, and its time is a fourth of that.** Both sizes then keep the processor for about as
long. This is the one thing that goes beyond the brief. The rest is as decided: three rounds, below eight passes, above 32 fails at once,
up to six more in between, the fastest of each size, and the bound of eight.

- The same run passed three times in a row, 26 tests each. Four times a line needed one more round, and never a second.
- On the quiet machine every line stood between 2.8 and 6.3.
- In a scratch copy without the bounds the three lines of brief 142 still fail, at 240, 414 and 205 times. That run had only these
  three of the long lines.

`npm run check:fast` exits 0 in `mods/` and at the root. The full check of both runs once for tasks 154, 155, 156 and 152 together, after
the last of them; the outcome of task 152 has its result.
