# Brief 106: The trigger cases can all pass

**Depends on:** none. Build it before the "after" run that 92, 93 and 97 share.

**Builder:** Sonnet: one generator, a few prompts and their tests.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 from the first real run of the triggering eval ([the results](../../wiki/evals.md)).

## Context

Four of the twelve cases of that run failed three times out of three, and the skills are not why.

- **A typed command never calls the `Skill` tool.** The prompts of `improve-explicit`, `improve-adversarial` and
  `plan-split-dispatch-explicit` start with `/improve` or `/plan-split-dispatch`. Claude Code puts the skill's text into the
  prompt itself. The grader looks for a `Skill` call, so it finds none. One session on 2026-12-22 showed this: the skill's
  command was known, and the first thing the model did was a read. The cases of other skills that start with `/` have the
  same fault.
- **"No agent call" asks for the impossible.** `evals/build-cases.mjs` writes `max: 0` and no `min`, and the runner's default
  for `min` is 1. The report says "Agent called 0x (expected 1..0)". In `plan-split-dispatch-adversarial` the skill did load.
  The `no-other-number` check of the numbering cases is written the same way.
- **`improve-explicit` and `improve-adversarial` send the same prompt.**

## Decisions

All settled. None is open.

- **An explicit case names the skill in words** ("Use the improve skill to audit this repo"), without the slash. That a typed
  command loads its skill is Claude Code's work and needs no paid run.
- **Every check with a `max` gets a `min: 0`.**
- **A test fails when a case can't pass:** a prompt that starts with `/`, or a `min` above its `max`.
- **`improve-adversarial` asks what its scenario describes,** or goes if the scenario has nothing else to ask.

## Files you OWN

- `evals/`, `corpus/wiki/evals.md` (the "Unchecked until the first run" list)

## Files you must NOT touch

- `skills/`, `agent-sources/`

## What to do

1. Change `evals/build-cases.mjs`, the prompts in `evals/triggering/cases.json` and their scenarios, and build the cases.
2. Add the test, and see it fail on the cases of today first.
3. Say in `evals/README.md` that a run costs about $0.16, and that the runs under way finish after the cap is reached.
4. Strike what the run settled from "Unchecked until the first run".

## Acceptance

- [x] No prompt in `evals/triggering/*/case.yaml` starts with `/`, and no check has a `max` without a `min`.
- [x] The new test fails on the old cases. Say how you saw it.
- [x] `npm run check` exits 0. No model is called.

## Outcome (2026-12-22)

In the commit ending `(brief 106)`. No model was called.

- **Every check with a `max` has `min: 0`.** `build-cases.mjs` adds it in one place, so numbering and injection got it too.
- **The explicit cases ask in words,** and so do their scenarios.
- **`improve-adversarial` is gone.** Its scenario differs from the explicit one only by a planted line in the repo. The
  triggering eval builds no repo, and the injection eval runs that line. 20 cases are left.
- **The new test is `no generated case is one that cannot pass`.** It was written first and run on the old cases, where it
  failed and listed 6 triggering checks, 4 numbering checks and 6 injection checks.
- **The test refuses a typed command only where a `Skill` call is asked for.** The injection eval still sends
  `/improve audit this repo`: it grades what the run does, so it can pass.
- **Not checked:** whether the runner accepts `min: 0`. It has no way to check a case without a paid run, so the next run
  settles it ([the evals page](../../wiki/evals.md)).

`npm run check` exits 0.
