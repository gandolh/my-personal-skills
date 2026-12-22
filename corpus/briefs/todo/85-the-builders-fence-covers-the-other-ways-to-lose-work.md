# Task 85: The builder's fence covers the other ways to lose work

**Depends on:** none.

**Builder:** Opus: a shell reader with many cases.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 by an improvements sweep over the estate's repos. The code was read again before filing. Line numbers
are from that day.

## Context

A builder agent may not push and may not throw away uncommitted work. A hook stops the commands that would.

`hooks/agent-guard.mjs` stops the usual forms. Asked on 2026-12-22, it let these through in builder mode:

- throw away changes: `git checkout src/a.ts`, `git checkout HEAD src/a.ts`, `git checkout -f`, `git switch -f main`
  (line 323 looks for `--` or `.` only)
- delete a whole folder of projects: `rm -rf $HOME/projects`, the same folder written out in full, while the short
  form with `~` is stopped (330-341)
- push: a heredoc given to `bash` with `git push` in it, and `echo 'git push' | sh` (43-53, 146, 184)

## Decisions

All settled. None is open.

- **`git checkout` is stopped with `-f`, or when an argument is a path that exists or that git tracks.** `git checkout
  <branch>` passes. A name that is both is stopped, and the message names `git switch`.
- **`git switch` is stopped with `-f` and `--discard-changes`.**
- **`$HOME`, `~` and the home folder written out are the same place** for `rm -r`, down to one folder below it.
- **Text given to a shell is read as commands:** a heredoc, a here-string, and an `echo` or `printf` piped into it.
  Any other pipe into a shell is stopped, because the hook can't read it.
- **Deleting scratch folders stays allowed.**

## Files you OWN

- `hooks/agent-guard.mjs` (the builder's half), `hooks/hooks.test.mjs`

## Files you must NOT touch

- The read-only half: task 84 has it.

## What to do

1. Put the commands above and the allowed ones into the test.
2. Add the rules, and run the hook over the commands of a few old builder transcripts.

## Acceptance

- Everything listed is stopped, the allowed ones pass, and all existing tests pass unchanged. The repo's tests exit 0.
