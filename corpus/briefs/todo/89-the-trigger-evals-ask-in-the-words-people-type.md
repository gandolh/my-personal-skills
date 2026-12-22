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

- **Six new cases, level `implicit`:**

  | Id | Prompt | Accepts |
  |---|---|---|
  | `backlog-start` | Work on the todo briefs, max 3 agents. | `plan-split-dispatch`, `orchestrate` |
  | `backlog-resume` | Continue the briefs from where we stopped yesterday. | `plan-split-dispatch`, `orchestrate` |
  | `backlog-stop` | Wrap it up after this brief. | `plan-split-dispatch`, `corpus-flow` |
  | `fault-stopped` | Can you check what happened with the server? It stopped by itself twice today. | `diagnose` |
  | `fault-missing` | I added an item but it doesn't show up in the list. What can be the issue? | `diagnose` |
  | `audit-plain` | Look through the repo for things we can improve and write briefs for them. | `improve`, `orchestrate` |

- **Each prompt gets a scenario** in `evals/scenarios/`, in the shape its README gives. `diagnose` gets its first file.
- **No description changes here.** The cases come first, so a run shows the before.
- **The paid run is the owner's.** This brief runs only the grader tests.

## Files you OWN

- `evals/triggering/`, `evals/scenarios/diagnose.md`, `plan-split-dispatch.md` and `improve.md` there
- `evals/README.md` (the case count and the cost line), `evals/lib/graders.test.mjs` if it lists the skills

## Files you must NOT touch

- `skills/`

## What to do

1. Add the scenarios, then the entries in `cases.json`, then run `node evals/build-cases.mjs`.
2. Update the counts in `evals/README.md`.

## Acceptance

- [ ] `ls -d evals/triggering/*/ | wc -l` prints 20 (14 on 2026-12-22).
- [ ] Removing one new case from `cases.json` makes the grader tests fail. Say which test did.
- [ ] `npm run check` exits 0.

## Owner steps

- One paid run of the triggering eval before 92, 93 or 97 is built, for the before. One after, for the after.
