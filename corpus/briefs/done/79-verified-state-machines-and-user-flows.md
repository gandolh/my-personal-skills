# Task 79: verified state machines and charted user flows, for every repo that needs them

**Depends on:** nothing.

**Builder:** Opus. It reads the code of 21 repos and writes models.

## Context

The owner asked for two skills from cursor's pstack to be put to work: `create-formal-verification-skill`, to model the
state machines with one skill per subsystem, and `statechart`, to draw the most important user flows. The shared part
goes in this library: the vendored skills, the rules for which code qualifies, and a check that keeps a model true.
Each other repo gets a brief of its own. This repo goes first, as the pilot.

## Decisions

All settled. None is open.

- **The skills are vendored unchanged,** with `maintain-formal-verification-skill`, which the first one points at.
- **The estate's rules are one page,** `skills/house-style/references/state-machines.md`, and one script,
  `house-style/bin/check-models.mjs`.
- **A model that nobody updates still passes,** so the script fails when the code a model covers changes. TLC itself
  stays out of `npm run check`, because it needs Java.
- **A subsystem qualifies on three conditions:** two things can interleave, a wrong state costs the user something that
  lasts, and the tests run it in one order. A repo with no such subsystem gets no brief.
- **A brief says what was read and what is only suspected.** Nothing found by reading is called a bug.
- **A finding is reported and gets its own brief.** No product code changes here.

## Files you OWN

- `skills/create-formal-verification-skill/`, `skills/maintain-formal-verification-skill/`, `skills/statechart/`,
  `ATTRIBUTION.md`, `README.md`
- `house-style/` (`bin/check-models.mjs`, its test, the changelog, the version), `skills/house-style/`
- `.claude/skills/verify-stop-gate/`, `docs/user-flows.md`, `corpus/`, the version in its five places
- One new brief in each repo that qualifies, on a `claude/` branch

## Files you must NOT touch

- The hooks: a finding there is brief 80
- Product code in any repo

## What to do

1. Vendor the three skills by `docs/vendoring.md`.
2. Write the rules page, the script and its tests. House-style 1.11.0, plugin 0.98.0.
3. The pilot: model this repo's Stop hook, replay each path on the real hooks, chart three user flows.
4. Read every active repo. Write one brief for each that qualifies, and say why each other one doesn't.

## Acceptance

- `npm run check` passes.
- `node .claude/skills/verify-stop-gate/replay.mjs` shows, on the real hooks, each rule the model says is broken.
- Each repo of the estate is in `corpus/wiki/state-machines-2026-12-22.md` with a brief number or a reason.

## Outcome (2026-12-22)

The shared part is plugin v0.98.0 with house-style 1.11.0. The pilot broke three rules of this repo's Stop hook, each
replayed on the real hooks, and brief 80 is the fix. Of 21 repos, 12 have a brief and 9 have a reason not to
([the page](../../wiki/state-machines-2026-12-22.md)). No product code changed anywhere.

- Each brief is one commit on its repo's `claude/state-machines-brief` branch, pushed because the session's machine was
  temporary. Nothing is on a `main`.
- Nothing was run in the 12 repos except their corpus lint. Every suspicion in a brief is from reading.
- Postern was read and then left out: it was retired on 2026-12-10.
- `brief-board` was skipped, because this repo is not on the board yet.

Owner steps: merge this branch, tag `house-style-v1.11.0` on the merged commit, update the plugin to 0.98.0, then merge
the brief branches. Java 11 or later where the models are built.
