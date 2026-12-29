---
title: A workflow's agent may stay under Working for good
created: 2026-12-29
status: open
tags: [mods, agents]
---

# A workflow's agent may stay under Working for good

Seen while task 158 was built, read in the code and not tried.

Task 158's trial showed that the end of a workflow's agent reaches the session pane only through the stop hook: no
report is raised for it. The pane's upkeep, which ends a row whose agent is no longer listed as running, leaves
workflow agents out on purpose (`isSettleable` in `mods/session-panel/hooks/features/agents/agents.upkeep.ts`). So
where the stop hook doesn't run, the row has nothing left that ends it:

- a session in which Claude Code skips the hook (managed settings, or an organization that turns plugin hooks off);
- a hook that fails or is stopped. Task 153 saw no stop event for those endings.

To find out first: whether `$.agent.list()` names a workflow's agents at all, and with which state once they have
ended. If it does, the upkeep can take them in after a wait; if it doesn't, a workflow's own end could end its rows.

Beside it, `mods/session-panel/DESIGN.md` (the paragraph on what the pane keeps of agents) doesn't say that an agent
Claude Code starts for itself has no row. The step that would have written it fell away with task 158's fallback.
