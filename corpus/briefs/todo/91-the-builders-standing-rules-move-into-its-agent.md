# Task 91: The builder's standing rules move into its agent

**Depends on:** 95 (it changes the same report section).

**Builder:** Sonnet: moving text by a settled list.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 from [a read of the session transcripts](../../wiki/transcript-review-2026-12-22.md), which says how each
number was counted. Line numbers are from that day.

## Context

A builder reads three sets of rules before its brief: `agent-sources/brief-builder.md` (10.3 KB), a common file (7.9 KB)
and the run's addendum (8.4 KB). The last two live outside the library. About half of what they say is in the agent
already, and some of it is out of date: the common file asks for a machine lock that the addendum says is gone. The
agent's own text says a prompt file wins, so an old line beats a newer one.

## Decisions

All settled. None is open.

- **Three places, each with one kind of rule:**
  - the agent: what is true for any brief on any machine;
  - `~/.claude/brief-run.md`: what is true on this machine (the heavy-command wrapper, how to get the pinned Node, the
    containers to keep, each project's deploy command). It is optional, and the agent reads it if it is there;
  - the run's prompt: only what is new today, at most 20 lines.
- **These move into the agent,** a line or less each:
  - run the full gate in the foreground, into a file, and read its real exit code, never through a pipe;
  - in a repo with an `.nvmrc`, use that Node and install none;
  - never start an interactive git command;
  - look at each screenshot before calling it evidence;
  - stop servers on every way out of a script;
  - before the closeout, point links from `briefs/todo/<n>-` to `briefs/done/`;
  - after each step, add two lines to `progress.md` in the scratch folder, so a run that dies can be picked up;
  - the image build is the controller's: name what to check in it;
  - a board that answers with exit 2 or 3 because it is down: write the move to `board-move.txt` and go on.
  - output hygiene (added 2026-12-22 from the [builder-context-cost research](../../wiki/builder-context-cost-2026-12.md)): prefer a ranged read (`sed -n`, `head`) or a `grep` over dumping a whole file; batch independent shell checks into one call; keep a check's pass/fail line, not its whole log — tool output stays in context and is re-read on every later turn, so volume and size are the cost.
- **The agent doesn't grow by more than 1 KB.** Cut what it says twice to make room.
- **The local file is written by the session that hands out this brief,** before it does. A builder writes nothing
  outside its repo, and this repo is public: no line of the local file goes into it.

## Files you OWN

- `agent-sources/brief-builder.md`

## Files you must NOT touch

- `hooks/`, the other agents

## What to do

1. Go through the two outside files line by line. The session gives you a copy. Mark each line: in the agent already,
   moves to the agent, local, or dropped with a reason.
2. Edit the agent. Put the table of marks in the outcome note, with local lines named by topic only.

## Acceptance

- [ ] `wc -c agent-sources/brief-builder.md` is at most 11,300.
- [ ] A builder given one small brief with only the agent, the local file and a prompt under 20 lines closes it with
      nothing asked and no hook block. The session runs this; quote the result.
- [ ] `npm run check` exits 0.

## Owner steps

- After the plugin update, `node scripts/install-agents.mjs` for the user-level copy.

## Where it stands (2026-12-22)

The agent's half is done, from the list under Decisions: every rule on it is in `agent-sources/brief-builder.md`, and the
file stays under 11,300 bytes. It now reads `~/.claude/brief-run.md` when it is there, and says what each of the three places
holds, so an old prompt file no longer beats it by default.

What is left needs the owner's machine:

- the line-by-line marks (step 1), because the common file and the run's addendum are not in this repo;
- `~/.claude/brief-run.md` itself;
- a builder run with the local file in place, for the second acceptance line.
