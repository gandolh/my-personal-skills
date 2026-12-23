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

- [x] The tests of step 1 pass.
- [x] In the private session nothing under an open file ends in `↓ … more`, and the wheel moves nothing.
- [x] `Next ›` stands on the same row of the pane on every page. Quote two pages.
- [x] A picture and a PDF page are seen in a terminal that draws pictures. If none could be used, say so and what was
      checked instead.
- [x] The builder's captures stand beside the drawing. Where they differ, the outcome says where and why.
- [x] `npm run check` exits 0 in `mods/` and at the root.

## Owner steps

- `/reload-plugins` in the sessions that are open. Then open a long file.

## Outcome (2026-12-24)

Built in session-panel 1.13.0, the commit ending in `(brief 129)`. An open file is cut to the rows of the pane, and nothing under
it scrolls.

**Two pages of one file** in a private session (Claude Code 2.1.357, invented files, 44 columns, 34 rows). The number is the row of
the pane, and `Next ›` stands on 7 on both:

```
 4 |b: ‹ Back                                  4 |b: ‹ Back
 5 |steps.ts                                   5 |steps.ts
 6 |lines 1–17 of 120 · …/work/app             6 |lines 18–34 of 120 · …/work/app
 7 |p: ‹ Previous   n: Next ›                  7 |p: ‹ Previous   n: Next ›
 9 |  1 export const step1 = "Step number…     9 | 18 export const step18 = "Step numbe…
   |  … fifteen more                              |  … fifteen more
25 | 17 export const step17 = "Step numbe…    25 | 34 export const step34 = "Step numbe…
27 |Context                                   27 |Context
```

**What was tried to make an open file scroll or lose something**, each with four steps of the wheel down and up:

- Files of 3, 12, 17, 18, 20, 39, 120 and 400 lines, a line of 5,000 letters, tabs, line ends of Windows, Chinese characters, emoji,
  ș and ț with their marks apart, blank lines at both ends, and a comment and a text over many lines. All of them at 44 columns, and some at 40 (in the light theme),
  48 and 60. Every line took one row, and no row said `↓ … more`.
- 42 Markdown files, laid out whatever their length in a copy that wrote its count beside them, at 44 and 60 columns, and 12 with
  lists and quotes at 40, 48 and 60. In the end no count was lower than the rows a file took. The brief's rule alone was too low for
  a table, a line of HTML, a line of Chinese and a list in a quote. See below.
- Pictures of 800 by 2000 and 2000 by 500 pixels, and a PDF with a tall page, a wide one and one that lies on its side.
- Windows of 34, 30, 20 and 18 rows. From 17 rows down the four rows of the head do not fit with one line of the file, and the part
  under the tabs scrolls (`↓ 2 more` at 17). At 12 there is no room for a tab's content at all.
- Presses on `Next ›` half a second apart, and `n`, `p` and `b` while the pane has the keyboard.

**Pictures and PDFs were not seen in a terminal that draws them:** none could be used. The private session was told that its
terminal draws pictures. The cells it kept were counted, and the bytes it sent were laid over the drawn screen. At 44 columns the tall
picture takes 14 by 17 cells, and each half of an A4 page 42 by 15. At 60 columns a half would be 21 rows high, so it is
46 by 17.

**Against the drawing.** `file-open.webp`: the same head, the same 17 lines, the same place of both moves. Two things differ. A long
line ends in `…`, which is how the engine cuts it, where the drawing has none. The folder reads `…/work/app`, because the files of the
trial have whole paths.

**What the brief left open, and what was built:**

- On the first page `‹ Previous` is dim, as drawn, and is no button. On the last page it stands alone.
- A file of one line more than a page is shown whole, because it needs no row to move in it: 18 lines where a page has 17.
- While the next page is read the one before stays. Without that every press on `Next ›` showed `Opening the file…` for a moment and
  the button was gone under the pointer.
- Markdown with a table shows as it is written, because its cells wrap on their own and nothing counts them. A line of HTML takes a
  row more, a Chinese character counts as two, and the further rows of a quote or a list item are counted narrower.
- A half of a PDF page has 52% of its height, so a line of text in the middle is whole on one of the two. The dim line says
  `upper half` or `lower half`. The size of a page is read with `pdfinfo` and is that of its crop box, so `pdftoppm` draws that box.
- The stored place of a PDF's lower half is its page and a half (2.5). So the value keeps its shape, and a file that was open under
  1.12.1 opens at the same place.
- The dim line starts with a small letter, as drawn: `lines`, and `page` with it.

**Tests.** 5 new ones in `read-text.test.ts`, 13 in `preview.test.tsx`. 33 lines were broken one at a time, and 8 passed at first. Each
got a test, or was needless and went. **Older tests that changed on purpose:** the parts of 300 lines, the big letters of `Lines` and
`Page`, and the PDF of the older test is now a wide one, because a tall one comes in halves.

**File outside the list of the brief:** `types/index.d.ts`, the comment about the stored place.

**The gates** exited 0 in `mods/` and at the root, one after the other.
