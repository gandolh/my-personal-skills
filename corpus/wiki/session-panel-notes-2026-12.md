---
summary: What a Notes tab in the session-panel mod should be (short heads-ups from Claude - an assumption it made, something to think about, an idea to refine, a reminder), read on 2026-12-24 from the Questions feature, 196 real calls of its tool, Claude Code's own task tools and three label conventions - a tool that adds and takes off single notes, four kinds drawn as a leading word, 80 characters and nine notes at most, a press that takes a note off, and a sixth tab that fits the owner's 40 columns only as a glyph, with the labels one space apart; tried in a private session for the drawing
updated: 2026-12-24
---

# The session pane: a Notes tab, 2026-12

**We learned** that the Questions tool sends more than half of its items a second time on every call, that Claude Code's
own list tools went from a whole list to one item at a time, that the known label conventions all put one word before a
short text, and that the owner's pane has 40 columns, where a sixth tab fits only as a glyph and with the labels one
space apart. **You should** build Notes as a sixth tab with a pencil for its label, filled by a tool that adds and takes
off single notes, each one a kind's word and at most 80 characters, nine at most, and let the person take a note off
with a press. Brief 134 builds on this page.

The owner asked on 2026-12-24 for "some tab where claude give me short heads-up messages that represents notes for me,
like I assumed X, We need to think of Y, we need to refine the idea of Z, small things that reminds me to do something
in the chat", kept "short like the questions tab and easy to read".

Read from commit `bcbed0d` (session-panel 1.14.0) and Claude Code 2.1.358. For the drawing, a copy of the mod with the tab
written in ran in a private session that sent no prompt: part 3 and the two presses come from it. The tool was not built.
What each claim rests on is in [the sources](session-panel-notes-2026-12-sources.md).

## 1. The map

| Piece of the ask | Nearest piece here | Verdict |
| --- | --- | --- |
| A tab Claude fills by itself | Questions: a tool of the mod, `open_questions`, whose description is the only thing that tells Claude when to call it | Adopt the shape: a second tool, offered to the main conversation only |
| "short like the questions tab" | A question of 140 characters at most with a suggestion of 100, 12 at most, refused with a sentence that says what to shorten | Adapt: one text of 80, nine at most |
| "I assumed X", "think of Y", "refine Z", "reminds me" | Nothing: a question has no kind | New: four kinds, each drawn as the word a note starts with |
| Notes that stay until they are dealt with | A list kept with the conversation, which a resume brings back | Adopt |
| The person acts on a note | A press on a question starts `Question 2: ` in the prompt box | Adopt, and add a press that takes the note off |
| One more tab | Five tabs on one line, 38 columns of the owner's 40 | Fits as a glyph, one space apart: part 3 |

## 2. The judged ideas

**A tool that adds and takes off, not one that sends the list.** `open_questions` replaces the whole list on each call.
In the transcripts of 2026-12-22 to 24 it was called 196 times in 34 sessions. Between two calls of one session, 222 of
the 414 items sent were already on the list, word for word: 54%. A call added one new item and took one off (the median
of both). Claude Code's own tools made the same move: `TodoWrite` took the whole list, and it is now "disabled by default
in favor of" `TaskCreate` and `TaskUpdate`, which patch "one task by ID".

Notes need it more than questions do. A question is answered within a few turns. A note stays for hours, and after a
compaction Claude no longer has the list in mind: a tool that replaces the list would then drop every note Claude forgot.
So the tool takes `add` (new notes) and `done` (numbers to take off), and with neither it reads the list. Its answer names
the numbers on the list, never the texts, except on a read.
Cost: an add is about 35 tokens going in and 20 coming back. A whole list of nine would be about 250 each time.

**Four kinds, each a leading word.** The owner's examples start with their kind. So do the conventions people already
read: GitHub's alerts (`[!NOTE]`, five types), Conventional Comments ("By simply prefixing the comment with a label, the
intention is clear"; its `note` and `thought` are "non-blocking"), and the code tags of PEP 350 (`TODO`, `IDEA`, `NOTE`).
All three use a closed, small set.

| Kind | The pane writes | Example |
| --- | --- | --- |
| `assumed` | Assumed | Assumed the export stays CSV only |
| `think` | Think about | Think about what happens to the drafts of a deleted user |
| `refine` | Refine | Refine the quiet hours: weekends have no rule yet |
| `remember` | Remember | Remember to check the price list before Friday |

The word is bold and the note goes on after it as one sentence, so a list reads down its first words. A mark for each
kind would need a legend, and the pane has none by the owner's rule. A fifth kind for everything else would take in
statuses.
Cost: one required field in the tool, four words in the view.

**Short by a limit that explains itself.** Questions had a median of 94 characters and 111 at the 90th percentile under
their limit of 140, and 6 of 196 calls were refused for length: the limit is felt and it holds. A note has no second
line, so it gets 80 characters, about 12 words. A row of the owner's pane holds 33 characters of a note, and 35 once
task 132 has given the scroll bar's two columns back. So a note with its kind's words takes three rows, and a fourth
only when long words wrap early. The five notes of the drawing have 35 to 44 characters and take two rows each.
GNOME's guidelines ask the same of a notification: "understandable from the title alone".

**Nine at most, and nothing goes by itself.** Nine notes of two rows fill 18 of the pane's 22 rows, and the count stays
one digit, which the tab row needs (part 3). A tenth is refused with the list, so Claude takes one off first. A list that
dropped its oldest note would lose a reminder without a word. The count limit of Questions, 12, was reached in 3 calls.

**The person takes a note off too.** A note that reminds of something is over once that thing is done, and telling
Claude so costs a turn. GNOME: "Ensure that your app removes notifications that are no longer valid". A `✕` at the end
of a note's first row takes it off. Claude learns it from the numbers in the tool's next answer. A press on the note
itself starts `Note 3: ` in the prompt box, as a question does.
In the private session both presses worked, and five presses in a row emptied the list. The mark stands one column left
of the pane's own `✕`.
Cost: a second button a note. A press that was not meant loses a note of 80 characters.

**What a note is not.** The description has to say it, because nothing else steers Claude: a mod's prompt hooks do not
reach the model of a personal mod. Not a note: a status, what was done, a finding with nothing to act on, something
Claude can settle itself, and a decision it waits for, which is a question. GitHub gives its writers the same warning:
"limit them to one or two per article to prevent overloading the reader". Claude seldom says these things in words
today: 3 of 2,870 replies of those three days hold a phrase such as "I assumed". So the tab fills from the description,
and how often is unknown until it is used.
Cost: about 300 tokens in every session for the description (about 1,175 characters as brief 134 has it; the one of
Questions has 1,053), plus the schema.

**Newest first, and a plain count.** A new note is the heads-up, so it stands on top, on the first page. The tab carries
the number of notes, dim. The count on Questions keeps the warning colour for itself, because only a question means
Claude waits.

**Kept with the conversation.** As questions are: a resume brings the notes back, `/clear` starts without them.

## 3. The tab row

The owner's pane had 40 columns on 2026-12-24, read in two sessions. The sweep of the day before had 44: the width is
what the person drags it to. Roomy means a space on both sides of each label. A one-digit count adds 2 columns, a
two-digit one 3. The widths are counted from the rules in `pane/tab-places.ts`, and the first and the third row were
seen in the private session.

| Row | Roomy | One space apart |
| --- | --- | --- |
| Today: Agents Files Network ✿ Questions | 38 | 32 |
| With the word Notes | 45 | 38 |
| With the pencil `✎` | 41 | 34 |
| With the pencil, Questions 12 and ✎ 9 | 46 | 39 |
| Without the flower (under 40 columns), with the pencil and both counts | 43 | 37 |

- **The word does not fit.** At 40 columns `Agents Files Network ✿ Questions 2 Notes` fills the row, and the count of
  Notes is cut off. With `Questions 12` the word loses its last letter.
- **A glyph fits, one space apart:** 39 columns with both counts at their largest. Nine notes at most keep it there.
- **The row is one space apart from now on.** Today it is roomy at 40 columns until the count on Questions has two
  digits. A gap belongs to the label before it, so the flower's target goes from 3 columns to 2.
- **The pencil alone is one column wide,** because the last label has no gap, and the columns after it press nothing
  today. Where the labels stand one space apart they should press the last tab: with no count that makes its target
  four to seven columns in a pane of 40. With that change in the copy, a press on each of the two free columns chose
  Notes. A roomy row needs none: its last label has a space on both sides.
- **The pencil stands last.** A narrower pane cuts the last label first, and Questions matters more. The price: when
  the count on Questions comes or goes, the pencil moves by 2 columns.
- **Under 37 columns the count of the pencil is cut first, then the pencil.** Today's row is cut under 30.

## 4. Weighed and left

- **A tool that sends the whole list,** as Questions does. See part 2.
- **No tool: the mod reads a mark out of Claude's replies.** Nothing makes Claude write the mark, for the reason above,
  and a reply can't take a note off.
- **Notes as a second group inside Questions.** It keeps five tabs and the roomy row. It also puts what waits for the
  person beside what does not, under one count. The owner asked for a tab. It is the way back if six prove too tight.
- **A shorter word elsewhere,** such as Ask for Questions or Net for Network, to make room for the word Notes. It
  renames a tab the owner knows.
- **A mark other than `✕` on a note,** such as a tick or a box. A tick beside a note reads as done already, and `✕` is
  what takes a file off in Files.
- **The word Notes for the label.** It does not fit the owner's 40 columns beside both counts: part 3. It would from 43
  columns.
- **Only the notes not yet seen in the count.** It needs a stored mark and a write when the tab is chosen. One number in
  the stored list adds it later.
- **A toast when a note arrives.** It shows for four seconds, and the reply that made the note usually says it.
- **An age on each note, a setting to turn the tab off, a `/notes` command.** Nothing asked for them.
- **Claude Code's task tools.** They are offered by default only on Opus 4.7, Sonnet 4.6, Haiku 4.5 and earlier, and a
  list of tasks is not a list of notes.

## 5. What is not known

- How often Claude calls the tool, and whether its notes are the ones the owner wants. Only use shows it. The description
  is the one thing to tune, in a patch.
- Whether the owner's terminal font draws the pencil `✎` (U+270E). The drawing is painted with another font. The flower
  is from the same block of Unicode and shows there.
- The row of the other surfaces, which have no terrarium. `screens/shoot.mjs` was not run with the sixth tab.
