---
title: The pane's stop hook never runs
created: 2026-12-25
status: promoted
tags: [mods, agents]
---

# The pane's stop hook never runs

Promoted on 2026-12-27 to [task 153](../briefs/todo/153-the-panes-hook-that-never-runs-goes.md).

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
