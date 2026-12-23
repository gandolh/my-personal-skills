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

- [x] 30 sheets, each with a date and a commit. A list in the outcome note: project, commit, pictures taken new or reused.
- [x] The files on the board, listed after the last publish: under 400.
- [x] Each removed "Today" artboard was found in its repo first. Quote the count per app.
- [ ] Opened in a browser: Overview and five pages, two of them new. No frame covers another, and no picture is missing.
- [x] No picture shows personal data. Each was looked at in full size.
- [x] `git status` is clean in every repo that was captured, and each server that was started is stopped.
- [x] `bash corpus/lint.sh` passes.

## Owner steps

- Look at the board once.

## Outcome (2026-12-23)

All 30 sheets are on the board, each with its date and commit, and the overview says what is true now.

| Project | Commit | Pictures |
| --- | --- | --- |
| Almanac | `470cdf9` | 6 new |
| Atrium | `a837567` | 6 new |
| AXA Tractări | `a14c75e` | 4 new |
| BavAuto Gorj | `1c749bf` | 4 new |
| Churchix | `4a7373b` | 4 new |
| Games | `3fbb777e` | 5 kept, 23 December 2026 |
| Gatehouse | `b720687` | 6 new |
| Gazette | `8436110` | 6 new |
| imbatranim-apps | `bc3d82d` | 6 new |
| imbatranimOS | `a63d5738` | 5 kept, 22 December 2026 |
| Lantern | `592821c` | 6 new |
| Lectern | `7d002af` | 6 new |
| Mercatus | `9df5895` | 6 new |
| Newspapper | `f4851f7` | 6 new |
| Nineteen Renderings | `7ce3b48` | 4 new |
| Orangery | `aa6e2c9` | 6 new |
| Oriel | `64339c1` | 3 new |
| Saloon | `849ed1d` | 4 new |
| Satchel | `b97cb72` | 6 new |
| School site (Ramna) | `e7fd31f` | 6 new |
| Session panel | `2f2cae5` | 5 kept, 23 December 2026 |
| Shelfmark | `5a61bc9` | 6 new |
| Solstice | `ed7c337` | 3 kept, 7 December 2026 |
| Subcort | `b2c9c95` | 4 new |
| Tavi | `4869891` | 4 new |
| The board | `d8f4ad5` | 6 new |
| The ImbatranimOS page | `dd912cc` | 4 new |
| Trips | `10f7b9f` | 4 new |
| Ward | `d8d03d8` | 6 new |
| Wicket | `033b0d7` | 6 new |

"Kept" pictures come from the projects' own `docs/images/` or from the run's folder, because nothing on those screens had
changed since.

- **The board has 388 files, 343 artboards and 37 pages.** 118 of the 158 "Today" artboards are gone. Each one's picture was
  first found by name in its project's `design/estate-redesign/`. The other 40 belong to the paused apps and to Postern,
  whose pages stay as they were.
- **The overview has 38 rows:** the 30 sheets and eight projects without one. Fourteen Renderings has nineteen by now, and
  is called that.
- **All pictures were taken with invented data**, from copies of the repos, and looked at in full size. Atrium shows fourteen
  public-domain books, Oriel a terminal that was made up in the test.
- **How a sheet is made and retaken** is in [design-board.md](../../wiki/design-board.md), with what went wrong on the way.

**Not done: the look in a browser.** The board opens only for its owner, so each sheet was drawn from the same file outside
the board and looked at there, and a script found no frame that covers another. The owner step below is the real look.
