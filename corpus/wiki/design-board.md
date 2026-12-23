---
summary: What is on the design board (one page per project, a sheet "As it is now" at its top, the proposals under it, an overview with every project's state), how a sheet is made, when it is retaken, and what goes wrong while making one.
updated: 2026-12-23
---

# The design board

One private page on claude.ai, a Design canvas called "Estate redesign board". The owner looks there at how every project
looks today and at drawings that wait for a yes. The machine's notes for brief runs hold its link. How a change is drawn on
it is the [draw-first](../../skills/draw-first/SKILL.md) skill's; this page is about the board itself.

## What is on it

- **Overview:** a table of every project with what it is, its design's name, the date of its sheet and its state: Live, Built
  (not deployed yet), On this computer, Paused, Switched off.
- **One page per project.** At its top stands the sheet **"As it is now"**, with the date and the commit it shows. Under it
  are the proposals: the approved redesign of November with its direction sheet and runner-up, and newer drawings in a row
  titled "Proposed: ...". The games share one page.
- **Not there:** the libraries, the deploy tool, the study projects and Readarr. A paused project keeps its page as it was,
  with "(paused)" in the name.

Screens from before a redesign are not on the board any more. Each of them is in its project's `design/estate-redesign/`.

## A sheet

One artboard, one file: a row of pictures at one height, and under it the app's colours and typefaces, read from its
stylesheet. All pictures of a sheet are one image (webp, 844 high), uploaded as an asset, so a sheet costs one file.

- The main screen at 1280 and 390, light and dark where the app has both, and one more typical screen at both widths. An app
  that isn't made for phones has no 390.
- Demo data only: no real name, address, message, domain or path. A site that is public shows its public pages.
- A picture that a repo already keeps is used when nothing on that screen changed since. The sheet then says "pictures of"
  and the older date.

## Retaking one

After a change to a screen is built, whoever takes the brief back retakes the app's sheet and takes the proposal off.

1. Start a scratch copy of the app on a free port with seeded data, and capture at 1.5 or 2 times the size.
2. Look at every picture in full size, for personal data first.
3. Make the row, upload it, and write the artboard with the new date and commit.
4. Read the live canvas again just before the update. The owner moves things on it, and another session may have added a
   drawing since, so change only your own artboards.
5. Bring the project's line on Overview up to date.

A canvas holds 512 files and 40 pages. On 2026-12-23 it had 388 files and 37 pages.

## What went wrong while making the first thirty

- **Entry animations.** Pages that fade in on scroll were captured empty. Scroll through the page once, go back to the top,
  wait for the fonts and the visible pictures, and then capture.
- **A scale that the browser only pretends to have.** With Playwright's `deviceScaleFactor`, a terminal drawn with WebGL
  came out 1.5 times too large and shifted. A browser started with `--force-device-scale-factor=1.5` and no emulated
  viewport draws it right.
- **A program that shows the owner's own session.** Oriel shows a terminal, so its page was opened from the built files with
  every answer invented in the test (`page.route` and `page.routeWebSocket`), with no server and no real prompt.
- **A theme that the app keeps itself.** `colorScheme: "dark"` changes nothing in an app that starts from its own saved
  choice. Set that key before the page loads.
- **Descriptions written from memory** were wrong twice on Overview. Read the README's first line.
