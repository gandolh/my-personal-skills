---
title: The pane's stop hook never runs
created: 2026-12-25
status: done
tags: [mods, agents]
---

# The pane's stop hook never runs

Closed on 2026-12-28 with task 153: **the title is wrong and the hook stays.** It ran for an agent that finished, in
a session without managed settings and outside a Team or Enterprise organization. What was tried is at the end of this page.

Promoted on 2026-12-27 to [task 153](../briefs/done/153-the-panes-hook-that-never-runs-goes.md).

Left by [task 146](../briefs/done/146-an-agents-report-stands-when-claude-code-skips-the-stop-hook.md). The session pane listens to
`classic.SubagentStop` (`mods/session-panel/hooks/features/agents/agents.controller.ts`), and Claude Code 2.1.358 hands that event on
past every mod. In four private sessions it never ran, and all agents had their report from `agent.report`.

With the mod from a folder (`--plugin-dir`) Claude gets a notice about the skip, 695 characters in its context, and may mention it
in a reply. With the installed mod no notice came.

**To decide:**

- **Take the hook out.** Nothing was lost in the sessions, and a trial has no notice any more. `endsNow` in `agents.service.ts` goes
  with it, and so does the sentence in `DESIGN.md` about a stop that another hook blocks. First check an agent that is stopped by
  hand and one that fails: neither was tried.
- **Or leave it,** in case a later Claude Code lets the event through again. Then a comment in the code says that it doesn't run
  today.

## Tried on 2026-12-28: the hook runs in some sessions, and for neither of the two endings

The two endings were tried in private sessions of Claude Code 2.1.358 with a configuration folder of their own and the mod from a folder.
They had no account: a small program on localhost gave the model's answers. Claude Code, the agents and the hooks were the real ones.

**The hook does run there.** The debug log says at the start:
`cc-plugin-sec-default@builtin not seated: no managed settings and not a Team or Enterprise organization (none)`. So the events
`classic.*` pass by a mod only where that part of Claude Code is seated. In every other session they reach it, and "never runs" above holds
for the four sessions of task 146 only.

| The end of the agent | `classic.SubagentStop` | `agent.report` | Its page |
| --- | --- | --- | --- |
| done | ran | came after it, `completed` | Done, with its report |
| stopped by hand | wasn't raised: neither run nor skipped | `stopped` | Stopped |
| out of turns (`maxTurns: 1`) | wasn't raised | `completed` | Done, with no report |
| its model doesn't exist | wasn't raised | `failed` | Failed |

A copy of the mod without the hook drew the same four pages.

**What the hook does add there** is a row for each agent that Claude Code starts for itself:
[a todo of its own](the-pane-lists-agents-that-nobody-sent.md).
