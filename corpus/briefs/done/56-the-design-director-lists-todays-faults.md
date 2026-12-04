# Task 56: the design director lists today's faults

**Depends on:** none.

**Builder:** sonnet. One agent's prompt, one hand-off check, one table row.

**Before you start:** run `brief-board guide`.

## Context

Filed 2026-12-02 by task 53 ([juxtopposed-2026-12.md](../../wiki/juxtopposed-2026-12.md), pattern 11). juxtopposed's
redesign videos open the same way: Instagram with "Inconsistencies", Twitter with "Design inconsistencies" and "Brand
guidelines review", IMDb with "Analyzing the UI Issues", Steam with "Structure", "Colors", "Fonts". She lists what
today gets wrong before she draws anything, and each screen after that answers the list.

The design pipeline's director lists only what today does well. [design-director.md](../../../agents/design-director.md)
item 1: "**Today's strengths:** 3-6 things today does well ... Every direction keeps them." Nothing names today's
faults, so direction A ("Evolve today": "today's skeleton and grouping, refined in type, colour and finish") can carry
a fault over, and nothing downstream asks whether the build settled it. design-md-library has the idea ("Note what is
inconsistent — that list is the real design debt"), but only for writing a DESIGN.md where none exists.

## Decisions

All settled. None of them is open.

- **The director's file gains item 2, "Today's faults":** 3 to 6 places where today's screens are inconsistent or
  hard to use, each with the screenshot it is seen in: one element with two looks, two names for one thing, a
  control that does not look like one, a group with no edge, text that fails contrast. Only what the screenshots
  show; a fault the director infers but can't point to stays out. The items after it renumber.
- **Each direction says, in one line per fault, how it settles it.** "Keeps it" is allowed only where a recorded
  decision protects the thing, and the line names that decision.
- **A strength and a fault never contradict.** If one screen part is both (dense but cramped), it goes in strengths
  with its limit, and the fault names only the limit.
- **The critic does not get the list.** It reads "the screens, not the intent", so the faults reach the build only.
  The winner's builder gets them with the directions file, and the controller's rulings may drop one.
- **The directions file keeps its limit** ("Stay under 150 lines"). The faults cost about eight lines; the director
  writes the other items tighter when a file would run over.

## Files you OWN

- `agents/design-director.md` (the new item 2, the per-direction line, the renumbering)
- `skills/design-pipeline/references/hand-offs.md` (step 1's check list and step 6's builder inputs)
- `skills/design-pipeline/SKILL.md` (the table row for step 1, which lists the directions file's contents)
- The plugin version (`.claude-plugin/plugin.json`, both places in `.claude-plugin/marketplace.json`), the version
  line in `README.md` and `docs/history.md`
- `corpus/wiki/status.md`, `corpus/log.md`

## Files you must NOT touch

- `agents/design-critic.md`, `agents/design-judge.md`, `agents/design-sketcher.md`, `references/judging.md`.
- Every vendored skill.

## Steps

1. In `design-director.md`, add item 2 after "Today's strengths", with the rules above, and add to each direction's
   list: "how it settles each of today's faults, one line each".
2. In `hand-offs.md` step 1, add the check: "today's faults are seen in a named screenshot, not inferred, and each
   direction answers every one". In step 6, the builder's directions file is described as holding the fixture,
   today's strengths and faults, and the winning direction.
3. In `SKILL.md`, the step 1 row lists "today's strengths and faults".
4. Read the director's prompt top to bottom once more: the item numbers run in order and the 150-line limit on its
   file is unchanged.
5. Bump the plugin's minor version the way `corpus/CLAUDE.md` says.

## Acceptance

- [ ] `design-director.md` has "Today's faults" as item 2 and the per-direction line, and its file limit is unchanged.
- [ ] `hand-offs.md` checks the faults in step 1 and passes them to the builder in step 6; `SKILL.md`'s row names them.
- [ ] `grep -n "fault" agents/design-critic.md` prints nothing.
- [ ] `node scripts/check-skills.mjs` exits 0 and `bash corpus/lint.sh` exits 0.

## Owner steps

- Update the plugin. The next design-pipeline run uses it.

## Owner decisions

- Asked 2026-12-02 (owner, task 53): refresh the personal skills "for better human taste" from juxtopposed's work,
  each change as its own brief. Faults beside strengths, the one-line answer per direction and keeping the list from
  the critic are task 53's calls.

## Outcome (2026-12-04)

Built as specified. `design-director.md` has item 2, "Today's faults", and the per-direction settle line; the later items renumber 3 to 6 and the 150-line limit stands. `hand-offs.md` checks the faults in step 1 and passes them to the builder in step 6; the `SKILL.md` row names them. The critic files are untouched. v0.74.0.
