# Task 128: Nothing scrolls: a list turns by page

**Drawing:** [the approved pictures](../../../design/123-the-session-pane-tabs-pages-and-terrarium/README.md), approved
2026-12-23: `files.webp` and `files-last.webp`. A picture shows the pane after all ten briefs, and this brief builds its
own part. Where a number here and the drawing differ, the drawing wins.

**Depends on:** 126 (it gives the pane its `room`) and 127 (it decides how many rows an agent takes). Tasks 129 and 132 do
the pages that are not lists, and 132 takes the scroll box away.

**Builder:** Opus, on the owner's word of 2026-12-23 for this batch.

**Before you start:** run `brief-board guide`. Read `mods/session-panel/CLAUDE.md`, `docs/architecture.md`, `DESIGN.md`
and [the sweep](../../wiki/session-panel-sweep-2026-12.md), part 3.

Filed 2026-12-23 on the owner's words: "No scroll should be in the mod neither." Line numbers are from commit `864fe14`.

## Context

In the terminal the view under the tabs is a box that scrolls (`drawBody`, `pane/pane.view.tsx:57`). A list that is
longer than the box ends in `↓ 22 more`, and the rest is reached with the wheel. Two columns at the right are kept free
for the scroll bar (`SCROLLBAR_ROOM`, `ui/components.tsx:104`).

Each list has its own bound, and some have their own way to show more:

| List | What bounds it today |
| --- | --- |
| Agents | Failed, Done and Idle show 5 rows, then a button `3 more` (`SHORT_ROWS`, `agents.view.tsx:20`); every group stops at 60 |
| Files | 150 files (`FILE_ROWS`, `files.view.tsx:16`); a failed file has its reason on two rows |
| Network | every endpoint of the kept calls |
| Questions | 12 questions (`COUNT_LIMIT`, `questions.service.ts:17`), each wrapped by the terminal |

## Decisions

All settled. None is open.

- **A list shows the whole blocks that fit the pane's `room`, and no more.** A block is what belongs together: an agent
  with its lines, a file with its reason, a call with its lines, a question with its suggestion.
- **When something is left over, the last row of the room turns the page.** At its right end stands `12 older ›`, key
  `n`, with the number of blocks on the pages after this one. From the second page on `‹ newer` stands at its left end,
  key `p`. The row is always the last one of the room, so a second press needs no move of the pointer.
- **Questions go from the oldest to the newest,** so its row says `3 later ›` and `‹ earlier`.
- **A heading never stands alone at the end of a page.** A group that goes on repeats its heading on the next page. A
  folded group is its heading alone, as today.
- **A block taller than the room** is cut to the room, and its last row ends in `…`.
- **A tab opens on its first page.** The page is kept per tab in the pane's state and goes back to the first when the tab
  is chosen.
- **The rows are counted, not measured.** Marks, headings and list rows take one row each already (`oneRowCut`). Text that
  wraps goes through `cutToRows` (`common/format.ts:91`): a failed file's reason, cut to one row, and a question's text
  and suggestion, which the terminal wraps by itself today (`questionText`, `questions.view.tsx:40`).
- **One helper does the paging** for the four lists, in `hooks/ui/`. Each list hands it its blocks with their rows and
  which of them are headings.
- **What goes:** `SHORT_ROWS`, the buttons `3 more` and `Show less`, and the note `older agents not shown` inside a
  group. The bounds of the stores stay (60 agents a group, 150 files), and a note about what they leave out is the last
  block of the last page.
- **Only the terminal.** Other surfaces scroll the whole pane, as `DESIGN.md` says, and draw every row as today.
- **The box that scrolls stays for now.** Pages that are not lists still need it. Task 132 removes it.
- **A minor release.**

## Files you OWN

- `mods/session-panel/hooks/ui/`: the new helper and its tests
- `hooks/pane/pane.repository.ts`, `pane.service.ts`, `pane.actions.ts` (the page of each tab)
- The list views and their tests: `hooks/features/agents/agents.view.tsx` and `agent-cards.tsx`,
  `hooks/features/files/files.view.tsx`, `hooks/features/network/` (`activity.view.tsx`, `writes.view.tsx`,
  `call-rows.tsx`), `hooks/features/mcp/mcp.view.tsx`, `hooks/features/questions/questions.view.tsx`
- `DESIGN.md` (the paragraph about the order of the pane, the 5 rows of a group, the Do about failures in Files where it
  speaks of rows), `README.md` where it says the pane scrolls, `plugin.json`

## Files you must NOT touch

- `hooks/pane/pane.view.tsx` (task 132), `hooks/features/preview/`, the pages of one agent and of one call, the order of
  any list.

## What to do

1. Tests first, for the helper: everything fits and there is no page row; one block too many gives a page row with `1`;
   a heading that would be last moves to the next page; a group that goes on repeats its heading; a block taller than
   the room is cut; the last page has `‹ newer` alone.
2. Tests for each list at a room of 22 rows: 27 files in four folders give two pages and every file stands on exactly
   one; 2 working and 8 ended agents fit one page; 12 questions of three rows give pages that start with a whole
   question; a tab that was on page two opens on page one when it is chosen again.
3. The helper, then one list after the other, then the documents.
4. Look at it in a private session in a pane of 44 columns and 30 rows, with enough files and questions for two pages.

## Acceptance

- [ ] The tests of steps 1 and 2 pass.
- [ ] In the private session no list ends in `↓ … more`, and the wheel moves nothing in the four lists.
- [ ] The page row stands on the same row of the pane on every page of a list. Quote two pages of Files.
- [ ] The builder's captures stand beside the drawing. Where they differ, the outcome says where and why.
- [ ] `npm run check` exits 0 in `mods/` and at the root.

## Owner steps

- `/reload-plugins` in the sessions that are open.
