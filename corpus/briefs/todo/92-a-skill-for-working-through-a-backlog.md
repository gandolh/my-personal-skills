# Task 92: A skill for working through a backlog

**Depends on:** 89 (the prompts it is measured with), 90 (the gate), 91 (the local file). If 81 is still open when this
starts, move the text 81 names as it stands and correct 81's file list.

**Builder:** Opus: it splits a front-door skill in two.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 from [a read of the session transcripts](../../wiki/transcript-review-2026-12-22.md), which says how each
number was counted. Line numbers are from that day.

## Context

Working through the todo briefs is what this library is used for most: about 27 sessions in six weeks. The rules for it
are a mode inside `plan-split-dispatch`, whose description leads with splitting one coding task into chunks. People say
"work on the briefs", "continue the briefs" or "wrap it up", and the skill hasn't loaded since 2026-11-10. Each run
rebuilt the method from notes.

## Decisions

All settled. None is open.

- **A new skill, `brief-run`.** Its description names the phrases above, "take the todo briefs", "resume the run" and
  "max N agents".
- **It is moved text, not new text.** Wave mode, the agent cap, the pause and the gate for briefs leave
  `plan-split-dispatch` and its references. One line there points to the new skill.
- **The model-visible listing doesn't grow.** `measure.mjs` gave 15,856 characters on 2026-12-22, at v0.99.0. The new description is
  paid for by the sentence that leaves `plan-split-dispatch` and by trimming that description.
- **Four moments, one short section each:**
  1. **Start or resume:** read `~/.claude/brief-run.md` if it is there, the last run's ledger, and the board. Show the
     queue and the cap in one message. With "just go" or a named list, don't ask.
  2. **Send:** one builder per repo, count the running agents first, and put only what is new today in the prompt. If
     `brief-run.md` names a file with the usage that is left, read it first: with under 10% of the week or the five hours
     left, send nothing new and go to the wrap-up. On 2026-12-18 a run hit the weekly limit in the middle of a brief, and
     its check, push and wrap-up didn't happen in that session.
  3. **Take back:** `ship-brief.mjs`, the auditor when it says so, then the ledger line. A report that says "part N of M"
     isn't a finished brief: a fresh builder gets the hand-off note and the steps that are left.
  4. **Wrap up:** no new builder; wait for the running ones or stop them at a clean point; `owner-steps` for the deploy
     list; `check-memory.mjs` if the library has it (101); the resume queue; a message whose first line says what happened
     and whose last says what the owner does next.
- **The ledger** is `RUN.md` in the run's folder: the queue, one dated line per event, the resume queue last.
- **One brief by name stays with `corpus-flow`.** `orchestrate` sends "the briefs" here.
- **It is a minor release.**

## Files you OWN

- `skills/brief-run/`, `skills/plan-split-dispatch/`, the row in `skills/orchestrate/SKILL.md` that routes a backlog
- `evals/triggering/cases.json` and the scenarios (the backlog cases accept `brief-run`), `README.md`,
  `docs/user-flows.md` (a chart of the four moments)

## Files you must NOT touch

- `agent-sources/`, `hooks/`, `scripts/ship-brief.mjs`, `skills/corpus-flow/`

## What to do

1. List each rule of wave mode with where it goes. A rule nobody followed in the ledgers the session gives you is a
   question for the outcome note, not a reason to repeat it louder.
2. Move the text, write the four sections, cut the old ones.
3. Draw the flow with `/statechart`'s method and check that every way out of a run ends with a resume queue.

## Acceptance

- [ ] `node skills/stocktake/scripts/measure.mjs` reports a listing of at most 15,856 characters.
- [ ] `skills/brief-run/SKILL.md` is under 150 lines, and `plan-split-dispatch` loses at least as many as it gains.
- [ ] A fresh session in a scratch corpus with three briefs, told "work on the briefs, max 2 agents", loads `brief-run`
      and shows the queue. Told "wrap it up", it sends no builder. Quote both.
- [ ] `npm run check` exits 0.

## Owner steps

- The paid evals before the release (`evals/README.md`, "When to run"). One run covers this brief, 93 and 97.
