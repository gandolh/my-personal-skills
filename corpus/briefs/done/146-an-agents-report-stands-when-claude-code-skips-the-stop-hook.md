# Task 146: An agent's report stands on its page when Claude Code skips the pane's stop hook

**Depends on:** none.

**Builder:** Opus: a live session decides which of three results it is, and two hooks and a timer meet in one record.

**Before you start:** run `brief-board guide`.

Filed 2026-12-24 from this repo's open todos, which the owner had read and asked to be built: stored data stays as it
is, and nothing a person sees changes without an approved drawing. The code was read again before filing. Line numbers
are from that day.

## Context

The session pane learns that an agent has ended from two of Claude Code's events. In a private session one of them was
skipped by Claude Code's own `sec-default`, and Claude got a notice about it that it then mentioned in a reply. Nobody
has looked whether this happens in a normal session, or what the pane loses.

The two are in `mods/session-panel/hooks/features/agents/agents.controller.ts`: `agent.report` (lines 15-24) and
`classic.SubagentStop` (lines 26-39). The skipped one is the second. So the todo's words "agent reports come through
that hook" are half of it: `saveStop` (`mods/session-panel/hooks/features/agents/agents.service.ts:76-91`) takes the
outcome and the text from either. What only the second one brings is the exact end of an agent that goes on after its
report (`endsNow`). A third way ends a run without any text: `settleRuns`
(`mods/session-panel/hooks/features/agents/agents.upkeep.ts:28-41`) reads the agent list.

Seen by the builder of brief 134, in a trial copy of the mod under another name. The engine's type files say nothing
about `sec-default`. The rest is read in the code, not run.

## Decisions

All settled. None is open.

- **Show it first.** A private session with invented content, the installed mod under its own name and the cheapest
  model, starts one small agent in the foreground and one in the background. It costs a few thousand tokens.
- **Each of the three results has its answer:**
  1. **The hook isn't skipped.** It was the trial copy only. Nothing changes, and the outcome note says so.
  2. **It is skipped, and both pages have their report.** `agent.report` carries it, so the code stays. The outcome
     note holds the notice's exact words, how many characters it puts into Claude's context at each end, and what set
     it off. A new todo asks what to do about the notice.
  3. **It is skipped, and a report is missing.** Then a run that ended without one takes it from the end of the
     agent's own saved file: the last text the agent wrote, through the same mask and the same cut (`maskedCut`,
     `REPORT_LIMIT`) as any other.
- **For the third, the reader is new and stands in** `mods/session-panel/hooks/features/agents/agent-files.ts`.
  `readSavedRun` there reads the first 16 KB of the file for the start time and leaves the report empty, so it can't
  be used as it is.
- **What a page shows doesn't change in form:** the same heading and the same text as when the hook runs.
- **A patch version of the mod,** only for the third result.

## Files you OWN

- `mods/session-panel/hooks/features/agents/agent-files.ts`,
  `mods/session-panel/hooks/features/agents/agents.upkeep.ts`
- `mods/session-panel/hooks/features/agents/agents.test.tsx`, `mods/session-panel/.claude-plugin/plugin.json` (the
  version)

## Files you must NOT touch

- `mods/session-panel/hooks/features/agents/agents.controller.ts`, the settings of Claude Code, any security setting:
  a hook that is skipped by a protection isn't worked around, it is lived with

## What to do

1. Run the session above and look at three things: the two agents' pages, the notice, and Claude Code's own log for
   the skip.
2. Decide by the list. For the first two results, write the outcome and stop.
3. For the third, write the test first: an agent that leaves the list with no event, whose saved file ends in a text.
   Then the reader.

## Acceptance

- The outcome note names which of the three it was, with the words of the notice or the sentence that none came.
- For the third result, the page of an agent whose stop was skipped shows its report in a live session.
- No text from a real session is in the repo: the examples are invented.
- `npm run check` in `mods/` exits 0, and `npm run check` at the root exits 0.

## Outcome (2026-12-25)

**The second of the three: the hook is skipped, and in the four sessions every page had its report.** An agent that is stopped by
hand and one that fails weren't tried. No code changed and no version.

Four private sessions on Haiku 5.5, Claude Code 2.1.358, with invented tasks. Three had the installed mod under its own
name, one the mod from a folder (`--plugin-dir`).

| The agent | Its page |
| --- | --- |
| in the background, two of them one after the other | both have their report |
| in the foreground | has its report |
| started by another agent | has its report |
| went on after its report, because Claude asked it again | has the second report, and the end of the second one |
| told to end with plain text and hand nothing back | has its report |

In an interactive session this Claude Code puts every agent in the background, also one that Claude was told to wait for. The
foreground one ran in a session with `CLAUDE_CODE_DISABLE_BACKGROUND_TASKS=1`.

**The skip.** Claude Code's own `sec-default` runs before every mod, takes each `classic.*` event and hands it on past the
mods. Its debug log says so at every end of an agent, or counts the ends of the last ten seconds:
`session-panel: classic.SubagentStop bypassed by cc-plugin-sec-default (tier user); beneath runs`. `agent.report` comes through
right after it, and it is where all the reports above came from. So `classic.SubagentStop` never ran in any of the four.

**The notice.** None came in the three sessions with the installed mod. The session with the mod from a folder had one, in
the middle of Claude's turn, when the first of its two agents ended:

> session-panel: its classic.SubagentStop hook was skipped. "cc-plugin-sec-default" runs first and sent the event on past it.

It has 123 characters, 164 with its tags, and 695 as Claude reads it, with the frame that says it isn't from a person. The second agent ended within
ten seconds and gave none. So a person who installed the mod pays nothing for the skip, and Claude mentions it only in a trial
of the mod's builders. Older sessions with Claude Code 2.1.355 had the notice too, and how the mod was loaded there isn't known.

[The todo](../../todos/the-panes-stop-hook-never-runs.md) asks what becomes of a hook that never runs.

`npm run check` exits 0 in `mods/` and at the root, after the last brief of this run.
