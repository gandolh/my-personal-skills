# Task 166: A note in the session pane can hold a command to run

> Superseded on 2026-12-29 by [task 171](../blocked/171-a-press-runs-a-command-claude-hands-over.md). The owner asked
> the same day for a press that runs a command from a reply and gives its output back. Task 171 keeps this note with a
> command and adds the reply's blocks and what a press does.

**Depends on:** none

**Builder:** Opus. The `notes` tool's input changes, and its description is counted in every session's start.

**Before you start:** run `brief-board guide`, and read `mods/session-panel/CLAUDE.md`, its `docs/architecture.md` and
`DESIGN.md`, and the `notes` feature.

## Context

Filed 2026-12-29 from [the transcript review of that day](../../wiki/transcript-review-2026-12-29.md).

The owner asked that everything they should run themselves goes into the pane's Notes tab, where they look at all of
it later. A note is one sentence of at most 80 characters, and a press on it starts `Note 5: ` in the prompt box
(`mods/session-panel/README.md`, "Notes"). So a command has no place of its own. It is cut to fit, or the note says
"update the plugin" and the person looks the command up.

Steps for the owner come up in almost every task: the outcome of each one ends with an "Owner steps" line. From
2026-12-22 to 2026-12-29 more than twenty outcomes named the plugin's update, and the plugin stayed at the version of
2026-12-22.

Claude Code runs a line that starts with `!` in the prompt box as a shell command of the session, and one that starts
with `/` as its own command. So a press could put the command there, ready to send.

## To draw

The Notes tab at 40 columns and at 60, in the light and the dark theme, with four notes: an assumption, a reminder
without a command, a short command (`/doctor`) and one too long for the row (a plugin update followed by a second
command).

- **A. The command under its sentence.** A note with a command has a second, dim row with the command in the code
  colour. A press on the sentence starts `Note 5: ` as today. A press on the command row puts the command in the
  prompt box.
- **B. A mark at the right end.** The row stays one sentence. A small mark before the `✕` says that the note has a
  command, and a press on the mark puts it in the prompt box. The command itself shows only there.

Draw the long command in both: where it wraps, and what is left of the list's nine notes in the pane's rows.

## Decisions

Settled, whichever answer wins:

- **A fifth kind, `run`.** The pane writes "Run" and then the sentence, which says what the command is for: "Run the
  plugin update, the skills are 7 versions behind".
- **The command is a field of its own**, `command`, of at most 200 characters and on one line. Only a `run` note has
  one.
- **A press never sends.** It fills the prompt box, with `!` in front unless the command starts with `/`. The
  person reads it and presses Enter.
- **The command goes through the mask** like every shown text, and a command the mask changed is shown as changed
  and is not filled in. A token must not travel from a note into a shell.
- **Claude takes a `run` note off** when it sees the command's result in the conversation, as it does with any note
  that is dealt with.
- **A note stays with its conversation**, as today.
- **The tool's description grows by at most 80 tokens.** It is 531 today, and every session pays for it.
- **The controller's pick is A.** A command the person can't see before the press asks for trust that a mark doesn't
  earn.
- **A minor version of the mod.**

Open until the drawing has its yes: which answer, and with it the steps and the acceptance.

## Files you OWN

To be listed with the picked answer. Either way: `mods/session-panel/hooks/features/notes/` and its tests,
`mods/session-panel/types/index.d.ts`, the mod's `README.md`, `DESIGN.md`, `docs/architecture.md` (the tool's tokens)
and version, this brief's outcome, `corpus/log.md` and `corpus/wiki/status.md`.

## Files you must NOT touch

- The other features of the mod, the `open_questions` tool, the skills, the agents, the plugin's own version.

## Acceptance

To be written with the picked answer. It will hold at least:

- [ ] The builder's captures stand beside the drawing, at both widths and in both themes.
- [ ] A press fills the prompt box with the command and sends nothing.
- [ ] A command that holds a token is masked in the pane and is not filled in.
- [ ] The `notes` tool's description is measured again, and the figure in `docs/architecture.md` is the new one.
- [ ] A note of an older shape, kept from before the change, still shows.
- [ ] `npm run check` in `mods/` exits 0.
