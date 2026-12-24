# Task 134: Claude leaves short notes in a Notes tab

**Drawing:** [the approved pictures](../../../design/134-claude-leaves-short-notes-in-a-notes-tab/README.md), approved
2026-12-24. Where a number here and the drawing differ, the drawing wins.

**Depends on:** 131, which changes the same documents and the version. Build it after 131. 132 is built, in 1.15.0.

**Builder:** Opus, on the owner's word of 2026-12-23 for the session pane's briefs.

**Before you start:** run `brief-board guide`. Read `mods/session-panel/CLAUDE.md`, `docs/architecture.md`, `DESIGN.md`
and [the research](../../wiki/session-panel-notes-2026-12.md).

Filed 2026-12-24 on the owner's words: "some tab where claude give me short heads-up messages that represents notes for
me, like I assumed X, We need to think of Y, we need to refine the idea of Z, small things that reminds me to do
something in the chat. We should try to keep them short like the questions tab and easy to read." Names were read at
commit `bcbed0d` (1.14.0) and checked again at `d35a3b1` (1.15.0). Nothing was built in the repo.

Drawn on 2026-12-24 from a copy of the mod with the tab written in, in a private session at the owner's 40 columns:
today's Questions tab, the new row seen from Questions, the Notes tab with five notes of the four kinds, and the same
tab empty. The owner said yes to it the same day, as drawn. The drawing changed three things here: the label became a
pencil, a note got 80 characters in place of 100, and the columns after the last label press it.

## Context

The Questions tab holds the decisions Claude waits for. Claude fills it through a tool of the mod, `open_questions`
(`hooks/features/questions/`), and the tool's description is all that tells Claude when to call it: a personal mod's
prompt hooks do not reach the model.

Nothing holds what Claude does not wait for and the person should still know: an assumption it made, something left to
think through, an idea that is still rough, a thing the person meant to do. Today these stand in a reply and scroll away.

Three facts from the research shape the tool:

- `open_questions` sends the whole list on each call, and 54% of the items it sent in three days were already on the
  list. Notes stay for hours and are added one at a time.
- After a compaction Claude no longer knows the list. A tool that replaces the list would drop what Claude forgot.
- A question is 94 characters long at the median under a limit of 140, and the limit was felt: 6 of 196 calls were
  refused for length.

The owner's pane had 40 columns on 2026-12-24. The tab row has five labels and is roomy there, 38 wide, until the count
on Questions has two digits. A sixth label makes the labels stand one space apart from now on (`placeTabs` in
`hooks/pane/tab-places.ts` does that by itself). The word Notes does not fit: `Agents Files Network ✿ Questions 2 Notes`
is 40 wide and its own count is cut off. A glyph fits, 39 wide with both counts at their largest.

## Decisions

All settled. None is open.

**The tool**

- **`notes`, a second tool of the mod** (`mcp__session-panel__notes`), offered like `open_questions`: to the main
  conversation only, and only where a pane can show.
- **It adds and takes off. It never takes the whole list.** `add` holds up to three new notes, each with a `kind` and a
  `note`. `done` holds the numbers of notes to take off. With neither, it reads the list.
- **`done` is applied first, then `add`, and a call changes everything or nothing.** A number in `done` that is not on
  the list is passed over without an error, because the person takes notes off too.
- **Four kinds, and the pane writes their words:** `assumed` is "Assumed", `think` is "Think about", `refine` is
  "Refine", `remember` is "Remember". The note goes on after them as one sentence: "Assumed the export stays CSV only".
- **A note has 80 characters at most,** after the kind's words. In the owner's pane that is three rows, and two for
  most. Spaces are collapsed to one, and the text goes through `mask` like everything that is shown or stored.
- **Nine notes at most.** A call that would make ten is refused with the list, so Claude takes one off first. Nothing
  leaves the list by itself.
- **A number never changes and is never used again,** as with questions.
- **The answers.** After a change: `Added 5. On the list: 1 2 4 5.` (or `On the list: 1 4 5.` when only `done` came, or
  `No notes.`). On a read: `Notes: 4` and one line a note, the newest first, `5. Assumed the export stays CSV only`.
- **The refusals** say what to do: `Each note needs a kind (assumed, think, refine, remember) and a note.`,
  `Shorten this note to 80 characters: "…"`, `add takes three notes at most.`, and
  `Nine notes are on the list. Take one off with done first:` followed by the list.
- **The description is this text,** and it is all that steers Claude. Change a word only for a reason the outcome names.

  ```
  Call this when something comes up that the user should know or come back to, and that is lost once your reply has scrolled away. It adds a short note to the Notes tab of a pane beside the chat.

  Four kinds. `assumed`: you chose something in the user's place, and another choice would change the result. `think`: something to think through that blocks nothing now. `refine`: an idea that is still rough. `remember`: something the user means to do, or should do, later.

  Not a note: a status, what you did, a finding with nothing to act on, anything you can settle yourself, or a decision you wait for (that is an open question). Most replies add none.

  The pane writes the kind's words and then `note` as one sentence: "Assumed the export stays CSV only", "Think about what happens to a deleted user's drafts", "Refine …", "Remember to …". So `note` starts in lower case, without those words. About 12 words, for someone who has forgotten the details. No file paths, ids or jargon.

  Put the numbers of notes that are dealt with or no longer matter in `done`. The user takes notes off too: the answer names the numbers still on the list. Call it with nothing to read the notes.
  ```

**The tab**

- **`notes` is the last tab, and its label is the pencil `✎` (U+270E).** The owner chose a flower for the terrarium the
  same way. A narrower pane cuts the last label first, and Questions matters more. `1` to `9` choose a tab by its
  place, so Notes is `6`, or `5` where the terrarium has no tab.
- **Where the labels stand one space apart, the columns after the last label press it.** The last label has no gap
  there, so the pencil without a count would be one column wide. In `placeTabs` the last label's gap takes the free
  columns: six at most, because a row with more room than that is roomy. It is not filled, so the row looks the same.
  A roomy row ends as today: its last label has a space of its own, and past it nothing is pressed.
  Tried in a private session of the copy at 40 columns: a press on each of the row's two free columns chose Notes, on
  the labels' row and on the blank row under it.
- **The tab carries the number of notes, dim.** The count on Questions keeps the warning colour for itself: only a
  question means that Claude waits. `Tab` gets a field that says its count is dim, and both painters of the row read it:
  `drawLabel` in the terminal and `badgeText` elsewhere.
- **Notes never put the main conversation under "Needs you".**
- **The newest note stands first.** The list turns by page like the others, with `older ›` and `‹ newer`.
- **A note is its number, dim, and one text that wraps:** the kind's words in bold, a space, the note. No blank row
  stands between two notes. In the terminal it goes through `cutToRows` first, so its rows are counted. The text has
  the row's width less the number, its space and two columns for the `✕`: 33 characters in the drawing, and 35 in the
  owner's pane since 1.15.0, where a row has all 40 columns.
- **A press on a note starts `Note 5: ` in the prompt box,** after what is typed there already, as a question does.
- **A `✕` at the right end of a note's first row takes it off,** without a question and without telling Claude. Claude
  sees it in the numbers of the tool's next answer. In the terminal the note is one button and the `✕` a second one.
  Elsewhere two dim buttons stand under the note, `Reply` and `✕`.
- **An empty tab says `No notes.`**
- **In the chat a call is dim, one line for each note it adds:** `Noted: Assumed the export stays CSV only`. A call that
  only takes notes off says `Took 2 notes off`, and a read says `Read the notes`. Its result draws nothing. A refused
  call is drawn as Claude Code draws it.

**The state**

- **One value, kept with the conversation,** as questions are: `{ items, lastNumber }` with `shape: "notes-1"`, declared
  in `types/index.d.ts`. A resume brings the notes back and `/clear` starts without them. A session kept from an older
  version has no value and shows the empty tab.

**Not here:** a count of only the notes not yet seen, a toast when a note arrives, an age on a note, a setting that
turns the tab off, a `/notes` command, the word Notes as the label. The research says why each was left.

**A minor release.**

## Files you OWN

- `mods/session-panel/hooks/features/notes/`: new, with its tests. `features/questions/` is the model, file by file.
- `hooks/features.tsx` (`TABS`, `registerFeatures`, `startFeatures`, `listTabs`, `drawTab`)
- `hooks/pane/tab-places.ts` (`Tab`, and the last label's gap in `placeTabs`), `hooks/pane/tab-label.tsx`,
  `hooks/pane/tab-row.view.tsx` (it hands the field on to `Choice`), and `Choice` with `badgeText` in
  `hooks/ui/components.tsx`: the dim count, and nothing else in them
- `types/index.d.ts`, `plugin.json` (the version and the description), `screens/fixture.tsx` (two screens: the tab with
  notes, and empty)
- `README.md` (the table of tabs, a section Notes, and `1` to `6` where it says `1` to `5`), `DESIGN.md` (the order of the tabs, the two colours of a count,
  a paragraph Notes after Questions, the keys `note:<number>` and `note-off:<number>`), `docs/architecture.md` (the
  table of features and "Cost"). "Add a feature" there uses a tab called Notes as its example: give the example another
  name.
- The tests of the tab row: `hooks/pane/tab-places.test.ts`, `hooks/pane/tab-strip.test.tsx`, and those of other
  features that list the labels

## Files you must NOT touch

- `hooks/features/questions/`: its tool, its description and its limits stay as they are.
- `tabAt`, and the rest of `placeTabs`: when the row is roomy, how it is cut and what a gap presses stay as they are.
- `hooks/pane/tab-strip.tsx`.
- Every other feature's folder.

## What to do

1. Tests first, with invented notes:
   - the tool: an add gets the next number, and a number taken off is never given again; `done` takes off, and an unknown
     number changes nothing and refuses nothing; the tenth note is refused with the list and nothing changes; a note of
     81 characters, an unknown kind and four notes in one `add` are each refused with their sentence; `done` and `add` in
     one call make room first; a read lists the newest first; a key in a note is masked; the tool is not offered to an
     agent or without a surface;
   - the tab: the empty text; the newest first; each kind's words in bold before its note; a press on a note appends
     `Note 2: ` to a prompt that holds text; a press on `✕` takes the note off and the count on the tab falls; nine notes
     of three rows turn by page in a room of 22 rows, and no note is split;
   - the row at 40 columns reads `Agents Files Network ✿ Questions 12 ✎ 9`, 39 wide, and the count on the pencil has no
     warning colour; at 39 columns it has five labels, `Agents Files Network Questions 12 ✎ 9`; at 40 columns a press
     on the row's last column chooses Notes, with a count and without one, on the labels' row and on the blank row; at
     60 columns the row is roomy and a press past the last label still chooses nothing;
   - a session kept from 1.14.0 shows the empty tab;
   - the chat lines of an add, a take-off and a read.
2. The feature, then the tab and its count, then the documents and the two screens.
3. `node screens/shoot.mjs`. The other surfaces have no terrarium, so their row is `Agents Files Network Questions ✎`.
   A row that breaks onto two lines at 240 px fails it: say so in the outcome and stop there. It is the owner's call
   how the row gets shorter.
4. In a private terminal session with invented content, on Haiku, send three prompts and say in the outcome what each
   one noted: one that asks for a small script and leaves its output format open, one that says "remind me to check the
   price list before Friday", one that asks what a flag of `ls` does. Only the second must make a note. The first shows
   whether an assumption is noted. The third should make none. Then press a note, press a `✕`, and send a fourth prompt
   that makes Claude call the tool, to see that its answer leaves the number out.
5. In that session read what the tool costs from `/context`, and write the mod's new figure into "Cost".

## Acceptance

- [ ] The tests of step 1 pass.
- [ ] `node screens/shoot.mjs` passes with the two new screens, at its three widths, dark and light.
- [ ] The second prompt of step 4 put a `remember` note in the tab, a press on it started `Note 1: ` in the prompt box,
      and after a press on `✕` the tool's next answer no longer named its number. The outcome quotes all three prompts.
- [ ] The description has 1,200 characters at most, and "Cost" in `docs/architecture.md` says what the mod takes at the
      start of a session now.
- [ ] The builder's captures stand beside the drawing: the row seen from Questions, the Notes tab with five notes, and
      the tab empty, at 40 columns. Where they differ, the outcome says where and why.
- [ ] `npm run check` exits 0 in `mods/` and at the root, one after the other.

## Owner steps

- `/reload-plugins` in the sessions that are open.
- Work as always for a day. Press a note, and press a `✕`. Then say whether the notes are too many, too few or the
  wrong ones: the description is tuned from that, in a patch.
