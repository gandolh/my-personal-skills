# Task 64: stocktake counts the whole skill listing against its budget

**Depends on:** none.

**Builder:** sonnet. A total in one script, two rubric lines and one writing rule.

**Before you start:** run `brief-board guide`.

## Context

Filed 2026-12-04 by task 60 ([viby-toolkit-2026-12.md](../../wiki/viby-toolkit-2026-12.md), idea 4). viby-toolkit
treats the skill listing as one shared budget, measures it as a whole, and fixes overlapping skills by having each
side name the other. The idea is taken, no text or code: the repository has no licence.

Claude Code's skills documentation (read 2026-12-04, "Skill descriptions are cut short") gives the listing of skill
names and descriptions a character budget of 1% of the model's context window. Past it, it drops the descriptions of
the skills used least, first. Skills with `disable-model-invocation: true` are not in the model's listing at all. Each
entry is capped at 1,536 characters. `skillListingBudgetFraction` raises the budget, `"name-only"` in
`skillOverrides` lists a skill without its description, and `/context` shows the listing's size after the budget.

The library checks each skill alone (`scripts/check-skills.mjs`) and stocktake judges overlap by hand (rubric item
5). Nothing adds the listing up. On 2026-12-04 the 25 model-visible skills listed about 15,700 characters with their
names. The docs give the budget in characters but not its count; at four characters a token (a rule of thumb, not
Claude Code's stated conversion) 1% is about 8,000 characters on a 200k-token window and 40,000 on a 1M one, shared
with every other installed plugin. That day a builder's session listed `security-audit` and `stocktake` with no
description; an overflow is the likely cause, not a proven one.

## Decisions

All settled. None of them is open.

- **`measure.mjs` prints a total** after its table: the model-visible skills (those without
  `disable-model-invocation: true`) and their listing characters (name, `description` and `when_to_use`), set against
  an estimated budget of 1% of a 200k-token and a 1M-token window at four characters a token. The line says the
  budget is an estimate, that other plugins share it, and that the Skills row of `/context` is the measured figure.
  Each row gains `listed: true|false`. `--json` keeps printing the rows array, now with `listed`.
- **The total is exported** as `listingTotal(rows)` and tested in `measure.test.mjs`: a listed skill counts and an
  unlisted one doesn't.
- **The stocktake step** that runs `measure.mjs` names the total, and the rubric's ranking puts an over-budget total
  first, before the five largest descriptions. The fix it suggests is the owner's: shorter descriptions,
  `disable-model-invocation: true` for a skill only run by name, or `"name-only"` in their own `skillOverrides`.
- **Rubric item 1 (the description) gains:** a description that retells the skill's steps instead of saying what it
  does and when to use it is a finding; the steps belong in the body.
- **Rubric item 5 (overlap) gains:** of two skills that could fire on the same request, each names the other in its
  "Not for" clause ("Not for X: use Y"). A clause only one side states is a finding. The clause names the other skill
  and its job, not that skill's trigger phrases (the source reports mis-routing from repeating them; not measured
  here, and following it costs nothing).
- **`docs/writing-skills.md` rule 1** says the same two things in one sentence each.
- **No description changes in this task.** The next stocktake run reports which skills need one, each its own brief.
- **Minor version bump** (stocktake changes). **Credit:** `ATTRIBUTION.md` "## Influences" gets a viby-toolkit entry
  if none exists yet (the repository's name linked, "(read at `15362dba75a0`, 2026-12-04; no license file, so ideas
  only, no text or code copied)", and what was taken); if one exists, add this idea to its list.

## Files you OWN

- `skills/stocktake/scripts/measure.mjs`, `skills/stocktake/scripts/measure.test.mjs`
- `skills/stocktake/SKILL.md` (the measure step only), `skills/stocktake/references/rubric.md` (items 1 and 5 and the
  ranking)
- `docs/writing-skills.md` (rule 1)
- `ATTRIBUTION.md` (the Influences entry)
- The plugin version (`.claude-plugin/plugin.json`, both places in `.claude-plugin/marketplace.json`), the version
  line in `README.md` and `docs/history.md`
- `corpus/wiki/status.md`, `corpus/log.md`

## Files you must NOT touch

- Every skill's description, stocktake's included.
- `scripts/check-skills.mjs`, every other skill.

## Steps

1. Add `listed`, `listingTotal` and the total line to `measure.mjs`, with the test.
2. Run `node skills/stocktake/scripts/measure.mjs` on the repo and put the total line in the outcome note.
3. Change the stocktake step, the rubric and writing rule 1.
4. Bump the minor version the way `corpus/CLAUDE.md` says, and add the credit.

## Acceptance

- [ ] `measure.mjs` prints the total with the two budgets; rows carry `listed`; `--json` is still an array.
- [ ] `node --test skills/stocktake/scripts/measure.test.mjs` passes with the new case.
- [ ] The rubric holds the workflow-summary finding, the both-sides "Not for" rule and the over-budget ranking;
      writing rule 1 says both.
- [ ] No `description` or `when_to_use` changed (`git diff` on frontmatter is empty).
- [ ] `node scripts/check-skills.mjs` and `bash corpus/lint.sh` exit 0.

## Owner steps

- Update the plugin.
- Optional: look at the Skills row of `/context` in a session, to see the listing after the budget.

## Owner decisions

- Asked 2026-12-03 (owner, task 60): "maybe we can borrow some ideas for our personal skills" from viby-toolkit.
  The total, the two budgets shown, and no description change here are task 60's calls.
