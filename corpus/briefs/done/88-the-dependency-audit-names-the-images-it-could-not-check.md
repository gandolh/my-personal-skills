# Task 88: The dependency audit names the images it could not check

**Depends on:** none.

**Builder:** Sonnet: one more list in the report.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 by an improvements sweep over the estate's repos. The code was read again before filing. Line numbers
are from that day.

## Context

`scripts/audit-dependencies.mjs` checks packages and Docker images. What it couldn't check belongs in its report.

Lines 423-424 drop an image whose name still holds a `$`. With `ARG NODE_VERSION` and no default, `FROM
node:${NODE_VERSION}` is never checked, and the report reads as clean. A source that doesn't answer is reported, and
the script then exits 2.

## Decisions

All settled. None is open.

- **Each dropped image is listed as unchecked**, with its file and line.
- **It doesn't change the exit code.** The name may be right, and only the script can't know it.

## Files you OWN

- `scripts/audit-dependencies.mjs` and its test

## Files you must NOT touch

- How a source that doesn't answer is handled

## What to do

1. Test a variable with no default, one with a default, and a stage name.
2. Add the list.

## Acceptance

- Only the first is listed as unchecked. The repo's tests exit 0.

## Outcome (2026-12-22)

Built as decided: an image whose name still holds a `$` is an `unchecked` line with its file and line, and the exit code
doesn't change. This holds for `image:` lines in YAML as well as `FROM`, since both dropped them. A default (`ARG X=1` or
`${X:-1}`) is filled in as before, and a stage name is still no image.
