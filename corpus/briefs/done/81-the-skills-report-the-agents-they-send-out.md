# Task 81: The skills report the agents they send out

**Depends on:** brief-board 42 (the `visit` and `leave` commands), built and deployed. An older board refuses them.

**Builder:** Sonnet: a few lines in two skills, one check, the version and the history.

**Before you start:** run `brief-board guide`.

## Context

brief-board is getting a page that draws agents as characters at work in a room per project. It learns who works from a
ticket's run, and only `brief-builder` and the main session open runs. `brief-auditor`, `owner-steps` and the four design
agents never write to the board; a hook keeps the first two read only, and that stays.

The owner chose on 2026-12-22 that the session which sends an agent out reports it, with two short calls: `visit` when the
agent goes, `leave` when it hands back. The rule itself lives in `brief-board guide`, section 7. A skill that dispatches
agents has to say when to apply it, or a session that follows the skill step by step will skip it.

## Decisions

All settled. None is open.

- **The guide holds the rule and the skills point at it.** Each skill gets one short passage: in a project that uses
  brief-board, when the agent you send works on a ticket and opens no run of its own, run
  `brief-board visit <ticket> <agent>` as you send it and `brief-board leave <ticket> <agent>` at its hand-back, or when
  you stop it. Skip it with no board, with no ticket, or after the board has failed once in the session.
- **`brief-run`** carries it where it sends `brief-auditor`: in `SKILL.md`, "3. Take back", step 2, and beside the agent
  in `references/the-gate.md`. `owner-steps` reads many tickets and works on none, so it isn't reported, and "4. Wrap up",
  step 3, says so in one clause. (Until v0.101.0 this text was in `plan-split-dispatch`; brief 92 moved it.)
- **`design-pipeline`** carries it in the section on the agents: the ticket is the redesign brief's, and two sketchers or
  two judges are two visits.
- **Nothing for `brief-builder`,** whose run already says it, nor for `general-purpose`, `Explore` or other built-in
  agents.
- **No agent definition changes**, and no hook. The agents don't report themselves.
- **It is a patch release.** The rule lives in the guide and the skills only point at it, so no description or existing
  rule changes and the paid evals (`evals/README.md`, "When to run") don't apply.
- **The skills stay usable without brief-board.** They are public, so the passage is a condition, never a requirement.

## Files you OWN

- `skills/brief-run/SKILL.md` (under 150 lines), `skills/brief-run/references/the-gate.md`
- `skills/design-pipeline/SKILL.md`, `skills/design-pipeline/references/hand-offs.md`
- The plugin's version, `docs/history.md`, `corpus/wiki/status.md`, `corpus/log.md`

## Files you must NOT touch

- `agent-sources/`, `agents/`, `hooks/`, the other skills, any other repo.

## What to do

1. Read section 7 of `brief-board guide` as it stands after brief-board 42, and use its words for the two commands.
2. Add the passages above. Keep each to three lines, and add nothing to a skill's description.
3. Read both skills from the top as a session would, and check that the call to `visit` comes at the dispatch and the
   call to `leave` at the hand-back, not in a separate chapter.
4. Bump the version as a patch, write the history line, and run `npm run check`.

## Acceptance

- [x] `grep -rn "brief-board visit" skills` finds the passage in both skills and nowhere else.
- [x] Each passage says when to skip it: no board, no ticket, or a board that already failed.
- [x] No agent definition or hook changed.
- [x] `npm run check` and `bash corpus/lint.sh` pass.

## Owner steps

- Update the installed plugin, so new sessions read the new text.

## Owner decisions

- Settled 2026-12-22 (owner): the main session reports the agents it sends out. Which skills carry the line, and leaving
  `owner-steps` out, are the controller's calls.

## Outcome (2026-12-28)

v0.107.1, a patch. The two commands stand at the dispatch and at the hand-back in both skills, in the words of `brief-board guide`,
section 7:

- `brief-run`, "3. Take back", step 2, right after "send `brief-auditor`", and beside the agent in `references/the-gate.md`. "4. Wrap up",
  step 3, says that `owner-steps` works on no ticket and gets no `visit`. The file has 133 lines.
- `design-pipeline`, "The agents", right after how each is dispatched, with the redesign brief's ticket and two visits for two sketchers
  or two judges. The head of `references/hand-offs.md` points at it for every step.

**Acceptance.**

- `grep -rn "brief-board visit" skills` finds three lines: `brief-run/SKILL.md`, `brief-run/references/the-gate.md` and
  `design-pipeline/SKILL.md`.
- Each of the three passages ends with "Skip both with no board, no ticket, or a board that already failed in this session".
- `git diff` names no file under `agent-sources/`, `agents/` or `hooks/`.
- `npm run check:fast` and `bash corpus/lint.sh` exit 0. The full `npm run check` runs once for tasks 81, 153 and 151 together, after the
  last of them; the outcome of task 151 has its result.

The board takes an agent's name with or without the plugin in front of it, so `personal-skills:design-judge` and `design-judge` are the
same visit. That was read in the command's code; no `visit` was run. No test was written: the change is text. No paid eval ran.

Owner step: update the plugin.
