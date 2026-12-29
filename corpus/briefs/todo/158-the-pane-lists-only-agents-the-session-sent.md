# Task 158: The session pane lists only the agents that the session sent

**Depends on:** none

**Builder:** Opus: a live trial of three kinds of agent, then a removal that moves about fifteen tests to another
event.

**Before you start:** run `brief-board guide`.

Filed 2026-12-29 from the open todos of this project, after each was read again in the code. Line numbers are from
that day.

## Context

The Agents tab gets one or two rows more after each turn, with a piece of an id for a name. They are agents that
Claude Code starts for itself, such as the one that suggests the next prompt. They will no longer be listed.

From the todo `the-pane-lists-agents-that-nobody-sent`, seen in a private session of Claude Code 2.1.358. The mod
hears of an agent's end in two places (`mods/session-panel/hooks/features/agents/agents.controller.ts`):
`agent.report` (`:15-24`) and `classic.SubagentStop` (`:26-39`). Only the second comes for Claude Code's own agents,
with an empty `agent_type`, and `saveStop` makes a row for any id it doesn't know
(`mods/session-panel/hooks/features/agents/agents.service.ts:83-84`). The event reaches a mod in every session without
managed settings and outside a Team or Enterprise organization.

Task 153 (`corpus/briefs/done/153-the-panes-hook-that-never-runs-goes.md`) tried a copy of the mod without that hook.
An agent that finished, one that was stopped, one that failed and one that ran out of turns had the same four pages,
and none of the false rows came. The task kept the hook because its reason for the removal, a hook that never runs,
was wrong. An agent that is resumed, one in the background and one of a workflow were not tried without it.

## Decisions

All settled. None is open.

- **The hook goes.** Nothing that a person sees needs it, by the four endings above. Where Claude Code skips the hook,
  the notice of 695 characters about it goes as well.
- **The three kinds that nobody tried come first,** on a copy without the hook.
- **If one of them loses its report or its end without the hook, the hook stays,** and makes no row for an id the pane
  doesn't know when `agent_type` is empty. The outcome says which kind it was, and the steps on `endsNow`, the moved
  tests and the design page fall away.
- **A second report of an ended agent also moves its end.** So `endsNow` and `endedAgain` go, and what stays is what
  the hook does today where it runs. Task 153 found that all moved tests then pass with their assertions word for
  word. With the time left as it is, an agent that is resumed and reports before its second start is recorded would
  stand under Working.
- **`agent.report` still makes a row for an id the pane doesn't know,** with what the agent list says of it. No such
  report came for Claude Code's own agents.
- **The tests and the painted screens end their agents with `agent.report`,** in the way
  `mods/session-panel/hooks/features/agents/ended-agents.test.tsx:42-52` does it. Only the test about a stop that
  another hook blocks goes, because it is about the hook alone.
- **Rows that a running session has already kept stay** until its list is cleared. Nothing stored is rewritten, and
  the `shape` tag stays.
- **Nothing to draw:** wrong rows go away and nothing is added. No painted screen has such a row.
- **No paid eval,** since no text of a skill changes. **A patch version of the mod.**

## Files you OWN

- `mods/session-panel/hooks/features/agents/agents.controller.ts`,
  `mods/session-panel/hooks/features/agents/agents.service.ts`,
  `mods/session-panel/hooks/features/agents/agents.test.tsx`
- `mods/session-panel/tests/app.test.tsx`, `mods/session-panel/screens/fixture.tsx`
- `mods/session-panel/DESIGN.md` (line 190: the sentence on a blocked stop goes, and one says that Claude Code's own
  agents have no row), `mods/session-panel/.claude-plugin/plugin.json` (the version)
- `corpus/wiki/status.md`, `corpus/log.md`

## Files you must NOT touch

- `mods/session-panel/hooks/features/agents/agents.upkeep.ts`,
  `mods/session-panel/hooks/features/agents/agents.repository.ts`, any setting of Claude Code, the plugin's own
  version

## What to do

1. **The trial,** as task 153 did it: a private session with a configuration folder of its own, the mod from a folder,
   invented tasks, and a small local program that gives the model's answers, so it needs no account and costs nothing.
   An agent that ends and is resumed, one in the background and one of a workflow, each with today's mod and with a
   copy without the hook. Compare the rows and the pages.
2. Paint the screens with today's code (`node screens/shoot.mjs`) and keep the pictures outside the repo.
3. A test, seen to fail: a `classic.SubagentStop` with an id the pane doesn't know and an empty `agent_type` adds no
   row.
4. Let every report of an ended agent move its end. Move the tests and the screens to `agent.report` while the hook is
   still there, and see them pass.
5. Take the hook out with `endsNow`, `endedAgain` and the test on the blocked stop. The same tests pass unchanged.
6. The sentence in `DESIGN.md` and the version.

## Acceptance

- The outcome has a table for the three kinds: the rows and the page with the hook and without it.
- In a live session with the mod from a folder, five turns with one agent give one row. No notice about a skipped hook
  comes.
- `grep -rn "SubagentStop\|endsNow\|endedAgain" mods/session-panel` finds the new test and nothing else.
- The assertions of the moved tests are word for word those of today, as `git diff` shows.
- The pictures of all painted screens are pixel for pixel those of step 2.
- No text from a real session is in the repo.
- `npm run check` in `mods/` exits 0, and `npm run check` at the root exits 0. Deploy step: none.
