# Task 63: review findings quote their line and say what was not checked

**Depends on:** none. Task 62 edits another section of the same reference file; build them one after the other.

**Builder:** opus. A front-door skill's review gate.

**Before you start:** run `brief-board guide`.

## Context

Filed 2026-12-04 by task 60 ([viby-toolkit-2026-12.md](../../wiki/viby-toolkit-2026-12.md), idea 3). viby-toolkit's
review makes each finding carry the exact line it is about and checks that the line is really there before anyone
spends effort on the finding; its reviewers report what they checked and found clean; its report ends with what was
not checked; and it compares the working tree before and after the reviewers, because a read-only reviewer once left
an edit behind. The ideas are taken, no text or code: the repository has no licence.

`plan-split-dispatch` step 7 dispatches 2-3 finders on opus, each returning `{file, line, summary,
failure_scenario}`, and an uncertain finding gets an adversarial check on opus (`SKILL.md` step 7,
`references/review-and-verify.md` "Step 7: the finder fan-out"). Three gaps: a finder can name a line that isn't
there, which costs a verification round to find out; a finder that reports nothing looks the same as one that
checked its whole area; and nothing shows a finder left the tree as it was. The delivery (`references/templates.md`,
"Step 8: the delivery") has a review verdict but no coverage.

## Decisions

All settled. None of them is open.

- **The return shape** becomes `{file, line, quote, summary, failure_scenario}`: `quote` is the line copied exactly
  from the file. In `SKILL.md` step 7 and in the reference.
- **The controller checks each quote before acting on it:** `grep -nF` for the quote in the named file, accepted
  within 3 lines of the named line. A miss goes back to its finder once, with the miss; a second miss drops the
  finding and adds a line to the ruling ledger. The adversarial check runs only on findings whose quote held.
- **Each finder also returns** `checked` (what it read and found clean: files, call sites, cases) and `not_checked`
  (what in its area it did not get to, and why). A finder with no findings and no `checked` list is re-asked once.
- **The tree is snapshotted around the finders:** before dispatch, the controller saves `git status --porcelain` and
  `git diff HEAD` to its scratch folder; after the last finder returns, it compares. A difference means a finder
  wrote to the tree: that round's findings wait, the controller reads the difference, puts back only what the finder
  changed (the saved diff tells it from the build's own work), and adds a ruling.
- **The delivery** gains two lines after `**Review verdict:**`: `**Review coverage:**` (the areas the finders checked
  and found clean, in one line) and `**Not checked:**` (merged from the finders, or "nothing").
- **A short template** for what a finder returns goes in `references/templates.md` as "Step 7: what a finder
  returns", next to the dispatch prompt.
- **Unchanged:** every finder and the adversarial check stay on opus; the brief-backed gate (`verify-brief`,
  `brief-auditor`, the controller's pass) is not touched.
- **Minor version bump.** **Credit:** `ATTRIBUTION.md` "## Influences" gets a viby-toolkit entry if none exists yet
  (the repository's name linked, "(read at `15362dba75a0`, 2026-12-04; no license file, so ideas only, no text or code
  copied)", and what was taken); if one exists, add this idea to its list.

## Files you OWN

- `skills/plan-split-dispatch/SKILL.md` (step 7's return shape and one sentence on the quote check only)
- `skills/plan-split-dispatch/references/review-and-verify.md` ("Step 7: the finder fan-out" only)
- `skills/plan-split-dispatch/references/templates.md` (the new finder block and the delivery's two lines)
- `ATTRIBUTION.md` (the Influences entry)
- The plugin version (`.claude-plugin/plugin.json`, both places in `.claude-plugin/marketplace.json`), the version
  line in `README.md` and `docs/history.md`
- `corpus/wiki/status.md`, `corpus/log.md`

## Files you must NOT touch

- The skill's description, and every step of `SKILL.md` but step 7.
- "Verify gate: the passes" in `review-and-verify.md` (task 62 owns it).
- `agent-sources/`, `agents/`, `scripts/`, every other skill.

## Steps

1. Change the return shape and add the quote check, the `checked` and `not_checked` fields and the tree snapshot to
   the reference.
2. Add the finder block and the two delivery lines to the templates.
3. Change step 7 in `SKILL.md`: the shape, and one sentence that the controller checks each quote first.
4. Read step 7 once more as a controller would: each rule says what to do and what done looks like.
5. Bump the minor version the way `corpus/CLAUDE.md` says, and add the credit.

## Acceptance

- [ ] `SKILL.md` step 7 and the reference name `quote` in the return shape, and the reference holds the quote check
      with its 3-line tolerance, the re-ask, the drop and the ruling.
- [ ] The reference holds `checked`, `not_checked` and the tree snapshot with the put-back rule.
- [ ] The templates hold the finder block and the `Review coverage` and `Not checked` delivery lines.
- [ ] Finders and the adversarial check are still on opus; the description is unchanged.
- [ ] `node scripts/check-skills.mjs` and `bash corpus/lint.sh` exit 0.

## Owner steps

- Update the plugin.
- The paid evals for `plan-split-dispatch` (a front-door skill), by hand, recorded in `wiki/evals.md`.

## Owner decisions

- Asked 2026-12-03 (owner, task 60): "maybe we can borrow some ideas for our personal skills" from viby-toolkit.
  The quote field and its tolerance, the coverage lines and the snapshot are task 60's calls. Review stays on opus
  (the owner's rule, 2026-11-17).

## Outcome (2026-12-05)

Built as decided (`65558b6`, v0.78.0). Not on brief-board: no board is reachable from this session.

- `SKILL.md` step 7: the return shape with `quote`, what each finder checked and didn't, and one sentence that the
  controller checks each quote with `grep -nF` first. The description and the other steps are unchanged.
- `references/review-and-verify.md`, "Step 7: the finder fan-out": the shape, then "Quotes, coverage and the tree" as
  four numbered rules: the snapshot before dispatch; the quote check (trimmed, passed as one shell argument, within 3
  lines; one re-ask, then a drop with a ledger line; the adversarial check only on quotes that held); `checked` and
  `not_checked` with the one re-ask; the comparison after the last finder, with the put-back rule. "Verify gate: the
  passes" was not touched by this brief.
- `references/templates.md`: "Step 7: what a finder returns" after the dispatch prompt, and `**Review coverage:**` and
  `**Not checked:**` after `**Review verdict:**` in the delivery.
- Finders and the adversarial check stay on opus. `ATTRIBUTION.md`'s viby-toolkit entry lists this idea.
- **Checks run.** `node scripts/check-skills.mjs` exit 0; `node scripts/check-version.mjs` exit 0 at 0.78.0;
  `bash corpus/lint.sh` exit 0. Step 7 read once more as a controller.
- **Checks skipped.** The paid evals for `plan-split-dispatch` (a front-door skill whose rules changed): an owner step,
  by hand, so the minor bump went ahead without them.
- **Owner steps.** Update the plugin to 0.78.0. The `plan-split-dispatch` evals, recorded in `wiki/evals.md`.
