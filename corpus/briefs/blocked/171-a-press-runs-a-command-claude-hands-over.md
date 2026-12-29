# Task 171: A press runs a command from a reply in a terminal tab of the person's own

**Blocked by:** the owner's yes to its drawing on the design board

**Depends on:** none. It takes the place of [task 166](../superseded/166-a-note-can-hold-a-command-to-run.md), whose
note with a command is one half of this.

**Builder:** Opus. It starts what a model wrote, on a person's press, and that has to be safe in every corner.

**Before you start:** run `brief-board guide`, and read `mods/session-panel/CLAUDE.md`, its `docs/architecture.md` and
`DESIGN.md`, and the `replies`, `notes` and `capture` features.

## Context

Filed 2026-12-29, and rewritten the same day for the owner's pick.

Claude often ends a reply with commands that the person has to run: an update of a plugin, an installer that changes
a hook, a sign-in. The owner copies them into another terminal by hand. They asked for a run button, and chose what
it does: the press "starts a new tab in rex and runs the code", and "Claude never reads it because there might be
sensitive data in the results".

Read in the mod on that day:

- The `replies` feature draws a reply again and cuts it into parts. A fenced block is a part of its own, with its
  language (`hooks/features/replies/reply-parts.ts`). It is drawn as a box with the language in dim letters on its
  first row (`codeBlock` in `hooks/features/replies/reply.view.tsx`). Code inside a list stays in the text around it.
- A mod can run a program with a list of arguments (`$.process.run`, used for `pdfinfo` in
  `hooks/features/preview/read-pdf.ts`), and can read a variable of the environment (`$.env.get`).
- The mod sees every tool call before it runs (the `capture` feature), and a tool of its own can refuse
  (`notes.service.ts` answers with `deny`).

Read in Rex's own help on that day: `rex run --keep-open --label <text> --cwd <dir> --json -- <command>` runs a
command in a new terminal in a new window, which Rex shows as a tab, keeps it open when the command ends, and prints
the new terminal's id. `rex capture` prints a terminal's screen and what scrolled out of it. Inside a Rex terminal
the variable `REX_BLOCK` is set.

## To draw

A reply at 80 and at 120 columns, in the light and the dark theme, with three fenced blocks: one `bash` line, five
`bash` lines of which one is a comment, and a `json` block that gets nothing. Each `bash` block before a press and
after one. Beside it the Notes tab at 40 columns with a note that holds a command, before and after.

- **The mark.** On the row that has the block's language, at its right end: `▶ Run`. After a press that row says
  `opened 20:51 in a new tab` in dim letters.
- **The note.** Under the note's sentence, a dim row with the command in the code colour, cut with `…` where it is
  longer than the row, and `▶` at its right end before the `✕`.

## Decisions

All settled. None is open, but for the look, which the drawing shows.

- **Two places hold a command.** A fenced block of `bash`, `sh`, `shell` or `zsh` in a reply of the main
  conversation, and a note of a new kind, `run`, for what the person runs later. Both do the same on a press.
- **A press opens a terminal of the person's own and runs the command there.** The mod picks how, in this order:
  1. the command line the person set in `/plugin`, where `{command}` and `{cwd}` are filled in;
  2. inside Rex (`REX_BLOCK` is set): `rex run --keep-open --label <label> --cwd <cwd> --json -- bash -c <command>`;
  3. inside tmux (`TMUX` is set): a new window that runs the command and then leaves a shell open;
  4. else nothing runs, and the row says `no terminal set, see /plugin`.
- **The command travels as one argument,** never as a line that the mod puts together for a shell. A block of
  several lines goes to `bash -c` whole, comments and all.
- **The terminal stays open after the command ends,** and the mod does not wait for it.
- **Claude never reads what the command printed.** The mod keeps the time of the press and the id of the terminal it
  opened. It keeps no output and no exit status, and it tells Claude neither.
- **The mod refuses a read of those terminals.** A Bash call that names one of the ids it opened, or that terminal's
  window, in `rex capture`, `rex send`, `rex send-key` or tmux's `capture-pane` and `send-keys`, is refused with one
  sentence that says why. It holds for agents' calls too. It guards against a mistake, not against intent, and the
  README says so.
- **What Claude learns of a press:** for a `run` note, the tool's next answer says `opened in a terminal at 20:51`
  beside the note's number. For a block in a reply, nothing. The person says what came of it.
- **A `run` note** has a `command` field of at most 200 characters on one line, and the pane writes "Run" and then
  the sentence. The `notes` tool's description says in one sentence that such a command runs in a terminal of the
  person's own and that its output is not for Claude. The description grows by at most 80 tokens. It is 531 today.
- **Nothing runs without a press, and no press sends a message.**
- **A command goes through the mask** like every shown text. One that the mask changed is shown as changed and has
  no press: a token must not travel from a reply into a shell.
- **After a press the mark is no press for three seconds.** After that a press opens another terminal. Claude Code
  takes two quick presses for a double-click, and a command must not run twice by accident.
- **The working folder** is the session's.
- **What was pressed is kept with the conversation** and goes with `/clear`.
- **A person can turn the presses off** in `/plugin`. The setting for the command line is beside it.
- **A minor version of the mod.**

## Files you OWN

- `mods/session-panel/hooks/features/replies/` and `mods/session-panel/hooks/features/notes/`, with their tests
- A new feature folder `mods/session-panel/hooks/features/run/` for what a press does and for the refusal, listed in
  `hooks/features.tsx`
- `mods/session-panel/hooks/settings.ts`, `mods/session-panel/.claude-plugin/plugin.json` (the two options, the
  version)
- `mods/session-panel/types/index.d.ts`
- `mods/session-panel/README.md`, `DESIGN.md`, `docs/architecture.md` (the feature's row, the tool's tokens)
- This brief's outcome, `corpus/log.md`, `corpus/wiki/status.md`

## Files you must NOT touch

- The other features of the mod, the `open_questions` tool, the skills, the agents, the plugin's own version.

## What to do

1. Try the three unknowns first, in a trial copy of the mod under another name: that a hook can refuse a Bash call
   with a sentence, that `$.process.run` reaches `rex` and returns its JSON, and that a `Button` can stand in a
   reply's code box. If one fails, stop and report BLOCKED with what the engine said.
2. The choice of terminal as a plain function without `$`: the setting, the two variables, none. Tests for each.
3. The press on a block, with the three seconds, and the row's two states.
4. The `run` note: the field, the row, the press, the line in the tool's answer.
5. The refusal, as a plain function over a command's text and the kept ids, with tests: a capture of a kept id, a
   capture of another terminal, a capture without an id, the same for tmux.
6. The two options in `/plugin`, the README, `DESIGN.md`, the architecture page with the tool's new figure, the
   version.

## Acceptance

- [ ] The builder's captures stand beside the drawing, at both widths and in both themes.
- [ ] With a stand-in for `rex` on the path, a press on a `bash` block of five lines with a comment starts it once,
      with the block's whole text as one argument, and the row says when. A `json` block has no press.
- [ ] Two presses within three seconds start it once.
- [ ] With neither variable and no setting, nothing is started and the row says so.
- [ ] A Bash call that captures a terminal the mod opened is refused, and one that captures another terminal runs.
- [ ] No test and no stored value holds anything a command printed. The outcome names where that was looked for.
- [ ] A command that holds a token is masked on the screen and has no press.
- [ ] A reply drawn before the change, and a note of an older shape, still show.
- [ ] The `notes` tool's description is measured again, and the figure in `docs/architecture.md` is the new one.
- [ ] `npm run check` in `mods/` exits 0.
