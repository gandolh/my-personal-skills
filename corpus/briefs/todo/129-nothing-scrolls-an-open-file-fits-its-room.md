# Task 129: Nothing scrolls: an open file fits its room

**Drawing:** [the approved pictures](../../../design/123-the-session-pane-tabs-pages-and-terrarium/README.md), approved
2026-12-23: `file-open.webp`. A picture shows the pane after all ten briefs, and this brief builds its own part. Where a
number here and the drawing differ, the drawing wins.

**Depends on:** 123 (the file opens inside Files) and 128 (the room and the keys `n` and `p` of a page).

**Builder:** Opus, on the owner's word of 2026-12-23 for this batch.

**Before you start:** run `brief-board guide`. Read `mods/session-panel/CLAUDE.md`, `docs/architecture.md`, `DESIGN.md`
and [the sweep](../../wiki/session-panel-sweep-2026-12.md), part 3 ("A long text file", "Markdown", "Pictures and PDFs").

Filed 2026-12-23 on the owner's words: "No scroll should be in the mod neither." Line numbers are from commit `864fe14`.
Pictures and PDFs were read in the code only: the sweep's terminal draws none.

## Context

A text file is shown 300 lines at a time (`PAGE_LINES`, `preview/read-text.ts:7`), and the terminal wraps a long line. A
file of 120 lines took 343 rows in the owner's pane, behind `↓ … more`. `‹ Previous` and `Next ›` move by 300 lines, so
they rarely show.

Markdown is laid out whole when it is short enough (`textPart`, `read-text.ts:30`). How many rows that takes is not known
before it is drawn.

A picture is fitted into the pane's rows less a fixed 13 (`OTHER_ROWS`, `preview.view.tsx:16`). A PDF page is fitted to
the width and scrolls (`fit: "width"`, `:123`).

## Decisions

All settled. None is open.

- **One file line is one row.** `Code` takes `wrap="truncate-end"`, so a long line loses its end.
- **A page of a text is as many lines as fit:** the pane's `room` less the rows of the head (`‹ Back`, the name, the dim
  line, the row of `‹ Previous` and `Next ›`, one blank row). In the owner's pane that is 17.
- **`‹ Previous` and `Next ›` stay in the head,** where they do not move, with their keys `p` and `n`. The dim line says
  `lines 1–17 of 120`. A file that fits has no such row and says `17 lines`.
- **The room goes to the reading.** `readFile` and `textPart` get the number of lines of a page, in place of
  `PAGE_LINES`. A link that names a line still opens four lines above it.
- **Markdown is laid out when it surely fits:** when its lines, each counted with `cutToRows` at the pane's width, and one
  row more for every heading, list and code block, take no more rows than a page has. Otherwise it is shown as its
  source, by page, like any other text.
- **A picture is fitted into the page's rows** and the pane's width. `OTHER_ROWS` goes.
- **A PDF page is fitted to the width and shown in halves** when it is taller than the page's rows: `Next ›` shows the
  lower half, then the next page's upper half. `pdftoppm` cuts with `-y` and `-H`. A page that fits whole is shown whole.
- **The notes stay:** `Opening the file…`, a problem's text, the word about pictures in a terminal that draws none.
- **Only the terminal.** Other surfaces never show a file in the pane.
- **A minor release.**

## Files you OWN

- `mods/session-panel/hooks/features/preview/`: `preview.view.tsx`, `preview.service.ts`, `open-file.ts`,
  `read-text.ts`, `read-pdf.ts`, `read-picture.ts`, `opened-file.ts`, and their tests
- `README.md` and `DESIGN.md` where they describe a long file, `plugin.json`

## Files you must NOT touch

- `hooks/pane/`, `hooks/features.tsx`, `hooks/ui/components.tsx`, `hooks/features/files/`.

## What to do

1. Tests first, at a room of 22 rows and 44 columns: a text of 120 lines shows lines 1 to 17, and `Next ›` shows 18 to 34;
   the last page has `‹ Previous` alone; a file of 10 lines has no row of moves; a line of 200 characters takes one row; a
   link to line 60 shows lines 56 to 72; Markdown of 6 lines is laid out, and one of 60 lines comes as its source by page;
   a picture of 800 by 2000 pixels takes no more rows than the page has; a tall PDF page is asked for in two halves.
2. The reading, then the view, then the documents.
3. Look at it in a private session: a long source file, a short and a long Markdown file. In a terminal that draws
   pictures, a tall picture and a PDF.

## Acceptance

- [ ] The tests of step 1 pass.
- [ ] In the private session nothing under an open file ends in `↓ … more`, and the wheel moves nothing.
- [ ] `Next ›` stands on the same row of the pane on every page. Quote two pages.
- [ ] A picture and a PDF page are seen in a terminal that draws pictures. If none could be used, say so and what was
      checked instead.
- [ ] The builder's captures stand beside the drawing. Where they differ, the outcome says where and why.
- [ ] `npm run check` exits 0 in `mods/` and at the root.

## Owner steps

- `/reload-plugins` in the sessions that are open. Then open a long file.
