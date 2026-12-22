# Task 80: the Stop hook's three lost checks

**Depends on:** 79, which found them. The model and the replay are in `.claude/skills/verify-stop-gate/`.

**Builder:** Sonnet. The design is settled and was tried in full.

**Before you start:** run `brief-board guide`.

## Context

The plugin's Stop hook runs `check:fast` when Claude wants to end a turn, and sends Claude back when it fails. In three
cases it loses track. A file saved while the check runs is never checked. Two failing packages can keep Claude working
without end. And when the hook gives up on one package while another still fails, the owner is not told. After this
brief each saved file is checked, a turn has at most four blocks for each package, and the owner hears about every check
the hook gave up on.

## Decisions

All settled. None is open. The model keeps every rule with this design (`SavedNotes.fix.cfg`, `TurnLoop.fix.cfg`), and
a scratch copy of the hooks built this way passed the replay and the hooks' own 32 tests on 2026-12-22.

- **Each save writes its own note:** `saved-<hash>-<uuid>`. A finished check removes only the notes that were listed
  when it started. Removing them by file name is not enough: the same file saved again during the check would lose its
  second note (`SavedNotes.half-fix.cfg`).
- **A count lives for one turn.** The first stop of a turn (`stop_hook_active` is not `true`) clears every stop state of
  the session. Nothing else deletes one: a green check keeps `{ blocks }`, and giving up keeps the state too. Keeping
  the count without the clearing is not enough: in a later turn the hook would give up before it had blocked once
  (`TurnLoop.half-fix.cfg`).
- **Giving up stores its message** in the package's stop state (`gaveUp`). Every way out that lets the turn end prints
  the stored messages as one `systemMessage`, the two early exits for "nothing to check" included. A stop that blocks
  prints only the block.

## Files you OWN

- `hooks/stop-check.mjs`, `hooks/session-state.mjs`, `hooks/note-saved-file.mjs` and the hooks' tests
- `.claude/skills/verify-stop-gate/`: the configs, `model.json` and "Today's code breaks three of them" in `SKILL.md`
- The version in its five places (a patch), `docs/history.md`, `corpus/log.md`, `corpus/wiki/status.md`, and
  `docs/user-flows.md`, whose third chart shows two of the three bugs

## Files you must NOT touch

- `hooks/format-saved-file.mjs`, `hooks/hooks.json`, the rules in `SavedNotes.tla` and `TurnLoop.tla`

## What to do

1. Write three failing tests for the hooks, one for each bug, with the steps of `replay.mjs`. See each fail.
2. Build the design above. `clearSavedFilesUnder` and `clearStopState` go when nothing calls them.
3. Follow "When you change the hooks" in the skill: the `today` configs take the fixed variant and `holds`, and one
   config of the old behaviour for each rule stays, renamed, and still breaks it.
4. Take the two red states out of the third chart.

## Acceptance

- `node .claude/skills/verify-stop-gate/replay.mjs` prints `kept` five times and exits 0. It is the check you didn't
  write: don't edit it.
- `node house-style/bin/check-models.mjs run verify-stop-gate` gives every recorded result, and after `sync` the drift
  check names no open finding.
- `npm run check` passes.

## Owner steps

- Update the plugin. Java 11 or later must be on the machine that runs `sync`.

## Outcome (2026-12-22)

Built as decided, in v0.98.1. The replay prints `kept` five times without a change to it, every config gives its
recorded result, and the hooks have 41 tests instead of 32. Seven of the nine new ones failed on the old hooks; the
other two guard against the half-fixes.

- **A fourth lost check, not in this brief.** When a folder's check passed, it also removed the notes of a package inside
  that folder with a `check:fast` of its own. If that one had failed, the next stop had nothing to check, and the turn
  ended without a word. The design above kept this. A check now removes only the notes of its own package.
- **Warnings go into the message.** Once a hook prints JSON, Claude Code goes by its fields alone. So a stop that tells
  about a check it gave up on names the checks it skipped in the same message.
- The configs are renamed: `today` is the fixed code, `old` the code before.
- `brief-board` was skipped, because this repo is not on the board yet.

Owner step: update the plugin to 0.98.1.
