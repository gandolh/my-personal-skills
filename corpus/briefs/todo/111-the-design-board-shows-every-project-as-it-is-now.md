# Task 111: The design board shows every project as it is now

**Depends on:** none. Build it before gatehouse 24, which uses its pictures.

**Builder:** the session that runs it, on Opus, with `screen-capturer` agents (Sonnet) for the pictures. A builder agent
has no artifact tools, so it can't publish to the board.

**Before you start:** run `brief-board guide`. Read [task 28](../done/28-the-estate-redesign-board.md), the board's first
brief, and the `SKILL.md` the board serves itself.

Filed 2026-12-23. The owner asked for the design artifact to be brought up to date with all the projects.

## Context

The estate redesign board is one private artifact, a Design canvas titled "Estate redesign board". It was last changed on
2026-11-20. Counted on 2026-12-23: 26 pages, 428 artboards, 473 files of its own, no open comments.

What is out of date:

- **It shows the redesign, not the apps.** Each page holds "Today" (the screens before November), the proposal and a
  runner-up. All of them were built in November, and the apps have moved on since.
- **Eleven projects have no page:** Gazette, Orangery, Oriel, Lectern, Gatehouse, Tavi, the ImbatranimOS page, Fourteen
  Renderings, the games, Solstice and the session panel.
- **The tracker on Overview is old.** It says PiațăRo, which is Mercatus now, with the rebrand still "On the board". It
  doesn't say that five apps are paused or that Postern is switched off.

A canvas holds 512 files and 40 pages.

## Decisions

All settled. None is open.

- **The same board, at the same address,** still private to the owner. No second one.
- **Each page gets one sheet at its top, "As it is now",** with the date and the commit it shows. It is one artboard, one
  file, made of pictures: the main screen at 1280 and 390, light and dark where the app has both, and one more screen that is
  typical for it, at 1280 and 390 in light. Under them stand the app's colours and typefaces, read from its stylesheet.
- **30 sheets.**

  | Group | Projects |
  | --- | --- |
  | Pages that exist (19) | Shelfmark, Satchel, Lantern, The board, Almanac, Atrium, Mercatus, Newspapper, Wicket, Ward, BavAuto Gorj, Saloon, Churchix, imbatranimOS, Subcort, AXA Tractări, imbatranim-apps, Trips, School site |
  | New pages (11) | the eleven above; the games share one page, with one picture of each |
  | A tracker row, no sheet | Prism Rust (no window yet), just-a-bot (docs only), Postern (switched off), the five paused apps |
  | Not on the board | libraries, vps-deploy, the study repos, and Readarr, whose interface is its upstream's |

- **The old "Today" artboards go** (158 of them), an app at a time, once every one is found in that repo's
  `design/estate-redesign/` copy. They show screens nobody can open any more, and the board needs the room: with 30 more
  files it would hold 503 of 512. The proposals, the direction sheets and the runners-up stay. A runner-up is nowhere else.
- **The tracker says what is true now:** name, one line on what it is, state (Live, Built, On this computer, Paused,
  Switched off), the date of its sheet, and the design's name where it had a redesign. "How to decide" stays.
- **A picture that exists is used** (planner): from the repo's `docs/images/`, when its `shots.md` gives a date after the
  last change to that app's pages, and at the right size. Everything else is taken new.
- **Demo data only.** No real name, mail address, message, domain or machine path. The school site shows only its public
  pages.
- **Pictures go up as assets,** which don't count as files.
- **The pages of paused apps don't change,** apart from the word Paused in the title.

## Files you OWN

- The board: `project/canvas.json`, `project/Main.dc.html`, one `project/<app>-now.dc.html` per sheet
- `corpus/wiki/design-board.md` (new: what is on the board, how a sheet is made, how it is refreshed),
  `corpus/wiki/status.md`, `corpus/log.md`

## Files you must NOT touch

- Any other repo. Their `design/` folders are the record of what was approved. The skills: task 112 changes those.

## What to do

1. Read the live `canvas.json` and `Main.dc.html`. People move frames, so start from the live ones every time. Read the
   comments, and tell the owner about any.
2. Make one sheet by hand, Almanac's. Publish it, look at it on the board, and fix the layout before the other 29.
3. Go in groups of about five projects. A capturer takes the pictures one app at a time; you look at every one, make the
   sheets and publish the group. So the board is right after each group, and the work can stop there.
4. In the same publish, take that app's "Today" artboards out, with their notes and headings, after comparing them with the
   repo's copy. When one is missing there, it stays.
5. The tracker, last.
6. Write the wiki page. Put the folder with the pictures where the machine's notes for brief runs say run folders go, and
   name it in the log as "the run's folder".

## Acceptance

- [ ] 30 sheets, each with a date and a commit. A list in the outcome note: project, commit, pictures taken new or reused.
- [ ] The files on the board, listed after the last publish: under 400.
- [ ] Each removed "Today" artboard was found in its repo first. Quote the count per app.
- [ ] Opened in a browser: Overview and five pages, two of them new. No frame covers another, and no picture is missing.
- [ ] No picture shows personal data. Each was looked at in full size.
- [ ] `git status` is clean in every repo that was captured, and each server that was started is stopped.
- [ ] `bash corpus/lint.sh` passes.

## Owner steps

- Look at the board once.
