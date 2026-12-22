# Task 86: check-base-ui finds every confirm and alert

**Depends on:** none.

**Builder:** Sonnet: one rule of one checker.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 by an improvements sweep over the estate's repos. The code was read again before filing. Line numbers
are from that day.

## Context

Rule 11 of check-base-ui forbids the browser's own `confirm`, `alert` and `prompt`. The checker must tell a call from
a function that happens to have the name.

`house-style/bin/check-base-ui.mjs:240-242` takes a name followed by `(…)` and a colon for a definition, so `a ?
confirm("Delete?") : false` passes. Line 461 takes any `alert` inside an object argument for a local name, so after
`useState({ alert: false })` every `alert("x")` in the file passes. Both run on 2026-12-22: 0 errors.

## Decisions

All settled. None is open.

- **`)` followed by `{` or `:` is a definition only in the position of a method** in a class, an object or an
  interface.
- **Only a destructured parameter makes a local name**, not any object argument.
- **A repo's own `confirm` helper stays silent**, imported or passed in.

## Files you OWN

- `house-style/bin/check-base-ui.mjs` and its tests, house-style's changelog and version

## Files you must NOT touch

- The other rules

## What to do

1. Add both cases and five real local helpers from the estate to the tests.
2. Repair the two expressions.
3. Run the new checker over every repo's `web` folder, without changing any, and list what it finds in the outcome
   note.

## Acceptance

- Both cases are errors, and the local helpers are silent. The repo's tests exit 0.
- The repos take it with their next house-style sync.

## Outcome (2026-12-22)

Built as decided, in house-style 1.11.1. `)` before `{` or `:` is a definition only where a class, an object or an interface
has a member, and only names that a parameter list really binds are the file's own.

- **Two more faults in the same expressions.** A prop renamed away (`{ confirm: sure }`) still silenced the file, and a
  plain parameter (`(confirm) => confirm("x")`) was reported although it is the repo's own.
- **The local helpers in the tests are nine shapes, not five files from the estate.** This was built in a cloud session
  that has only this repo. They follow the `useConfirm` pages of the base-ui skill.
- **Not done: the run over every repo's `web` folder** (step 3), for the same reason. Each repo's next sync shows it.

Owner steps: the tag `house-style-v1.11.1` on the merged commit. For step 3, from the folder with the checkouts:
`node my-personal-skills/house-style/bin/check-base-ui.mjs --warn-only <repo>`.
