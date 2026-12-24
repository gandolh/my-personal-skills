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

- [x] The tests of steps 1 and 2 pass.
- [x] In the private session nothing ends in `↓ … more` and the wheel moves nothing, in the three heights. Name what was
      opened.
- [x] No row is cut by the guard: the last row of each view is its own last row or the page row. Quote the agent's page
      with the long report.
- [x] Without a dock the tab row stands on the same terminal row for every tab.
- [x] The builder's captures stand beside the drawing. Where they differ, the outcome says where and why.
- [x] `npm run check` exits 0 in `mods/` and at the root.

## Owner steps

- `/reload-plugins` in the sessions that are open. Then turn the wheel over the pane: nothing moves.

## Outcome (2026-12-24)

Built in session-panel 1.15.0, the commit ending in `(brief 132)`. Nothing in the pane scrolls in the terminal, and the box that
scrolled is gone. `SectionedPage` in `hooks/ui/sections.tsx` counts a page and opens one section by page where not all fit.

**The agent's page with a long report** in a private session (Claude Code 2.1.358, invented records, 44 columns, a window of 34 rows). The
number is the row of the pane, and the last row of the room is 25:

```
 4 |b: ‹ Back
 5 |✓ Read the whole cookbook și țuica de la
 6 |țară
 7 |Done · general-purpose · Haiku 5.5 · by
 8 |Check the recipe page
 9 |1m 53s · 31.0k tokens · 4 failed of 12 calls
11 |▾ Report
12 |  # The cookbook
   |  … seven more
20 |    - `pan/0.md`
22 |▸ Calls  8 of 12
23 |▸ Agents  1 agent
24 |▸ Prompt
25 |                               n: 117 more ›
27 |Context                          18%    301k
```

**What was tried to make something scroll, or to lose a row**, each with three to six steps of the wheel down and up:

- Every tab, an agent with a report of 126 rows and its second page, its calls with errors of two rows, its prompt, an agent whose
  page is short, the main conversation, its results and its calls, a call with 16 changed fields and with 66 raw lines, a call with one
  long text, and an open file of 60 lines. In windows of 24, 34 and 49 rows at 44 columns, which are panes of 20, 30 and 45, and in 34 rows at 40 and
  60 columns, the last one in the light theme. Nothing moved, no row said `↓ … more`, and the last row was the one that turns or the
  view's own last one.
- Windows of 20, 18, 16, 14 and 12 rows at 40 and 44 columns. At 18 a page with four
  sections keeps `‹ Back` and one row of the open one, and `Week` gives way. At 16 all three meters do. At 14 and 12 there is no room for the
  meters at all. The wheel moves nothing there either.
- A window of 100 columns, where the pane is a box over the prompt and has 11 rows: the row of tabs stands on row 24 for all five
  tabs. The three meters stand there under every list and under an open file of one line. A page needs one row more, and `Week`
  gives way.
- A report with tabs, blank lines, ✅, Chinese characters and ș and ț.

**Four things this found.**

- In the pane of 20 rows a page with four sections had one row for the open one, so its report had 126 pages. The head gives up its last
  rows now, and the open section keeps three.
- Rows were counted by characters, so a report with ✅ or Chinese ones would have lost the end of a row. `cutToRows` counts two
  columns for a wide character now, everywhere it is used. An emoji of two characters counted right before.
- With 200 changes and 80 lines no longer the limit, a page of 2,000 changed fields took 800 ms to draw, and the pane draws every few
  seconds. A block is drawn only where it shows now, and the pages are counted in one pass. The same page takes 40 to 50 ms, as in
  1.14.0. An answer of 12,000 lines takes 40 ms, where its first 80 lines took 10.
- The first version kept six rows for every view. In a pane of 11 rows that took `Week` away under the lists too. Now the room is
  what it is, and only a view that needs more pushes the meters.

**Against the drawing.** `agent-page.webp` and `call.webp`: the head, the order, the headings without a mark while everything is open, and
the closed `▸ Prompt` match. Three things differ, all of the data or of earlier briefs: the invented report is longer, so its page is one
of those that open one section; the second line of facts says how many calls failed (127); and the picture of the call was drawn with
a write between the two answers, which the invented calls of the trial do not have. A test holds that row.

**What the brief left open, and what was built:**

- The headings under the open section stand between it and the row that turns, so that row is the last one of the room. A blank row parts
  them from the section while it has room for it.
- A press on the open heading leads back to the first section. So `▾ Prompt` folds as before.
- `28 more ›` and `‹ previous` turn a text or the changes. Calls and agents say `older` and `newer`, as their lists do.
- `Transcript` stands right under the facts, as `Raw` does on a call's page.
- What is open is kept with the page it was opened on. Claude can go to another agent by itself, and that one opens anew.
- The stored value of the open agent has a new shape, so a session that had a page open comes up on the list after the update. A call's
  page stays open.
- `Show all` is gone in the terminal, because the pages reach everything, and stays elsewhere.
- What changed on a call's page has no heading while everything is open, as drawn. It is called `Changes`, or `Last answer` after `Raw`,
  where the writes are a heading beside it.
- The room of the view is a `minHeight`. Only the terrarium has a box of a fixed height, because it loses its top.

**Tests.** 21 in `tests/sections.test.tsx` and 1 in `format.test.ts`. 60 lines were broken one at a time, and 15 passed at first. Each got a
test, so one fails for every line now but one, which only saves drawing what does not show. **Older tests that changed on purpose:** those that counted two columns for the scroll bar (the width of
a question, of facts, of an error, and the pictures and PDFs of `preview/`), the heading `▾ Calls`, which is plain text on a page that fits, the
8 rows of a prompt, which are for other surfaces now, the quota's place under the part that scrolled, and the box around the scene in
`terrarium/`, which is the second one that cuts.

**Files outside the list of the brief:** `hooks/ui/sections.tsx` and `hooks/common/open-section.ts` (new), `ui/pages.tsx` (what stands under a
list, and drawing only what shows), `common/format.ts`, `network.actions.ts` and `network.repository.ts` (which section is open),
`types/index.d.ts`. In `preview/` and `terrarium/` only the numbers in the tests above.

**The private sessions** had no key and sent nothing.

**The gates** exited 0 in `mods/` and at the root, one after the other.
