---
name: draw-first
description: Draws a change to a screen on the design board and waits for the owner's yes before any code. Use to add, move or restyle a page, dialog, menu, bar or card, or when told "draw it first". Not for wording, a fix or a whole redesign (design-pipeline).
---

# Draw first

The owner sees a change to a screen before it is built. A picture is cheap to change. Built code costs a second
brief.

The main session shows the drawing and asks. It may send `proposal-drawer` for the pictures. An agent that was sent to
write or build a brief never draws: the writer stops and says what needs a drawing, and the builder works from the copy
in the repo.

## What is drawn

**Draw** something new on a screen (a page, dialog, menu, bar or card), a layout that moves or regroups things, and a
new look.

**Don't draw**
- words;
- a fix that brings a screen back to its own design;
- behaviour with nothing new to see;
- whatever the owner says to just build;
- a brief that is already in `briefs/todo/`. It goes on as it is.

In doubt, ask yourself one question: would the owner want to see this before it exists?

Make one drawing, not a choice of three. Make two when the owner asks for options or when two answers are really
different. A whole redesign goes through `design-pipeline`.

## Where it is shown

On the design board that the user's notes name (`~/.claude/brief-run.md`, or your memory). With no board named, or no
artifact tools in this session, show the pictures in the chat and skip what the steps say about the board. In a repo
without a `corpus/` there is no brief to move: draw, ask, and build on the yes.

## The steps

1. **Write the brief, and block it.** Write it as `corpus-flow` §2 says, but into `corpus/briefs/blocked/`, with this line
   under its title:

   `**Blocked by:** the owner's yes to its drawing on the design board`

   Describe the look in words and numbers, and say what to draw: "To draw: the start dialog with a kept town, and the
   dialog of a lost one."

2. **Draw it on the app's real page.** Run a copy of the app from your scratch folder and put the change into the page,
   with the app's own components, stylesheet and tokens. The drawing is a capture of that page. One made from memory
   hides what the change runs into. When there is more than one brief to draw, or the app takes long to start, send
   `proposal-drawer` for the pictures.
   - Only the screens that change, at 1280 and 390, at twice the size, and in dark too when colours change. An app that
     isn't made for phones gets no 390, and the note says so.
   - Believable demo content. The pictures end up in the repo, so no real name, address or message.
   - The copy is thrown away. The app's own code doesn't change yet.

3. **Look at it beside today's screen, before the owner does.** What does it cover? What does it push out of the first
   screen? Can its text be read, in both themes? For a whole new page, send `design-critic`, with the app's nearest
   screen as "today" and a line that says there were no judges.

   A drawing also shows what is wrong in the brief: a distance that is too small, a button that one host draws
   differently, a colour that another host doesn't know. Correct the brief now, before a builder gets it.

4. **Put it on the board,** on the app's page, in a row under "As it is now", titled "Proposed: <brief>, <title>". An app
   without a page gets one. Start from the live board, because people move things on it, and change only your row.

   One note stands beside the pictures, in the owner's words: what is new, what stays as it is, and what they decide. Its
   last line is "Your call: yes, or what to change, here as a comment or in the chat. Nothing is built before that."

5. **Ask one short question, and build nothing until the answer.** It names the app, the thing and the page of the board:
   "Gatehouse: a bar with its name at the top of the page. It is on the board, page Gatehouse. Yes, or what to change?"
   The answer is often one word. Read the comments on the drawing as well as the chat. No answer isn't a yes. For a
   change, draw again in the same row and ask again. On a no, take the row off the board and move the brief to
   `superseded/`.

6. **On the yes, do all of this together,** in one commit where you may commit:
   - The pictures go to the repo's `design/<NN>-<slug>/` as webp, with a `README.md`: the brief's number, the date of the
     yes, one table row for each file saying what it shows, and what looks as it does today. Don't link the brief, because
     it moves again. Add HTML only when it opens by itself. Add the stylesheet or the measured numbers when the pictures
     don't show them. This is the record of what was approved, so nobody edits it later.
   - In the brief, this line takes the place of the "Blocked by" line:
     `**Drawing:** design/<NN>-<slug>/, approved <date>. Where a number here and the drawing differ, the drawing wins.`
     Its Acceptance gets a line: the builder's screenshots beside the drawing.
   - `git mv` the brief to `corpus/briefs/todo/`, and add the `unblocked` entry to `log.md`.
   - Correct every link to the brief (the index, the log, other briefs) and every sentence that says it waits for a
     drawing: `grep -rnE "<NN>-<slug>|drawing" corpus/`.

   A tracker shows the brief in To Do after its next sync. Leave its ticket alone until then.

7. **Build it like any other brief.** The builder compares its own screenshots with the folder. Where the two must differ,
   the outcome note says where and why.

8. **When it is built,** the session that takes it back retakes "As it is now" and takes the proposal off the board. A
   board has a limit on files, and the repo keeps the copy.

## One drawing, from the wish to the build

Gatehouse, brief 23, on 2026-12-23. It took 40 minutes.

- **11:04.** The owner wants the app's name on its page, in a bar at the top that stays. The brief goes to `blocked/`. It
  describes a 3 px line with a small tag at its right end, and moves the sticky links down in one of the app's three
  looks.
- **The drawing** is the running page with one stylesheet and one element laid over it, in the three looks, 1280 light
  and 390 dark, at the top and scrolled.
- **The look at it** finds that the tag covers the corner of the links in the other two looks, so they now stop at 24 px.
  In the third it touches the buttons, so the header there gets 8 px more room.
- **11:12, the board.** The app had no page, so it gets one. The note says "What is new: a 3 px line across the top of the
  window, with the name on a small tag at its right end. It stays when you scroll. It is not a link." Then come the
  phone, what makes room, and the owner's call.
- **11:24, "yes".** Nine pictures, the stylesheet and a README with the measured contrast go to
  `design/23-the-page-says-gatehouse/`. The brief takes over the new numbers and moves to `todo/`.
- **11:44, built,** by a Sonnet builder that never saw the board. Its outcome note names what differs from the drawing. One
  such thing: the bar lies under the "skip to content" link, because the drawing would have covered it.
