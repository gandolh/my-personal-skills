---
title: The session pane lists agents that nobody sent
created: 2026-12-28
status: done
tags: [mods, agents]
---

# The session pane lists agents that nobody sent

Promoted to [task 158](../briefs/done/158-the-pane-lists-only-agents-the-session-sent.md) on 2026-12-29, and closed with it. The second of
the two ways at the end of this page was built: an agent of a workflow has its end and its report from the hook alone.

Seen while [task 153](../briefs/done/153-the-panes-hook-that-never-runs-goes.md) was tried, in a private session of Claude Code 2.1.358 with
the mod from a folder. The Agents tab had one or two rows more after each turn, all under Done, with a piece of an id for a name:

```
Done 4
 ✓ a0f29a24                              21s ago
 ✓ a7014d0b                               1m ago
 ✓ a91dff06                               1m ago
 ✓ Describe the kettle                    1m ago
```

Only the last one was an agent of the session. The others are Claude Code's own, such as the one that suggests the next prompt. They raise
`classic.SubagentStop` with an empty `agent_type`, and the mod's hook
(`mods/session-panel/hooks/features/agents/agents.controller.ts`) makes a run out of each. No `agent.report` comes for them.

It happens where that event reaches a mod, which is any session without managed settings and outside a Team or Enterprise organization
([what was tried](the-panes-stop-hook-never-runs.md)). By that rule a person with an account of their own has these rows today. How many the pane keeps
was not looked at: it holds 400 agents.

In a copy of the mod without the hook the same four agents gave the same four rows and pages, and none of these came. Task 153 kept the
hook, so they still come.

**To decide:** the hook goes for this reason, or it makes no run for an agent it doesn't know whose `agent_type` is empty. The second wasn't
tried, and whether an agent of the session can come with an empty `agent_type` was not looked at.
