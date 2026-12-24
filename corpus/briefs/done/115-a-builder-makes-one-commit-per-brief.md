# Task 115: A builder makes one commit per brief

**Depends on:** none.

**Builder:** Sonnet: text in three files and one description, no code.

**Before you start:** run `brief-board guide`.

Filed 2026-12-23 by the third improvements sweep over the estate's repos. The code was read again before filing. Line
numbers are from that day.

## Context

The builder's definition and two skills still describe rules that changed on 2026-12-22. A builder reads the old rule
and the new one side by side, and a machine without the owner's notes follows the old one.

The owner's rule since 2026-12-22 is one commit per brief: code, tests, docs, the log entry, the outcome note and the
move to `done/` together. Today it is written only in the notes each machine keeps for its builders. The library says
something else in three places:

- `agent-sources/brief-builder.md:77-78`: "one commit per step as the brief says", then "Order: your code commits
  first, then the board end move, then the closeout commit."
- `skills/orchestrate/SKILL.md:215` and `:237`: "one commit for the code, one for the corpus change".

`brief-run` took over the building of written briefs in v0.101.0, and two texts still name the old skill:

- `skills/improve/SKILL.md:3` ends with "or building the findings (plan-split-dispatch)" and `:8` says
  "`plan-split-dispatch` executes briefs", while lines 141 and 166 of the same file hand off to `brief-run`.
  `plan-split-dispatch` itself says "Not for ... a set of written briefs (brief-run)".
- `commands/orchestrate.md:10` sends all build work to `plan-split-dispatch`, while `skills/orchestrate/SKILL.md:139`
  sends "the briefs" to `brief-run`.

Found by the quick stocktake of 2026-12-23 (rubric item 4, text that contradicts a decision or another skill).

## Decisions

All settled. None is open.

- **One commit per brief is the library's rule.** Its subject ends in `(brief NN)`. The builder commits after the
  first working step, then stages by name and amends. Before each amend, `git log -1` must show its own subject and
  `git status -sb` must say "ahead". If not, it makes a second commit. A second commit is also right for a vendored or
  generated bulk change and for a reformat.
- **The board's end move and the outcome note name the commit by its `(brief NN)` ending**, because the hash moves
  with each amend. The report gives the final hash.
- **A brief that asks for a commit per step still gets one**, unless it names a part that must stand alone.
- **"Never amend or rewrite a commit you didn't make in this run" stays** as it is.
- **In `improve`, only the skill's name changes** in the description and in line 8. No trigger phrase is added or
  removed, so this is a patch and no paid eval runs.
- **`orchestrate` must not grow.** It sits at 4,997 estimated tokens of 5,000. Shorten the two commit sentences into
  one each.
- **`corpus-flow`'s description stays.** Its triggering scored 3 of 3 on 2026-12-23.

## Files you OWN

- `agent-sources/brief-builder.md` (the "Commits" section and step 4's `Commits:` line if it needs it)
- `skills/orchestrate/SKILL.md` (lines 212 to 217 and 236 to 241 only), `commands/orchestrate.md` (the "Build work"
  line)
- `skills/improve/SKILL.md` (line 3's last clause and line 8)
- the version, in the places the check names

## Files you must NOT touch

- `skills/corpus-flow/`, `skills/brief-run/`, `skills/plan-split-dispatch/`, `hooks/`, `evals/`

## What to do

1. Rewrite the builder's "Commits" section to the decisions above. Keep its other lines (stage by name, never push, no
   interactive git).
2. Say the same in `orchestrate`'s step 6 and in its last principle, in fewer words than now.
3. In `commands/orchestrate.md`, add that a queue of written briefs goes to `brief-run`.
4. In `improve`, name `brief-run` in the two places.
5. Run `node skills/stocktake/scripts/measure.mjs` and read the rows of `orchestrate` and `improve`.

## Acceptance

- `grep -rn "one commit per step\|one for the corpus change" agent-sources skills commands` prints nothing.
- `measure.mjs` prints no cut line for `orchestrate`, and its estimate is not above 4,997.
- `improve`'s description names `brief-run` and is no longer than before.
- `npm run check` exits 0. Owner step after the release: update the plugin, then `node scripts/install-agents.mjs`.

## Outcome (2026-12-24)

Built in v0.104.4, the commit ending in `(brief 115)`.

- **`brief-builder`:** the "Commits" section says one commit per brief, when to amend and when a second commit is right. It keeps the order, code,
  board move, closeout, and the closeout is amended into the same commit. In step 4, `Commits:` names the `(brief NN)` ending.
- **`orchestrate`:** both sentences are one each and shorter. `measure.mjs` gives 4,967 estimated tokens, 4,998 before, and no cut line.
- **`commands/orchestrate.md`:** a queue of written briefs goes to `brief-run`.
- **`improve`:** `brief-run` in the two places. The description has 593 characters, 603 before. No trigger phrase changed, so no paid eval ran.

**One line of the acceptance is not met to the letter.** The grep still prints `skills/house-style/references/adoption.md:5`, "Work on `main`, one commit
per step". The file is not among this brief's, and its steps do stand alone: the reformat and its hash each need a commit of their own.

**Left in the builder's definition, outside the section this brief owns:** "makes the brief-board end move and the closeout commit" in its
description, "a later commit that changes only `corpus/` markdown" in "How you work", and "each one's code commits, end move and closeout" in "A
batch of briefs". None asks for more than one commit, but each still speaks of several.

`npm run check` exits 0. Owner step after the release: update the plugin, then `node scripts/install-agents.mjs`.
