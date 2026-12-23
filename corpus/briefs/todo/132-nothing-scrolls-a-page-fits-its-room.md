# Task 132: Nothing scrolls: a page fits its room, and the scroll box goes

**Drawing:** [the approved pictures](../../../design/123-the-session-pane-tabs-pages-and-terrarium/README.md), approved
2026-12-23: `agent-page.webp` and `call.webp`. A picture shows the pane after all ten briefs, and this brief builds its
own part. Where a number here and the drawing differ, the drawing wins.

**Depends on:** 124 (a call's page), 127 (an agent's page), 128 (the paging helper) and 129 (the open file). It is the
last of the briefs for "nothing scrolls": after it no view needs the box that scrolls.

**Builder:** Opus, on the owner's word of 2026-12-23 for this batch.

**Before you start:** run `brief-board guide`. Read `mods/session-panel/CLAUDE.md`, `docs/architecture.md`, `DESIGN.md`
and [the sweep](../../wiki/session-panel-sweep-2026-12.md), part 3, with its two traps at the end.

Filed 2026-12-23 on the owner's words: "No scroll should be in the mod neither." Line numbers are from commit `864fe14`.
The two traps were seen that day in a scratch copy.

## Context

Three pages can still be taller than the pane after tasks 128 and 129:

| Page | What can grow |
| --- | --- |
| One agent | 8 calls of up to 3 rows (`RECENT_CALLS`, `agent-detail.view.tsx:33`), its own agents without a bound, the report and the prompt once they are opened whole |
| The main conversation | 3 rows of context, 5 results, 8 calls, and every agent again |
| One call | 200 changes of up to 3 rows, or 80 raw lines; past 80 lines the text stops without a word (`RAW_LINES`, `diff.view.tsx:17`) |

The view under the tabs is still a box that scrolls (`drawBody`, `pane/pane.view.tsx:57`), with two columns kept free at
the right of every row (`SCROLLBAR_ROOM`).

Two things were seen in the scratch copy. Taking `overflowY="scroll"` away is not enough: when the drawing is taller than
the pane, Claude Code scrolls the whole pane, tabs and meters included. A root Box of the pane's height with
`overflow="hidden"` stops that, but then every row shrinks: lines vanished and two meters were drawn over each other. It
worked with `flexShrink={0}` on the tabs, on the meters and on a box around the view.

In the seat without a dock the pane is as tall as its content, so the tab row moves when the tab changes.

## Decisions

All settled. None is open.

- **A page is a head and sections.** The head never moves: `‹ Back`, the title, the facts, and a page's own buttons.
- **When all of a page fits the room, every section is open,** as today. The prompt of an agent stays folded until it is
  pressed (task 127).
- **When it does not fit, one section is open and the others are their headings,** `▸ Calls  8`. The open one takes the
  rows that are left and turns by page with the row of task 128 (`n`, `p`), on the last row of the room. A press on
  another heading opens that one in its place.
- **Which one is open first:** on an agent's page the report when it ended and the calls while it works; on the main
  conversation's page the context; on a call's page the changes.
- **The main conversation's page loses its section Agents.** The list is one press back.
- **A call's page reaches every line.** `RAW_LINES` and `DIFF_LINES` go: the pages replace them.
- **Every row of a page is one row.** Text that wraps is counted with `cutToRows`, as in task 128.
- **The box that scrolls goes,** in the terminal. `drawBody` draws the view as it is. `SCROLLBAR_ROOM` goes, and
  `kit.columns` is the pane's `bodyColumns`, so every row gets its two columns back.
- **A guard stays:** a root Box of `kit.bodyRows` rows with `overflow="hidden"`, and `flexShrink={0}` on the tab strip,
  on the meters and on a box around the view. It cuts without a word, so it is a guard and not the way a view fits: the
  counting has to be right first.
- **The pane keeps its height in every seat,** so the tab row stands still without a dock too.
- **Other surfaces** scroll the whole pane as today and draw every section open.
- **A minor release.**

## Files you OWN

- `mods/session-panel/hooks/pane/pane.view.tsx`, `hooks/ui/components.tsx` (`makeKit`, `SCROLLBAR_ROOM`, and what a
  section needs to say how many rows it takes)
- `hooks/features/agents/agent-detail.view.tsx`, `agents.actions.ts`, `agents.repository.ts` (which section is open),
  `hooks/features/network/diff.view.tsx`, and their tests
- `DESIGN.md` (the paragraph about the order of the pane and "the one part that scrolls"), `README.md`,
  `docs/architecture.md` where it names the scroll box, `plugin.json`

## Files you must NOT touch

- `hooks/pane/tab-strip.tsx`, `hooks/features/terrarium/`, `hooks/features/preview/`, the lists of task 128.

## What to do

1. Tests first, at a room of 22 rows: an agent's page with a report of 3 rows and 2 calls has both open; with a report of
   40 rows the report is open by page and Calls is a heading; a press on Calls opens it and folds the report; a working
   agent opens on its calls; the main conversation's page has no Agents section; a call with 120 raw lines reaches line
   120 by page; no row of the pane is drawn in fewer columns than `bodyColumns`.
2. A test for the frame: the root has the pane's rows, and the three parts do not shrink.
3. The pages, then the frame, then the documents.
4. Look at it in a private session at 44 columns, in panes of 20, 30 and 45 rows, docked and without a dock: every tab,
   an agent with a long report, a call with a long answer, an open file.

## Acceptance

- [ ] The tests of steps 1 and 2 pass.
- [ ] In the private session nothing ends in `↓ … more` and the wheel moves nothing, in the three heights. Name what was
      opened.
- [ ] No row is cut by the guard: the last row of each view is its own last row or the page row. Quote the agent's page
      with the long report.
- [ ] Without a dock the tab row stands on the same terminal row for every tab.
- [ ] The builder's captures stand beside the drawing. Where they differ, the outcome says where and why.
- [ ] `npm run check` exits 0 in `mods/` and at the root.

## Owner steps

- `/reload-plugins` in the sessions that are open. Then turn the wheel over the pane: nothing moves.
