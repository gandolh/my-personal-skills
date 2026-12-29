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

## Outcome (2026-12-29)

session-panel 1.20.0. At the start of a session the mod compares the library's version with the installed one. When the installed one is
older, the Notes tab has one note, such as "Remember to update the skills plugin: 0.100.2 here, 0.107.2 in the library".

**The engine reads both files.** `$.fs.read` takes any whole path, as `preview` uses it, and `$.plugin.root` is the mod's own folder. The
library's `plugin.json` is two folders above it. The record is in `CLAUDE_CONFIG_DIR`, or in `.claude` at `HOME`.

**The rules are the ones of task 163:** the parts of a version count as numbers, and with several installs the oldest one counts. One differs:
a part that is missing is 0 here, and the script of task 163 refuses such a version. The comparison is in `skills-behind.ts`, without `$`. The
note is in `skills-note.service.ts`.

**What a taken-off note leaves behind.** The two versions go into the mod's store, which every session of the computer reads. Until somebody
takes it off, each new session shows the note, because a session starts with an empty list. The store keeps the last 20 pairs.

**What the decisions leave open:**

- A list that already holds nine notes gets no tenth. That can only be a conversation that was resumed.
- When the versions change in a resumed conversation, the new note takes the place of the mod's old one.
- With nothing to compare the mod's own note goes too, as with level versions.
- `/clear` empties the list, and Claude Code raises no new start for it. So the note is back with the next session, or after
  `/reload-plugins`.

**The atom keeps its tag, `notes-1`.** A note has one more field, `versions`, and only the mod's own has it. Every kept note stays valid, and
a new tag would have dropped the notes of all conversations.

**The mod asks whether the library's file is there before it reads it.** The first full run showed why: a test of `preview` holds every read
back by hand, and the start of its session waited for ours. A mod with no library beside it now reads neither file.

**Tests.** Six for the comparison, in `skills-behind.test.ts`: older, level, newer, 0.99.0 against 0.100.2, a missing part, several installs
and records that can't be read. Ten for the note, in `skills-note.test.tsx`, through a start of the session. All of them use invented
versions, and the test kit has no disk of its own: what a test doesn't hand out can't be read. The comparison's tests failed without the file.
Of the ten, nine failed before the note was written. The tenth, "a full list stays as it is", passed then too.

**Acceptance.**

- One note with both versions, and the count goes up by one: "an older installed version leaves one note with both versions, and the tab counts
  it". A private session of Claude Code 2.1.358 showed the same, `✎ 1` and the note, and no note after a press on its `✕`. It had a
  configuration folder of its own, invented versions and a small local program in the model's place. It ran before the mod asked whether the
  file is there.
- None in a second session once it was taken off: "once the person took it off, it stays off until the library moves on" and "it stays off as
  well once Claude took it off, whatever is taken off after it". A second start stands for the second session.
- Level versions: "with level versions the mod's own note goes, and Claude's stay, one with the same words too".
- No library beside the mod: "a mod with no library beside it leaves none, and reads neither file".
- `npm run check` exits 0 in `mods/` and at the root. After it only pages of the corpus were written.

**The `notes` tool** has the description and the input it had, so its token count stands. No drawing code changed, and the screens were not
painted.

Deploy step: none. Owner step: `/reload-plugins` in the sessions that are open. A new session needs nothing.
