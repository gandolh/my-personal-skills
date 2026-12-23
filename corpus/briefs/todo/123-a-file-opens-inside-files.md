# Task 123: A file opens inside Files

**Drawing:** [the approved pictures](../../../design/123-the-session-pane-tabs-pages-and-terrarium/README.md), approved
2026-12-23: `file-open.webp`. A picture shows the pane after all ten briefs, and this brief builds its own part. Where a
number here and the drawing differ, the drawing wins.

**Depends on:** 122 (it corrects `preview.view.tsx` too). First of the briefs that change the pane's frame: 123, 124, 125,
126, then 127 to 132. Each one changes `hooks/features.tsx`, so they are built one after the other.

**Builder:** Opus, on the owner's word of 2026-12-23 for this batch.

**Before you start:** run `brief-board guide`. Read `mods/session-panel/CLAUDE.md`, `docs/architecture.md`, `DESIGN.md`
and [the sweep](../../wiki/session-panel-sweep-2026-12.md), finding 3 and part 2.

Filed 2026-12-23 on the owner's words about the tab row: "Could you reorganize the tabs logic, it's sometimes hard to
click and i don't like that it breaks on two lines." Line numbers are from commit `864fe14`.

## Context

A click on a file's name, in Files or in a reply, adds a sixth tab named Preview (`TABS`, `hooks/features.tsx:48`;
`listTabs` leaves it out while no file is open, `:99`). Its `✕` closes the file and goes back to the tab that was open
before (`closePreview`, `preview.service.ts:58`).

So the tab row changes its width while the person works, and with six tabs it takes two lines. The file's `✕` also stands
in the same column as the pane's own `✕`, four rows lower: one closes the file, the other the pane.

On 2026-12-22 the owner ruled that the preview always shows the file clicked last, and gave it the `✕`. The first half
stays. The second half changes here, and the owner said yes to that with the drawing on 2026-12-23.

## Decisions

All settled. None is open.

- **A file opens in the Files tab, in place of the list.** The first row is `‹ Back`, key `b`, as on an agent's page. It
  shows the list again. The `✕` goes.
- **Under it:** the file's name, bold, then the dim line as today (what is shown, then the folder), then `‹ Previous` and
  `Next ›` when there are more lines or pages, keys `p` and `n` as today.
- **A click on a file in a reply, plain or with Ctrl,** opens the pane on Files with that file.
- **The file clicked last shows.** A click on another file takes its place. The file stays open while another tab is
  shown, and coming back to Files shows it again.
- **`preview` leaves `TABS`.** `drawTab` asks for the file's page when Files is chosen and a file is open
  (`hasPreview`), and for the list otherwise. `hooks/features.tsx` decides that, so `files/` and `preview/` still import
  nothing new from each other.
- **`back` leaves the stored preview:** there is no tab to go back to. The atom's `shape` tag changes.
- **The note `Click a file's name to see it here.` goes.** No state shows an empty preview.
- **The terrarium keeps hiding while a file shows,** as it does today under the Preview tab (`drawUnderTabs`,
  `features.tsx:126`), until task 126 moves it out.
- **Other surfaces** never opened a file in the pane (`canOpen`, `files.view.tsx:109`). Nothing changes there.
- **A minor release.**

## Files you OWN

- `mods/session-panel/hooks/features.tsx` (`TABS`, `listTabs`, `drawTab`, `drawUnderTabs`)
- `hooks/features/preview/`: `preview.service.ts`, `preview.repository.ts`, `preview.view.tsx`, `preview.actions.ts`, and
  the tests
- `README.md` (the paragraph "Click a file and it opens in the Preview tab"), `DESIGN.md` (the paragraph "Preview holds one
  file"), `docs/architecture.md` where it names the Preview tab, `plugin.json`

## Files you must NOT touch

- `hooks/pane/`, `hooks/ui/components.tsx`, `hooks/features/files/files.view.tsx` beyond what its press needs,
  how a file is read (`open-file.ts`, `read-text.ts`, `read-pdf.ts`, `read-picture.ts`).

## What to do

1. Tests first: with no file open, Files draws its list and the tabs are five. A press on a file's row draws the file
   under `‹ Back`, and the tabs are still five. `‹ Back` draws the list. A second file takes the first one's place. A link
   in a reply opens the pane on Files. Another tab and back shows the file again. Clearing the conversation closes it.
2. The code, then the three documents.
3. Look at it in a private session, at 44 columns: open a file from Files and one from a reply.

## Acceptance

- [ ] The tests of step 1 pass.
- [ ] In the private session the tab row is the same before, while and after a file is open. Quote the row.
- [ ] The builder's captures stand beside the drawing. Where they differ, the outcome says where and why.
- [ ] `npm run check` exits 0 in `mods/` and at the root.

## Owner steps

- `/reload-plugins` in the sessions that are open. Then click a file's name.
