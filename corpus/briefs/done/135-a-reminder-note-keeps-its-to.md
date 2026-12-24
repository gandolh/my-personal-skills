# Task 135: A reminder note keeps its "to"

**Depends on:** 134, built in session-panel 1.17.0.

**Builder:** Opus, on the owner's word of 2026-12-23 for the session pane's briefs. The change is small: one word in a
sentence, one sentence in a description, and their tests.

**Before you start:** run `brief-board guide`. Read `mods/session-panel/CLAUDE.md` and `DESIGN.md`.

Filed 2026-12-24 from the hand-back of brief 134.

## Context

A `remember` note reads "Remember check the price list before Friday" in the Notes tab. The approved drawing shows
"**Remember** to check the price list before Friday".

The pane writes the kind's words, "Remember", and then the note. The tool's description shows the sentence as
"Remember to …" and then says that `note` comes "without those words". Haiku 5.5 read "to" as one of those words both
times it was asked for a reminder on 2026-12-24 (brief 134's four prompts), and sent "check the price list before
Friday". A model that reads the sentence the other way sends "to check …". The pane can't tell which reading a model
took, so it has to come out right for both.

Two lists of what the pane has don't name the notes yet: `README.md` (the mods table near line 164) and
`mods/README.md` (near line 7). The `/panel` command's description in `hooks/app.controller.ts` doesn't either.

## Decisions

All settled. None is open.

- **The pane writes the "to".** A `remember` note is shown as "Remember", then "to", then the note. "Remember" stays
  the bold part, as drawn; "to" is plain.
- **A note that brings its own "to" loses it when it is shown:** the whole word at the start, in any case, with the
  space after it. "today's list" keeps its letters. The stored note isn't changed, so a note kept from 1.17.0 comes out
  right as well.
- **The other three kinds don't change.** "Assumed to be CSV only" keeps its "to".
- **The description says the words once:** the pane writes "Assumed", "Think about", "Refine" or "Remember to", then
  `note`; `note` starts in lower case and leaves those words out. Its example for `remember` is a whole sentence,
  "Remember to check the price list". No other sentence of the description changes. Say its length in characters
  before and after.
- **The tool's answer and the note's row use the same sentence** (`sentenceOf`), so Claude reads back what the person
  sees.
- **The three lists name the notes** in as few words as the tabs beside them have.
- **A patch:** session-panel 1.17.1.

## Files you OWN

- `mods/session-panel/hooks/features/notes/note-words.ts`, `notes.service.ts` (the description only), `notes.view.tsx`
  (only if the bold part needs it), `notes.test.tsx`
- `mods/session-panel/hooks/app.controller.ts` (the `/panel` description), `mods/session-panel/README.md`,
  `mods/README.md`, `README.md` (the one row)
- the version, in the places the mods check names

## Files you must NOT touch

- The tab row, the store's shape (`notes-1`), the drawing's pictures

## What to do

1. Tests first, each seen to fail: a `remember` note without "to", one with "to", one with "To", one that starts with
   "today's"; an `assumed` note that starts with "to"; the tool's answer for the same notes.
2. The sentence, then the description.
3. Two prompts on Haiku in a private session, with the description letter for letter: "Remind me to check the price
   list before Friday." and "Leave me a note to ask the baker about the rye flour next week."
4. `node screens/shoot.mjs`, and the five-notes screen beside the drawing.

## Acceptance

- Both prompts give a note that reads "Remember to …" with one "to", in the tab and in the tool's answer.
- The five-notes screen is the same as before, letter for letter.
- `npm run check` exits 0 in `mods/` and at the root.
- **Owner:** `/reload-plugins` in the open sessions.

## Outcome (2026-12-24)

Built in session-panel 1.17.1, the commit ending in `(brief 135)`. The pane writes "Remember", then "to", then the note, and leaves out a
"to" the note starts with. The tab, the tool's answer and the line in the chat take the sentence from `sentenceOf`.

**The two prompts,** in a private session on Haiku 5.5 (Claude Code 2.1.358, 40 columns), with the description letter for letter:

| The prompt | What it noted | How it reads in the tab and in the tool's answer |
| --- | --- | --- |
| "Remind me to check the price list before Friday." | `remember`, "check the price list before Friday, which is Christmas Day, so today" | Remember to check the price list before Friday, which is Christmas Day, so today |
| "Leave me a note to ask the baker about the rye flour next week." | `remember`, "ask the baker about the rye flour next week" | Remember to ask the baker about the rye flour next week |

Haiku left the "to" out again both times, as the description now asks. An answer to an added note names numbers only (`Added 2. On the list: 1 2.`), and
no third prompt was sent for a read. The trial copy called the tool's own read after each note and logged it: that is the answer in the table.
The two prompts took 4 answers of the model: 974 tokens out, 31,428 written to the cache and 92,350 read from it.

**The description** has 1,198 characters, 1,175 before. Its limit is 1,200. One sentence changed. The one after it stays, "So `note` starts in lower
case, without those words", because "and leaves those words out" made it 1,201. `/context all` counts 531 tokens for `notes`, 521 before, and
"Cost" in `docs/architecture.md` says so now.

**The five notes** at 40 columns are the same picture as before, pixel for pixel, and the same again when the reminder is stored without its
"to". Beside the drawing they differ as brief 134's outcome says. `node screens/shoot.mjs` passes, and its 34 pictures are the ones 1.17.0 gave.

**Tests.** Two new ones, on five notes: a reminder without "to", with "to", with "To" and with "today's", and an assumption that starts with
"to". Both failed on the old sentence. 17 rules were broken one at a time. One passed at first, a "to" taken from the middle of a note, and is
seen now.

**The gates** exited 0 in `mods/` and at the root, one after the other.
