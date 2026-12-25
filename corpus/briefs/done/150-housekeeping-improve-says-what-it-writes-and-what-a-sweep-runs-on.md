# Task 150: Housekeeping: improve says what it writes and which model a sweep's agents run on

**Depends on:** 149, only for the version.

**Builder:** Sonnet: three sentences, each given here.

**Before you start:** run `brief-board guide`.

Filed 2026-12-24 from this repo's open todos, which the owner had read and asked to be built: stored data stays as it
is, and nothing a person sees changes without an approved drawing. The code was read again before filing. Line numbers
are from that day.

## Context

Three small places in the `improve` skill say less than what it does since it can sweep several repos. An agent that
reads them finds a rule that the next page breaks.

- "It writes exactly one kind of file: briefs under `corpus/briefs/todo/`, and only after you pick"
  (`skills/improve/SKILL.md:13-14`). Lines 155-157 already send a finding that waits to `corpus/briefs/blocked/`, a
  sweep files drawn briefs there too, and each filing adds an entry to the log.
- The table "Model routing" (`skills/improve/SKILL.md:177-182`) names the finders of one repo. For a sweep, step 4 of
  the controller's list (`skills/improve/references/sweep.md:174`) says how many agents run and not on what.
- `skills/improve/scripts/file-drafts.mjs:5-6` says that a draft with a home path is refused. A relative path with a
  folder called `home` passes (`HOME_PATH`, line 16), and the comment doesn't say so.

Read in the files; the pattern was tried on six paths.

## Decisions

All settled. None is open.

- **The first sentence becomes:** it writes briefs under `corpus/briefs/todo/` or `corpus/briefs/blocked/`, and the
  log entry that files them, and only after you pick, unless the request says "briefs only". It never edits source.
- **A sweep's agent runs on opus.** The table gets the row, with the reason: it finds faults and writes briefs, the
  same work as the first two rows. Step 4 of the sweep page says the same in half a sentence.
- **The page names the model and the machine's notes keep the number,** because how many run at once is a fact about a
  machine and the model isn't.
- **The pattern stays and the comment says why:** a project may have a folder called `home`, and what a draft holds by
  accident is one of the absolute forms, the tilde or the variable.
- **No paid eval.** The skill's description doesn't change, and none of this can move when it loads or what it finds
  by a good margin.
- **A patch version of the plugin.**

## Files you OWN

- `skills/improve/SKILL.md`, `skills/improve/references/sweep.md`, `skills/improve/scripts/file-drafts.mjs` (the
  comment only)
- the places that carry the plugin's version, as `npm run check` lists them

## Files you must NOT touch

- the `description` of the skill, `skills/improve/scripts/slot.sh`, the tests

## What to do

1. Make the three changes.
2. Run `node skills/stocktake/scripts/measure.mjs` and see that no line of the skill falls behind the cut.

## Acceptance

- `grep -n "exactly one kind" skills/improve/SKILL.md` finds nothing.
- `git diff` shows no change to the frontmatter of the skill and none to code in the script.
- The size report has no cut line for `improve`.
- `npm run check` exits 0.

## Outcome (2026-12-25)

v0.106.7, a patch. The three changes, as the brief gives them:

- `SKILL.md` says that the skill writes briefs under `todo/` or `blocked/` and the log entry that files them, and only
  after a pick, unless the request says "briefs only". `grep -n "exactly one kind" skills/improve/SKILL.md` finds nothing.
- The table "Model routing" has a row for a sweep's agent, on opus, and step 4 of `references/sweep.md` starts it "on
  opus". Its reason says that the machine's notes keep the number and the page the model.
- The header of `file-drafts.mjs` says which three shapes of a home path are refused, and that a relative path with a
  folder called `home` passes. The pattern and the rest of the code are unchanged.

`node skills/stocktake/scripts/measure.mjs` gives `improve` 3,540 tokens when invoked, before 3,469, and no cut line. The
frontmatter is unchanged, and no paid eval ran. The 25 tests of the skill's scripts pass.

`npm run check` exits 0. Owner step: update the plugin.
