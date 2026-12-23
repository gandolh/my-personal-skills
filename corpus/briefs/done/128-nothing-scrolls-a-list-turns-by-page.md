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

- [x] The tests of steps 1 and 2 pass.
- [x] In the private session no list ends in `↓ … more`, and the wheel moves nothing in the four lists.
- [x] The page row stands on the same row of the pane on every page of a list. Quote two pages of Files.
- [x] The builder's captures stand beside the drawing. Where they differ, the outcome says where and why.
- [x] `npm run check` exits 0 in `mods/` and at the root.

## Owner steps

- `/reload-plugins` in the sessions that are open.

## Outcome (2026-12-24)

Built in session-panel 1.12.0, the commit ending in `(brief 128)`. In the terminal Agents, Files, Network and Questions turn by
page. `PagedList` in `hooks/ui/pages.tsx` counts the rows and draws the row that turns.

**Two pages of Files** in a private session (Claude Code 2.1.357, invented records, 44 columns, 34 rows). The number is the row
of the pane, and the row that turns stands on 25 on both:

```
 4 |▾ Project root  3 · 3m                      4 |▾ app/data  8 · 41s
 5 | ✗ missing.md                           3m  5 | R data-4.json                         42s
 6 |   File does not exist. Note: your…        6 | R data-3.json                         42s
 7 | W plan.md                         ×2 · 3m  7 | R data-2.json                         42s
 8 | R notes.md                             3m  8 | R data-1.json                         42s
10 |▾ app/ui  8 · 26s                         10 |▾ app  8 · 2m
11 | R ui-part-8.ts                        26s 11 | R recipe-8.ts                          2m
   |   … seven more                               |   … seven more
20 |▾ app/data  8 · 38s
21 | R data-8.json                         38s
22 | R data-7.json                         38s
23 | R data-6.json                         38s
24 | R data-5.json                         38s
25 |                             n: 12 older › 25 |p: ‹ newer
```

**What was tried to make a list scroll or lose a row**, in that session:

- The wheel, six steps down and six up, over Agents, Files, Activity, Writes and Questions, also on their last pages: nothing
  moved, and no row said `↓ … more`.
- Windows of 60, 40, 34, 24 and 18 rows: the row that turns stood right over the blank row above the meters in all four lists, or
  was gone where everything fitted. At 16 rows Network has four rows for its list with the two names over it, and scrolls. At 14
  rows every list has two rows and scrolls, and at 12 there is no room for a list at all. The brief asks for whole blocks, and a
  heading, one row and the row that turns take three.
- 40, 44, 48 and 60 columns in the dark theme and 60 in the light one, with names too long for a row and with ș and ț: every row
  that was counted as one took one.
- Two presses on `later ›` 0.15 seconds apart turned one page, not two. Presses a second apart each turned one.
- 24 and 70 ended agents: five pages at 70, the last one with the note about the older ones alone. That note is counted by the row
  that turns, so it says `1 older ›` before it.
- A window that grew to 60 rows on page two showed the whole list without a page row, and was on page two again at 34 rows.
- A folder folded on page two, a tab chosen again (first page), and Back from an agent, a file and a call (the page of the press).
- `n` and `p` while the pane has the keyboard. While the prompt has it, they are letters in the prompt, as the other keys are.
- A window of 100 columns without a dock, where the pane is a box over the prompt: pages of four rows, and the row that turns on
  the same row of both pages.

**One fault this found.** The first version broke a question one column too wide, because a button around a box keeps a column for
its bar. The engine then broke it again, and the last suggestion of a page was cut off. The width is counted now, and a test at 44
columns holds it.

**Against the drawing.** `files.webp` and `files-last.webp`: the same 15 files and `12 older ›` on the first page, the same 12 and
`‹ newer` on the second, and the row that turns at the foot of both. Three things differ. The marks stand one column in from the
heading, in the column of the button's bar. The reason of a failed file is cut to one row with `…`, where the drawing has a short
one that fits. The number on Questions is that of the invented records.

**What the brief left open, and what was built:**

- The page is one number for the tab that shows, so leaving a tab forgets it. Every tab opens on its first page, which is what
  the brief asks for, and a number for each tab would never be read.
- The stored value of the pane keeps its shape, and the page is absent in an older one. A session of 1.11.0 keeps its tab and its
  folds after the update, and a test holds that.
- The three buttons `12 more` of Agents are gone, on every surface: the pages do their work in the terminal, and the other
  surfaces scroll. Up to 60 agents of a group show, and one note at the end says how many older ones are left out.
- A failed write keeps up to two rows of its error, as today.
- Rows are counted by characters. A name in wide characters, such as Chinese ones or an emoji, can take more columns than it has
  characters. That was not tried.

**Tests.** 7 new ones in `hooks/ui/pages.test.ts` and 19 in `tests/pages.test.tsx`. 37 lines were broken one at a time, and 8
passed at first. Seven of them got a test or a check, and the eighth was a condition that could never decide anything, so it is
gone. Now a test fails for each.

**Older test that changed on purpose:** the one that expected five rows and a button in a list of ended agents now expects all of
them, on every surface.

**Files outside the list of the brief:** `types/index.d.ts` (the page), `pane.controller.ts` (a key or a press on a tab chooses it,
so it opens on its first page), `network.view.tsx` and `network.actions.ts` (Activity and Writes stand over every page, and each
opens on its first), `ui/components.tsx` (the rows of an error and the button's column) and `features.tsx` (a name).

**The gates** exited 0 in `mods/` and at the root, one after the other. They ran once for this brief and 127 together.
