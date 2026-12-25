# Task 145: The texts of notes and questions start in one column

**Drawing:** design/145-notes-and-questions-start-their-text-in-one-column/, approved 2026-12-25. Where a number here
and the drawing differ, the drawing wins.

**Depends on:** 144, which changes the same design page and the version.

**Builder:** Sonnet: one width in two views, with tests beside both.

**Before you start:** run `brief-board guide`.

Filed 2026-12-24 from this repo's open todos, which the owner had read and asked to be built: stored data stays as it
is, and nothing a person sees changes without an approved drawing. The code was read again before filing. Line numbers
are from that day.

## Context

Each note and each question starts with its number. From number 10 on the text begins one column further right than in
the rows above and below it, so the left edge of the list is ragged. Numbers are never used again, so a session
reaches 10 soon, also with three notes on the list.

The number stands in a box as wide as itself: `noteText`
(`mods/session-panel/hooks/features/notes/notes.view.tsx:93-96`) and `questionText`
(`mods/session-panel/hooks/features/questions/questions.view.tsx:80-83`). The width of the text is reckoned from the
same item's own number (line 49 and line 47 of the same files). Seen by the builder of brief 134, who notes that it
shows more in Notes, where no blank row stands between two entries.

## To draw first

- **Notes with numbers 8, 9, 10 and 12, in the terminal at 40 columns, today beside the proposal:** the numbers end in
  one column (" 8", " 9", "10", "12") and every text starts in the same one.
- **Questions with 9, 10 and 11, the same way.**
- **Notes with 1 to 5:** as today. The drawing says that nothing changes there.
- **One of the two lists in VS Code,** dark and light, since its letters have different widths.

## Decisions

All settled. None is open.

- **The number's column is as wide as the widest number on the whole list,** not on the page that shows. Otherwise the
  texts would jump when a page is turned.
- **Numbers stand at the right of that column,** as they do in a printed list. `MeterRow` does the same with its
  percentages on every surface: a box with a width in characters and its content at the right.
- **A list with numbers up to 9 stays exactly as the approved drawing of brief 134 has it,** so the box gets a width
  only when a number has two digits or more. Then the texts of the short ones get one column less.
- **The text's width is reckoned from the same number,** so the rows that are counted for a page are still the rows
  that are drawn.
- **A minor version of the mod,** since a person sees it.

## Files you OWN

- `mods/session-panel/hooks/features/notes/notes.view.tsx`,
  `mods/session-panel/hooks/features/questions/questions.view.tsx`
- `mods/session-panel/hooks/features/notes/notes.test.tsx`,
  `mods/session-panel/hooks/features/questions/questions.test.tsx`
- `mods/session-panel/DESIGN.md` (the paragraphs on Questions and Notes)
- `mods/session-panel/.claude-plugin/plugin.json` (the mod's version)

## Files you must NOT touch

- `mods/session-panel/hooks/features/notes/notes.service.ts`, the numbering, `mods/session-panel/hooks/ui/pages.tsx`

## What to do

1. Read the approved drawing.
2. Write one small helper for both views, in `mods/session-panel/hooks/ui/`: the width of the number's column for a
   list.
3. Add a test in each view with the numbers 9 and 10 on one list: both texts start in the same column, and the rows of
   both are the ones that are counted. The test "notes: at 40 columns a text has 35 of them" passes unchanged.
4. Look at both tabs in the terminal and in the painted screens.

## Acceptance

- The built page or window is captured beside the pictures in
  `design/145-notes-and-questions-start-their-text-in-one-column/`, and the outcome names every difference.
- The terminal screens match the drawing at 40 columns.
- A list with the numbers 1 to 5 gives the same screen as before the change, character for character.
- With numbers 9 and 10 on two different pages, turning the page moves no text sideways.
- `npm run check` in `mods/` exits 0, and `npm run check` at the root exits 0.

## Outcome (2026-12-25)

Built in session-panel 1.19.0, the commit ending in `(brief 145)`. The helper for both views is
`mods/session-panel/hooks/ui/numbers.tsx`: the digits of the widest number on the whole list, the columns in front of a
text, and the number's own box, which has a width and pushes the number to its right only from two digits on.

**In the terminal,** a private session with invented lists, the pane at 40 columns, before and after:

- Notes 8, 9, 10 and 12, and questions 9, 10 and 11, start their texts in one column. Every row breaks at the same word as
  in the drawing.
- A list with the numbers 1 to 5, and one with the questions 1 to 3, is the same screen as before: the same characters and
  the same picture, pixel for pixel.
- In a low pane question 9 stands on the first page and 10 on the second. Turning moves no text. Before, it moved one column.

**Beside the drawing** three things differ, and all three were so before this change: the list stands one column right of
the tabs' first letter, because the terminal keeps that column for a button's bar; the `✕` stands in the pane's last
column; and the count on Questions is 3 on the picture of the notes, where the drawing has 2.

**In VS Code,** the 34 painted pictures of the ordinary lists are the same as before at all three widths. With notes 8 to
12 and questions 9 and 10 in the fixture of a scratch copy, only the short numbers and their texts moved, dark and light. At
320 px one note took one more line, as the drawing's page says it may.

**The tests.** Six of them failed before the change: in each view, 9 and 10 on one list on all four surfaces, and the rows
that a 9 beside a 10 breaks into; in Notes also the turn from a page with a 10 to one without. Two more hold what stays: the
box of a number up to 9, and the 37 columns of a question's text. Each rule was broken once and seen by a test: a width for
one digit too, the number at the left, a text reckoned from its own number (in each view), each number in a column of its
own, and the space after the number not counted. The test of the 35 columns is unchanged. One test passed under a broken
rule at first, because its list held 10 and 11 and no 9; it was mended. `tests/support.ts` has a helper for both files.

`npm run check` exits 0 in `mods/`, and at the root after the last brief of this run. Owner step: `/reload-plugins` in the
sessions that are open.
