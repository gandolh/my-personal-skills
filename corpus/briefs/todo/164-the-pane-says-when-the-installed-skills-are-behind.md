# Task 164: The session pane says when the installed skills are older than the library

**Depends on:** none. Task 163 gives a brief run the same news. This one tells the person, in every session.

**Builder:** Opus. The mod's engine refuses code that looks harmless, and a note that the mod writes must behave like
one that Claude wrote.

**Before you start:** run `brief-board guide`, and read `mods/session-panel/CLAUDE.md`, its `docs/architecture.md` and
the `notes` feature.

Filed 2026-12-29 from [the transcript review of that day](../../wiki/transcript-review-2026-12-29.md).

## Context

For a week Claude Code ran the `personal-skills` plugin at 0.100.2 while the library stood at 0.107.2. Two skills that
came in between could not be loaded, and nobody saw it. The update is a step for the owner, named in the outcome of
every finished task, where it scrolls away.

The mod is the one part that is never behind. Claude Code loads it from the checkout, so it runs beside the library's
own `.claude-plugin/plugin.json`. And it has a place for exactly this kind of line, the Notes tab.

## Decisions

All settled. None is open.

- **At the start of a session the mod compares two versions.** The library's, from the `plugin.json` two folders
  above the mod. The installed one, from Claude Code's record of installed plugins (`plugins/installed_plugins.json`
  in its config folder), under the name `personal-skills`.
- **When the installed one is older, the Notes tab gets one note** of the kind `remember`. Its words: `update the
  skills plugin: 0.100.2 here, 0.107.2 in the library`. The pane writes "Remember to" in front, as for any note.
- **Nothing else changes on the screen.** The tab, the row and the count on the tab are today's. So this needs no
  drawing.
- **A note the mod wrote is a note.** The person takes it off like any other, and so does Claude with the tool's
  `done`. The mod doesn't write it again for the same pair of versions. A newer library version brings a new note.
- **When the versions are level, the mod takes its own note off.** It never touches a note that Claude wrote.
- **No check after the start.** One read of two small files when the session starts, none on a timer.
- **When there is nothing to compare, nothing shows.** That is a mod that doesn't run from a checkout of the library,
  a record that doesn't name the plugin, or a file that can't be read. No error in the pane.
- **Version numbers are compared as numbers**, part by part. `0.100.2` is newer than `0.99.0`.
- **A minor version of the mod**, and two lines in its README under the Notes tab.

## Files you OWN

- `mods/session-panel/hooks/features/notes/` (a file of its own for the comparison, with its test)
- `mods/session-panel/hooks/app.controller.ts` or `features.tsx`, where the start of a session calls the features
- `mods/session-panel/types/index.d.ts`, if the note needs a mark that the mod wrote it
- `mods/session-panel/README.md`, `mods/session-panel/docs/architecture.md` (one line in the table or under Cost),
  the mod's version
- `corpus/wiki/status.md`, `corpus/log.md`

## Files you must NOT touch

- The `notes` tool's description and its input (its tokens are counted in `docs/architecture.md`), every other
  feature, the plugin's own files outside `mods/`

## What to do

1. Find out how the mod reads a file outside its folder (the `preview` feature reads files). If the engine can't read
   one of the two files, stop and report BLOCKED with what it refused.
2. The comparison as a plain function without `$`, with its test: older, level, newer, a missing part, a version with
   three digits in one part.
3. The note at the start of a session, and its removal when the versions are level. Change the atom's `shape` tag if
   the stored value changes its shape.
4. Tests with invented versions: a note appears once, stays off after the person took it off, comes back for a newer
   library version, and a note that Claude wrote is left alone.
5. The README, the architecture page, the version.

## Acceptance

- A session started with an older installed version shows one note with both versions, and the tab's count goes up by
  one.
- A second session with the same two versions, after the note was taken off, shows none.
- With level versions the mod's own note is gone, and Claude's notes are as they were.
- A mod installed from a marketplace, with no library beside it, shows no note and no error.
- `npm run check` in `mods/` exits 0, and so does the repo's. Deploy step: none.
