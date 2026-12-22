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

## Outcome (2026-12-22)

Built in two halves. The rules under Decisions went into the agent in v0.100.0, on a machine that had neither outside file.
The rest was done here with both files at hand, in v0.100.2: the marks below, three more rules in the agent, and the local
file. The agent is 11,298 bytes.

- **The live run.** A fresh session gave the installed agent one small brief in a scratch repo, with the local file in place
  and a prompt of six lines. It closed the brief in 8 calls: one commit with the code, the tests, the log entry and the move
  to `done/`, the gate at exit 0, and the tests seen failing on `<=` as the brief asked. It asked nothing and no hook
  stopped it. The board was made unreachable on purpose, and the move went to `board-move.txt`.
- **Where the agent and the local file differ:** the agent says one commit per step, and the local file says one per brief,
  which is the owner's wish of 2026-12-22. The builder followed the local file and said so. The general rule waits for the
  owner's word.

**The marks.** The common file and the newest addendum, line by line, grouped by topic:

| Topic | Mark |
|---|---|
| one brief in one repo, on main, no branches; what to read first; pull first, a dirty tree stops the run | in the agent |
| stop with the exact question when the brief leaves a call open; a skill wins over the brief on a convention | in the agent |
| the board: show, start, the end move and its four lines, never sync; what to do when it is down | in the agent |
| the gate once, in the foreground, into a file, with its real exit code; no claim without a run | in the agent |
| no `.env`, no paths or names in repo text, no CI, no push, no interactive git, no stray files | in the agent |
| look at screenshots; servers stop on every way out; `progress.md` after each step; batches; the report's parts | in the agent |
| the image build is the controller's; repoint links to `briefs/done/` | in the agent |
| the corpus lint passes before the closeout commit | moved now |
| a check that lands in the background is waited for, never handed back running | moved now |
| a step only the owner can take: commit, name the step, report BLOCKED | moved now |
| getting the pinned Node, the heavy-command wrapper, the load, where scratch folders go | local |
| repos without a remote, the deploy command and phase per project, which projects don't deploy | local |
| containers and settings files to leave alone, the test setups of three repos | local |
| one commit per brief, for now | local |
| traps of Node 26, Vite and lockfiles on this machine's repos | local |
| tools that are off for this work | local |
| the machine-wide lock | dropped: it is gone since 2026-12-11 |
| nvm commands | dropped: mise replaced it |
| the two pages of answers from 2026-11-10 as required reading | dropped: the skills carry them |
| no README picture retakes; Figma, image tools and a server diagnosis "only where the brief says so" | dropped: the brief says so or it doesn't happen |
| the same test count, before and after | dropped: an Acceptance line of its own where it matters |
| examples that name one brief of an old run | dropped: over |

To make room, a few phrases that repeated another line left the agent.
