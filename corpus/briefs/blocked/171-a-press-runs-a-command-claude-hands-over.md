# Task 171: A press runs a command that Claude hands over, and the output comes back

**Blocked by:** the owner's yes to its drawing on the design board

**Depends on:** none. It takes the place of [task 166](../superseded/166-a-note-can-hold-a-command-to-run.md), whose
note with a command is one half of this.

**Builder:** Opus. It runs what a model wrote, on a person's press, and that has to be safe in every corner.

**Before you start:** run `brief-board guide`, and read `mods/session-panel/CLAUDE.md`, its `docs/architecture.md` and
`DESIGN.md`, and the `replies` and `notes` features.

## Context

Filed 2026-12-29.

Claude often ends a reply with commands that the person has to run: an update of a plugin, an installer that changes
a hook, a sign-in. The owner copies them into another terminal, runs them, and copies what came out back into the
chat. They asked for "a run button that runs that instructions and gives back the output".

Read in the mod on that day, and not tried:

- The `replies` feature draws a reply again and cuts it into parts. A fenced block is a part of its own, with its
  language (`hooks/features/replies/reply-parts.ts`). Code inside a list stays in the text around it.
- The pane has buttons, and a press on a note already writes into the prompt box (`$.prompt.fill`,
  `hooks/features/notes/notes.service.ts`).
- A mod can run a program and read what it printed (`$.process.run`, used for `pdfinfo` in
  `hooks/features/preview/read-pdf.ts`).
- Claude Code runs a line that starts with `!` in the prompt box as a shell command of the session, and its output
  lands in the conversation, where Claude reads it.

Not known: whether `!` takes more than one line, and whether a mod's tool can wait for a press before it answers.

Three answers differ in what a press does, so they are drawn and the owner picks one. This brief is then rewritten
for that one before it moves to `todo/`.

## To draw

A reply at 80 and at 120 columns, in the light and the dark theme, with three fenced blocks: one `bash` line, five
`bash` lines of which one is a comment, and a `json` block that gets nothing. Beside it the Notes tab at 40 columns
with a note that holds a command. Then, for each answer, the moment after the press.

- **A. The press fills the prompt box.** `! <command>` stands in the box, the person presses Enter, Claude Code runs
  it and the output is in the conversation. Two presses, nothing new that runs anything.
- **B. The pane runs it.** The press runs the command at once. The output shows in the pane, folded under the
  command, and a second press puts it into the prompt box for Claude. There is no terminal behind it: a command that
  asks a question gets no answer and is stopped at a time limit.
- **C. A terminal of its own.** The press opens a new terminal pane with the command in it, through a command the
  person sets once in `/plugin` (for `tmux`, or for the terminal they use). They watch it and can answer it. When it
  ends, its output is read from a log and handed back as in B.

## Decisions

Settled, whichever answer wins:

- **Two places hold a command.** A fenced block of `bash`, `sh`, `shell` or `zsh` in a reply, and a note of a new
  kind, `run`, for what the person runs later. Both do the same on a press.
- **A `run` note** has a `command` field of at most 200 characters on one line, and the pane writes "Run" and then
  the sentence. The `notes` tool's description grows by at most 80 tokens. It is 531 today.
- **A block of several lines is one command.** Comment lines and empty lines fall away. If `!` takes one line only,
  the lines are joined with `&&`. Step one of the build tries it.
- **Nothing runs without a press, and no press sends a message by itself.**
- **A command goes through the mask** like every shown text. One that the mask changed is shown as changed and is
  never run or filled in: a token must not travel from a reply into a shell.
- **The command is shown whole before it runs.** A block is already on the screen. A note shows its command under
  its sentence.
- **Output that is handed back is cut** to its last 200 lines and masked.
- **A person can turn the presses off** in `/plugin`.
- **The controller's pick is A.** It is two presses, it uses the way Claude Code already has for a person's command,
  and it adds no code that runs a model's text. C is the one to add afterwards, if commands that ask questions turn
  out to be common.
- **A minor version of the mod.**

Open until the drawing has its yes: which answer, and with it the files, the steps and the acceptance.

## Files you OWN

To be listed with the picked answer. Either way: `mods/session-panel/hooks/features/replies/` and
`mods/session-panel/hooks/features/notes/` with their tests, `mods/session-panel/types/index.d.ts`, the mod's
`README.md`, `DESIGN.md`, `docs/architecture.md` and version, this brief's outcome, `corpus/log.md` and
`corpus/wiki/status.md`.

## Files you must NOT touch

- The other features of the mod, the `open_questions` tool, the skills, the agents, the plugin's own version.

## Acceptance

To be written with the picked answer. It will hold at least:

- [ ] The builder's captures stand beside the drawing, at both widths and in both themes.
- [ ] A press on a `bash` block of five lines with a comment gives the command the brief says, and a `json` block has
      no press.
- [ ] Nothing runs and nothing is sent without a press, shown by a test that draws a reply and presses nothing.
- [ ] A command that holds a token is masked on the screen and is neither run nor filled in.
- [ ] A reply drawn before the change, and a note of an older shape, still show.
- [ ] `npm run check` in `mods/` exits 0.
