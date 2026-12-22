# Task 96: A builder can stop what it started

**Depends on:** 85 (the same half of the hook).

**Builder:** Opus: a shell reader with many cases.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 from [a read of the session transcripts](../../wiki/transcript-review-2026-12-22.md), which says how each
number was counted. Line numbers are from that day.

## Context

The hook keeps a builder from deleting other people's containers and processes. Asked on 2026-12-22, it also stops a
builder from cleaning up its own:

- `docker exec app rm -rf /tmp/out` and `docker exec app rm -f /tmp/a.log` are stopped as "docker rm -f".
  `hooks/agent-guard.mjs:347` looks for `rm` and `-f` anywhere in the command, and here both belong to the program
  inside the container. This still happens every few days.
- `docker rm -f <a container this run made>` is stopped, while `docker stop` and then `docker rm` pass.
- `kill $(cat dev.pid)` is stopped, though the builder's own rules say to save the PID and stop it with that.

A builder that can't clean up leaves the server running, or looks for a way around the hook.

## Decisions

All settled. None is open.

- **The docker rules read docker's own words only:** the subcommand and what stands before the image or container name.
  What follows the name in `exec` and `run` is a command of its own and goes through the same rules as any other, so
  `docker exec app rm -rf /` stays stopped.
- **`docker rm -f <name>` passes when this run started that container** with `docker run --name <name>`. The hook already
  remembers the folders a run worked in; it remembers these names the same way. Compose containers don't count.
- **`kill $(cat <file>)` and `P=$(cat <file>); kill $P` pass** when the file is a literal path in a folder this run worked
  in and holds one number. The hook reads the file and checks that PID as it checks a literal one.
- **Everything else dynamic stays stopped.** `pkill`, `pgrep -f`, `prune` and `volume rm` don't change.

## Files you OWN

- `hooks/agent-guard.mjs` (the builder's half), `hooks/hooks.test.mjs`

## Files you must NOT touch

- The read-only half, `agent-sources/`

## What to do

1. Put the commands above into the tests, with their near misses: a PID file that holds two numbers, a word, `1` or
   nothing, a file outside the run's folders, a container another run started.
2. Change the rules. Run the hook over the Bash commands of twenty old builder transcripts, before and after.

## Acceptance

- [ ] The commands above pass and the near misses are stopped.
- [ ] The outcome note lists each old command whose answer changed. Each change is one of the three above.
- [ ] `npm run check` exits 0.
