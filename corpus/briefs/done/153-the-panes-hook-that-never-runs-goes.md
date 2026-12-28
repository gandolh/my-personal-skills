# Task 153: The session pane has no hook that never runs

**Depends on:** none.

**Builder:** Opus: a live check of two endings nobody tried, then a removal that moves about fifteen tests to another
event.

**Before you start:** run `brief-board guide`.

Filed 2026-12-27 from this repo's open todos, which the owner had read and asked to be built: stored data stays as it
is, and nothing a person sees changes without an approved drawing. The code was read again before filing. Line numbers
are from that day.

## Context

The session pane listens for the end of an agent in two places, and Claude Code hands one of them past every mod. That
hook does nothing, and in a trial of the mod it puts a notice of 695 characters in front of Claude. It goes.

The hook is `classic.SubagentStop` in `mods/session-panel/hooks/features/agents/agents.controller.ts:26-39`. In four
private sessions with Claude Code 2.1.358 it never ran, and every agent had its report from `agent.report` (lines
15-24), also one that went on after its report (seen by the builder of brief 146). An agent that is stopped by hand
and one that fails were not tried.

What hangs on the hook:

- `endsNow` and `endedAgain` in `mods/session-panel/hooks/features/agents/agents.service.ts:43` and `:93-98`: only the
  hook moves the end of an agent that had ended already.
- The sentence "A stop that another hook blocks does not end the agent, because it keeps working" in
  `mods/session-panel/DESIGN.md:190`, and the test of the same name in
  `mods/session-panel/hooks/features/agents/agents.test.tsx:389`.
- The tests and the painted screens end their agents with this event: 11 more tests in the same file, two in
  `mods/session-panel/tests/app.test.tsx` (lines 156 and 203), and `mods/session-panel/screens/fixture.tsx:236`,
  `:352` and `:411`. So today they test a way that no live session takes.

An agent that leaves without a report is ended by `settleRuns`
(`mods/session-panel/hooks/features/agents/agents.upkeep.ts:28-41`), which reads the agent list.

One small fault of the mod rides along. `Choice` keeps the last buttons of a row together, and a `lastTogether` above
the number of buttons gives a negative place (`mods/session-panel/hooks/ui/components.tsx:129`), so it would keep the
wrong ones together. Its one caller that passes it has more buttons than that. Read in the code, not run.

## Decisions

All settled. None is open.

- **The two endings are looked at first,** in a private session with invented tasks on the cheapest model, with the
  debug log on: one agent stopped by hand while it works, and one that fails. For the second, an agent type of its own
  with a limit of one turn; if that counts as done, a model name that doesn't exist.
- **The hook goes when the log says for both endings that it was skipped.** Nothing is lost then, whatever the pages
  show, because it didn't run.
- **If it ran for one of them, stop:** leave the code as it is and write in the todo which ending it was.
- **A page that shows such an agent as working, or with the wrong ending, is a fault of today** and gets a todo of its
  own. It isn't repaired here.
- **`endsNow` and `endedAgain` go with the hook.** A second report of an ended agent replaces the text and leaves the
  time, as today.
- **The tests move to `agent.report`,** in the way
  `mods/session-panel/hooks/features/agents/ended-agents.test.tsx:42-52` does it. What they assert stays word for
  word. Only the test about a blocked stop goes, because it is about the hook alone.
- **`lastTogether` is held at the number of buttons** with `Math.max(0, ...)`. That is one line and a test with four
  buttons and a `lastTogether` of five.
- **What a person sees doesn't change.** The kept agents of a session have the same shape, so nothing stored is
  rewritten and the `shape` tag stays.
- **A patch version of the mod.**

## Files you OWN

- `mods/session-panel/hooks/features/agents/agents.controller.ts`,
  `mods/session-panel/hooks/features/agents/agents.service.ts`,
  `mods/session-panel/hooks/features/agents/agents.test.tsx`
- `mods/session-panel/tests/app.test.tsx`, `mods/session-panel/screens/fixture.tsx`
- `mods/session-panel/hooks/ui/components.tsx` (line 129) and a test for it
- `mods/session-panel/DESIGN.md` (that one sentence), `mods/session-panel/.claude-plugin/plugin.json` (the version)

## Files you must NOT touch

- `mods/session-panel/hooks/features/agents/agents.upkeep.ts`,
  `mods/session-panel/hooks/features/agents/agents.repository.ts`, any setting of Claude Code

## What to do

1. Paint the screens with today's code (`node screens/shoot.mjs`) and keep the pictures outside the repo.
2. Run the session, look at both pages and at the log, and decide.
3. Move the tests and the screens to `agent.report` while the hook is still there, and see them pass.
4. Take the hook out with what hangs on it. The same tests pass unchanged.
5. The line in `Choice`, with its test seen to fail first.

## Acceptance

- The outcome has, for the stopped and for the failed agent, the log's line about the hook and what its page showed.
- `grep -rn "SubagentStop\|endsNow" mods/session-panel` finds nothing.
- The pictures of all painted screens are pixel for pixel those of step 1.
- In a live session with the mod from a folder, an agent ends, its page has the report, and no notice about a skipped
  hook comes.
- No text from a real session is in the repo.
- `npm run check` in `mods/` exits 0, and `npm run check` at the root exits 0.

## Found on 2026-12-28

The live check of step 2 is done, and the table is in [the todo](../../todos/the-panes-stop-hook-never-runs.md). The hook ran for neither the
stopped nor the failed agent. Two things in this brief don't hold, though:

- **The hook isn't dead everywhere.** Claude Code passes `classic.*` by a mod only with managed settings or in a Team or Enterprise
  organization. In any other session the hook runs when an agent ends normally, just before its report. It also adds
  [a row for each agent that Claude Code starts for itself](../../todos/the-pane-lists-agents-that-nobody-sent.md). Without the hook those
  rows are gone, and the pages of all four endings stay the same.
- **Two decisions collide.** "A second report of an ended agent replaces the text and leaves the time" and "What they assert stays word
  for word" can't both hold. The test "agents: a stop that lands before its spawn is recorded keeps its report and its end" fails with
  `agent.report`: an agent that is resumed and reports before its second start is recorded stands under Working. The other ten moved tests
  of the file, and the two in `app.test.tsx`, pass word for word.

**To decide:** a second report of an ended agent also moves its end. With `endsNow: true` in the `agent.report` hook every moved test passes
with its assertions unchanged, and `ended-agents`, `agent-list` and `agent-rows` pass as well. Then `endsNow` and `endedAgain` go, and what
stays is what the hook does today. The other way is to leave the time, and that test then expects the resumed agent under Working until
the agent list says that it ended.

## Outcome (2026-12-28)

**The title doesn't fit what was done: the hook stays.** The premise of this task was wrong. `classic.SubagentStop` does run, for an agent
that finishes, in a session without managed settings and outside a Team or Enterprise organization. The four sessions it was read from
(task 146) never ran it.

**What the trial showed for each ending,** in private sessions of Claude Code 2.1.358 with the mod from a folder. A small local program gave
the model's answers in place of the cheapest model; Claude Code, the agents and the hooks were the real ones.

| The end of the agent | The hook | Its page |
| --- | --- | --- |
| finished | ran, just before `agent.report` | Done, with its report |
| stopped by hand | never raised | Stopped |
| failed (a model that doesn't exist) | never raised | Failed |
| out of turns (`maxTurns: 1`) | never raised | Done, with no report |

The decision to take the hook out needed a log that says for the stopped and the failed agent that it was skipped. The log says neither
"ran" nor "skipped" for them, and for a finished agent it says "ran".

**So all that hangs on the hook stays as it was:** `endsNow` and `endedAgain`, the tests and the painted screens that end an agent with this
event, and the sentence in `DESIGN.md` about a stop that another hook blocks. The question at the end of "Found on 2026-12-28" needs no
answer: a second report of an ended agent replaces the text and leaves the time, and the hook moves the time where it runs, as before.

**What was built, session-panel 1.19.1:** `Choice` holds `lastTogether` at the number of its buttons, with `Math.max(0, ...)` in
`hooks/ui/components.tsx`. Its test is in `hooks/pane/tab-strip.test.tsx`, beside the one for the row of tabs: "tabs: a row that is to keep
five buttons together and has four keeps all four on one line".

- Without the line it fails: three buttons stand in the row that wraps, and the last one alone in the box.
- Broken once with `Math.max(1, ...)` it fails too: the first button stands outside the box.
- All 51 pictures of the 17 painted screens are the same as before it, pixel for pixel.

**Checks.** `npm run check:fast` at the root and in `mods/`, the tests of `tab-strip.test.tsx` (12) and `bash corpus/lint.sh` exit 0.
The full `npm run check` in `mods/` is not part of this list.

**Of the Acceptance** the search that finds no `SubagentStop` and no `endsNow` doesn't hold, on purpose, and a trial of the mod from a folder
can still bring the notice about a skipped hook where Claude Code skips it. No text from a real session is in the repo.

**Left open:** [the pane lists agents that nobody sent](../../todos/the-pane-lists-agents-that-nobody-sent.md), which this hook causes.
