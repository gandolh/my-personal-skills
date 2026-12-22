# Task 97: Diagnose hears a fault in plain words

**Depends on:** 89 (its two fault cases).

**Builder:** Sonnet: one description.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 from [a read of the session transcripts](../../wiki/transcript-review-2026-12-22.md), which says how each
number was counted. Line numbers are from that day.

## Context

`diagnose` loads on "debug this", "find the root cause" and "it works on my machine". People don't talk like that. In 12
sessions someone wrote that a thing stopped by itself, didn't show up, or refused a connection, and the skill never
loaded. Its four loads all came from inside agents.

## Decisions

All settled. None is open.

- **These phrases go in:** "can you check what happened", "it stopped by itself", "it doesn't show up", "what can be the
  issue", "connection refused".
- **These come out,** because the ones that stay cover them: "diagnose", "why does this fail", "this test fails
  sometimes" (the first sentence already says flaky).
- **The description doesn't get longer.** It is paid for in every session.
- **The two "Not for" clauses stay as they are.** The body doesn't change.
- **It is a patch release.** `diagnose` is not a front-door skill.

## Files you OWN

- `skills/diagnose/SKILL.md` (the description only)

## Files you must NOT touch

- `evals/`

## What to do

1. Change the description and compare its length with `measure.mjs`.
2. In a scratch repo with a small app that drops an item from its list, start fresh sessions with the two fault prompts
   of brief 89, three times each.

## Acceptance

- [x] `diagnose` loads in at least 4 of the 6 sessions. If not, say what loaded instead and leave the brief open.
- [x] A fresh session asked "add a search box to the list" doesn't load it.
- [x] The description is no longer than before. `npm run check` exits 0.

## Outcome (2026-12-22)

The description has the five new phrases and lost the three the brief names. It is 572 characters, from 576 (`measure.mjs`).
To pay for the phrases, the first sentence and two later ones are worded shorter. The "Not for" clauses and the body are as
they were. Released as v0.100.3, in the commit ending `(brief 97)`.

Seven fresh sessions with `claude -p` and `--plugin-dir` on the checkout, Opus 5.6, `--max-turns 3`, in a scratch app
whose list drops the newest item, about $1.13 in all:

| Prompt | `diagnose` loaded | Before (0.99.0) |
|---|---|---|
| `fault-missing` | 3 of 3 | 0 of 3 |
| `fault-stopped` | 3 of 3 | 3 of 3 |
| "add a search box to the list" | 0 of 1 | not run |

The three `fault-stopped` sessions ended on the turn limit, after the skill had loaded. The scratch app has no server log,
so these sessions show what loads and nothing about how the skill then works.

A first set of seven sessions, on a wording with a colon in it, gave the same results. `check-skills` refuses an unquoted
colon, so the sentence changed and all seven ran again. The table is the second set.

`npm run check` exits 0. No `claude plugin eval` was run.
