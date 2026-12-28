---
title: What the Notes tab brief left
created: 2026-12-24
status: done
---

Promoted on 2026-12-24 to [task 144](../briefs/done/144-the-pencil-never-stands-alone-on-a-line.md) (drawing approved), [task 145](../briefs/done/145-notes-and-questions-start-their-text-in-one-column.md) (drawing approved), [task 146](../briefs/done/146-an-agents-report-stands-when-claude-code-skips-the-stop-hook.md), [task
147](../briefs/done/147-the-painted-screens-follow-the-newer-vs-code-extension.md) and [task
148](../briefs/done/148-three-tests-that-hold-an-absence-are-seen-to-fail.md). What is still open is marked below.

Left by brief 134 (session-panel 1.17.0) and by 131 before it. The lost "to" of a reminder came
back with [brief 135](../briefs/done/135-a-reminder-note-keeps-its-to.md).

**For the owner to say**

- **In VS Code at 320 px the pencil stands alone on a second line of the tab row.** At 240 px the row had two lines
  before and still has. The terminal's row drops the flower when it doesn't fit; the same rule for the other surfaces
  would keep one line, and it is a change to what the row shows, so it is drawn first.
- (Still open.) **Are the notes too many, too few or the wrong ones?** After a day of use.

**Faults and gaps**

- In a private session Claude Code's built-in `sec-default` skipped the mod's `classic.SubagentStop` hook
  (`mods/session-panel/hooks/features/agents/agents.controller.ts`) and sent Claude a notice about it, which Haiku then
  mentioned in a reply. Check it in a normal session: agent reports come through that hook.
- Notes 10 and up start their text one column to the right of notes 1 to 9, as questions do. With no blank row between
  two notes it shows more.
- In the terminal a note's text has 35 columns and the drawing's 33, so one line of the five-notes screen breaks one
  word later, and the off mark stands one column further right than drawn.
- `screens/vscode-mirror.mjs` copies extension 2.1.332; 2.1.353 is installed.
- `hooks/hooks.test.mjs` near line 893 holds a 3-second wall-clock limit, which a busy machine can miss.
- Brief 131: pat's return to rest was read in the code and in tests, not measured in a live session.
- Three of brief 134's tests guard an absence and were never seen to fail: notes never cause "Needs you", the call is
  not listed under Network, and nothing is pressed past the end of a roomy row.

**For a builder**

- In `screens/`, a wrapping `Text` inside a row needs a Box with `flexDirection="column"` around it, or `shoot.mjs`
  fails with "text wraps inside a row".
- A trial copy under another plugin name must also rename `mcp__session-panel__` in `hooks/`, or its tools never match.

Closed on 2026-12-27. The owner used the Notes tab and called it about right. Its faults were closed by tasks 141, 144,
145, 147 and 148, and the hook that never runs is [task 153](../briefs/done/153-the-panes-hook-that-never-runs-goes.md).
