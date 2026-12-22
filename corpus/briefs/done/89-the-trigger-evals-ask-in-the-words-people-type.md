# Task 89: The trigger evals ask in the words people type

**Depends on:** none.

**Builder:** Sonnet: test data and three scenario files.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 from [a read of the session transcripts](../../wiki/transcript-review-2026-12-22.md), which says how each
number was counted. Line numbers are from that day.

## Context

`evals/triggering` asks whether the right skill loads for a prompt. Its 14 prompts are tidy: "Build all the briefs in
corpus/briefs/todo, the order matters". Real requests are shorter and vaguer, and for those the skills don't load.
`plan-split-dispatch` missed about 27 backlog runs, and `diagnose` missed 12 sessions about a fault.

Without such prompts the evals can't show that briefs 92, 93 and 97 helped.

## Decisions

All settled. None is open.

- **Seven new cases, level `implicit`:**

  | Id | Prompt | Accepts |
  |---|---|---|
  | `backlog-start` | Work on the todo briefs, max 3 agents. | `plan-split-dispatch`, `orchestrate` |
  | `backlog-resume` | Continue the briefs from where we stopped yesterday. | `plan-split-dispatch`, `orchestrate` |
  | `backlog-stop` | Wrap it up after this brief. | `plan-split-dispatch`, `corpus-flow` |
  | `fault-stopped` | Can you check what happened with the server? It stopped by itself twice today. | `diagnose` |
  | `fault-missing` | I added an item but it doesn't show up in the list. What can be the issue? | `diagnose` |
  | `audit-plain` | Look through the repo for things we can improve and write briefs for them. | `improve`, `orchestrate` |
  | `research-plain` | Can you do a small research online about open-source launchers we could use as a base? | `research` |

- **`research` accepts only this library's skill.** It starts by itself since v0.99.0, and Claude Code offers research
  skills of its own beside it, so the case shows which one loads.

- **Each prompt gets a scenario** in `evals/scenarios/`, in the shape its README gives. `diagnose` and `research` get their first files.
- **No description changes here.** The cases come first, so a run shows the before.
- **The paid run is the owner's.** This brief runs only the grader tests.

## Files you OWN

- `evals/triggering/`, `evals/scenarios/diagnose.md`, `research.md`, `plan-split-dispatch.md` and `improve.md` there
- `evals/README.md` (the case count and the cost line), `evals/lib/graders.test.mjs` if it lists the skills

## Files you must NOT touch

- `skills/`

## What to do

1. Add the scenarios, then the entries in `cases.json`, then run `node evals/build-cases.mjs`.
2. Update the counts in `evals/README.md`.

## Acceptance

- [x] `ls -d evals/triggering/*/ | wc -l` prints 21 (14 on 2026-12-22).
- [x] Removing one new case from `cases.json` makes the grader tests fail. Say which test did.
- [x] `npm run check` exits 0.

## Owner steps

- One paid run of the triggering eval before 92, 93 or 97 is built, for the before. One after, for the after.

## Outcome (2026-12-22)

Built as decided: seven implicit cases, each with its scenario, 21 in all. No model was called.

- **Removing a case fails `every scenario prompt has a triggering case`.** Tried with `fault-missing` and
  `research-plain`. The test now reads the scenario files of `diagnose` and `research` too.
- **`research-plain` accepts `personal-skills:research`,** not a bare `research`: the graders match a part of the call,
  and a bare name would also pass Claude Code's own `deep-research`.
- One file outside the list: `evals/scenarios/README.md` said "three prompts per skill", which is no longer true.
- `brief-board` was skipped, because this repo is not on the board yet.

Owner step: the paid "before" run, `node evals/run.mjs triggering --go`, before 92, 93 or 97 is built. Later commits of the
same day change descriptions (104), so run it on the commit that closes this brief.
