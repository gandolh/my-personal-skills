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

- [x] `node skills/stocktake/scripts/measure.mjs` reports a listing of at most 15,856 characters.
- [x] `skills/brief-run/SKILL.md` is under 150 lines, and `plan-split-dispatch` loses at least as many as it gains.
- [ ] A fresh session in a scratch corpus with three briefs, told "work on the briefs, max 2 agents", loads `brief-run`
      and shows the queue. Told "wrap it up", it sends no builder. Quote both.
- [x] `npm run check` exits 0.

## Owner steps

- The paid evals before the release (`evals/README.md`, "When to run"). One run covers this brief, 93 and 97.

## Outcome (2026-12-22)

`brief-run` is in the library, v0.101.0. The commit's subject ends in `(brief 92)`.

- **Sizes.** `SKILL.md` is 126 lines, with two references. `plan-split-dispatch` lost 158 lines net over its four files, and its
  reference is now `references/configuration.md`, because no wave mode is left in it.
- **The listing is 14,814 characters.** Brief 104 had cut it to 14,504 since this brief was written, so it did grow, by
  310: 460 for the new skill, less 150 from `plan-split-dispatch`. That is 1,042 under the line this brief set.
- **The route.** The table of intents left `orchestrate/SKILL.md` before this brief, so the row is in
  `references/intent-spine.md` and `references/routing-template.md`. A repo's own `routing.md` is read first, and an older
  one sends every build to `plan-split-dispatch`, so `SKILL.md` got a line that wins over it.
- **The evals.** The backlog scenarios are in `evals/scenarios/brief-run.md`. The case with "Build all the briefs" was
  `plan-split-dispatch-implicit` and is `backlog-all` now. `split-plain` is new: without it no case would ask
  `plan-split-dispatch` in plain words, and its description changed. That makes 21 cases.
- **The chart found two gaps.** With the wrap-up in the order this brief gives, a session that dies while it waits for the
  last builders leaves no resume queue, and the next session could send from the old one. So the wrap-up writes the queue
  first and corrects it last, and a start rebuilds the queue of a run that was cut off. With both, every rule holds in all
  297 states of two briefs and a cap of two. The chart is in `docs/user-flows.md`.
- **81 is still open.** Its text moved with the rest, and its file list and places are corrected.

**Not done: the fresh session.** The third acceptance line needs a live Claude session, which the controller starts, after
the paid run.

### Where each rule of wave mode went

| Rule | Now in `brief-run` |
|---|---|
| Only `todo/` is the backlog, `blocked/` stays shut | 1, step 3 |
| The dependency graph, and contracts carried forward | `sending.md`, "Order"; 2, step 6 |
| Waves, and two briefs at once when their OWN sets don't meet | one lane per repo; the test is dropped, question 1 |
| The one-line wave plan, and standing authorization | 1, step 4: the queue in one message, asked once or not at all |
| Split a long brief (3b), batch small ones (3c) | 2, step 4; `sending.md`, "Size" |
| The gate and a checkpoint between waves | 3, on each brief; `the-gate.md` |
| The closeout is the controller's | 3, step 4: the builder writes it and the controller checks the files |
| A commit per brief, where `Branching` says | `sending.md`, last paragraph |
| Pause at a wave boundary | 4, steps 1 and 2: the running builders finish, or stop at a clean point |
| The resume point in `log.md` | 4, step 5: the ledger; `log.md` only for a run in one repo, question 2 |
| `owner-steps`, and the first and last line of the message | 4, steps 3 and 6 |
| The agent cap, one committing agent per checkout | 2, steps 2 and 3; `sending.md`, "The agent cap" |
| Heavy checks a brief asks for | `sending.md`, "Size" |
| The builder's rhythm of checks | dropped: `brief-builder` has it since brief 91 |
| Run notes | "The ledger" |
| Status lines | 2, step 7, and still in `plan-split-dispatch` |

### Rules the ledgers don't show in use

From 14 ledgers, 2026-12-01 to 2026-12-22.

1. **Waves.** Three ledgers of one day have them, as groups to fit the cap. None compares OWN sets, since every run has one
   builder per repo. Should two briefs of one repo ever run at once? Until someone says yes, they don't.
2. **The `resume` entry in `log.md`.** Three were written in that time over all repos, while the resume queues went into the
   ledgers. It stays for a run in one repo, because the `SessionStart` hook shows it. Is it wanted at all?
3. **A long brief split before it is sent.** Six of 189 builds. It stays because brief 99 kept it, but the builder now hears
   at 90 calls that it should stop at a clean point. Does the guess before the build still earn its place?

Owner steps: the one paid triggering run, after 93, with its rows in [evals.md](../../wiki/evals.md). Then the plugin update.
