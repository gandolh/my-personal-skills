# Task 83: A flaky test does not excuse a failed lint

**Depends on:** none.

**Builder:** Sonnet: one condition.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 by an improvements sweep over the estate's repos. The code was read again before filing. Line numbers
are from that day.

## Context

`scripts/verify-brief.mjs` runs a repo's checks after a builder says it is done. A test on the repo's flaky list may
fail once. Nothing else may.

When the check fails, lines 318-329 look for the names of failed tests. If all of them are on the list and pass alone,
the whole check counts as passed. House-style's check runs all its steps and goes on after a failure, so a failed lint
or type check in the same output is excused as well. Run on 2026-12-22: from an output with one failed lint and one
failed test, only the test is found. No repo has a flaky list today, so nothing was let through.

## Decisions

All settled. None is open.

- **After the flaky tests passed alone, the check runs once more.** It counts as passed only if this run passes, or
  fails in nothing but listed tests and every other step is reported as passed.
- **An output whose steps can't be read is a failure.**

## Files you OWN

- `scripts/verify-brief.mjs`, `scripts/verify-brief.test.mjs`

## Files you must NOT touch

- `house-style/bin/check.mjs`

## What to do

1. Test: a flaky test alone, with a failed lint, with a failed type check, and with a second test that isn't listed.
2. Change the condition.

## Acceptance

- Only the first passes. The repo's tests exit 0.

## Outcome (2026-12-22)

Built as decided. After the listed tests pass alone the check runs again. That run has to pass, or fail in listed tests
only, with every step of house-style's runner reported.

- The runner prints the last 40 lines of a failed step, so an unlisted failure further up would be cut off. The full log
  it names (`node_modules/.cache/check/last.log`) is read instead when it is there.
- A failed step with an unhandled error or a missed coverage threshold beside the flaky test counts as failed.
- **A repo whose gate isn't house-style's runner** passes only when the second run passes: its steps can't be read.
- The old test's gate failed every time and expected a pass, so it was replaced by six that run the real runner.
