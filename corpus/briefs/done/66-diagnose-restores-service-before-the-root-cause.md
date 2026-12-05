# Task 66: diagnose restores service before the root cause

**Depends on:** none.

**Builder:** sonnet. One new section and two lines in one skill.

**Before you start:** run `brief-board guide`.

## Context

Filed 2026-12-04 by task 60 ([viby-toolkit-2026-12.md](../../wiki/viby-toolkit-2026-12.md), idea 6). viby-toolkit
keeps a separate skill for live breakage: restore service with the step easiest to undo, save the evidence before
that step wipes it, change no code on a guess, and only then debug. The idea is taken, no text or code: the
repository has no licence. It goes into `diagnose`, not a new skill (task 60: no second skill for one job).

`diagnose` starts with phase 1, building a loop, and ends with a `log.md` entry of kind `incident`. Nothing in it says
what to do while users can't work: an agent would start building a loop while the site stays down, and a rollback or
restart can wipe the logs the loop needs. In the estate, deploys, rollbacks and restarts are the owner's; an agent
may read a deployed app's status, logs and versions, read only.

## Decisions

All settled. None of them is open.

- **A new section before phase 1, "When users can't work now".** It applies when the deployed app is down, fails for
  everyone, or is writing wrong data. In order:
  1. **Save the evidence first,** read only: the deployed version, the first time the error was seen, the log lines
     around it, and the failing request or input, into a scratch folder, with secrets redacted the way phase 1 says.
  2. **Propose the step easiest to undo that restores service:** go back to the last good version, turn the feature
     off, or stop the job that writes bad data. Deploys, rollbacks and restarts are owner steps: write the exact
     command and what it changes, and don't run it.
  3. **Change no code while it is down** unless the cause is already proven; a fix waits for the loop.
  4. **Then phase 1,** with the saved input as the first candidate loop (kind 5, replay a captured trace).
- **Phase 4's incident entry** gains the timeline (first seen, service restored, fixed) and the step that restored
  service.
- **The description** gains one trigger, "the site is down", and nothing else.
- **The Credit section** names viby-toolkit's `incident` skill for this section (ideas only).
- **Minor version bump.** **Credit:** `ATTRIBUTION.md` "## Influences" gets a viby-toolkit entry if none exists yet
  (the repository's name linked, "(read at `15362dba75a0`, 2026-12-04; no license file, so ideas only, no text or code
  copied)", and what was taken); if one exists, add this idea to its list.

## Files you OWN

- `skills/diagnose/SKILL.md`
- `ATTRIBUTION.md` (the Influences entry)
- The plugin version (`.claude-plugin/plugin.json`, both places in `.claude-plugin/marketplace.json`), the version
  line in `README.md` and `docs/history.md`
- `corpus/wiki/status.md`, `corpus/log.md`

## Files you must NOT touch

- Phases 1-3 of `diagnose`: the new section sits before them and points into phase 1.
- Every other skill.

## Steps

1. Write the section and the phase 4 line.
2. Add the trigger and the credit line.
3. Read the skill once more as an agent would on "the site is down": the first thing it does is save the evidence,
   and it runs no deploy.
4. Bump the minor version the way `corpus/CLAUDE.md` says, and add the `ATTRIBUTION.md` credit.

## Acceptance

- [ ] `diagnose` holds the section with its four steps in order, the owner-step rule for deploys, rollbacks and
      restarts, and the pointer to kind 5.
- [ ] Phase 4's entry names the timeline and the restoring step; the description has the one new trigger.
- [ ] The description stays under 1,024 characters: `node scripts/check-skills.mjs` exits 0.
- [ ] `bash corpus/lint.sh` exits 0.

## Owner steps

- Update the plugin.

## Owner decisions

- Asked 2026-12-03 (owner, task 60): "maybe we can borrow some ideas for our personal skills" from viby-toolkit.
  The section's place in `diagnose`, the owner-step rule and the one trigger are task 60's calls.

## Outcome (2026-12-05)

Built as decided (`b58aae3`), v0.80.0. Not on brief-board: no board is reachable from this session.

- `diagnose` gains "When users can't work now" between its opening and phase 1, with the four steps in order: save the
  evidence first, read only, redacted the way phase 1 says; propose the step easiest to undo that restores service, as
  an exact command and what it changes, left to the owner, since deploys, rollbacks and restarts are owner steps;
  change no code while it is down unless the cause is proven; then phase 1 with the saved request or input as the
  first loop (kind 5). One sentence the brief did not name: "restoring service is not the fix, so it doesn't wait for
  the loop", because the opening says no fix is proposed before phase 1 is done, and a reader could take a rollback
  for one.
- Phase 4's `incident` entry gives the timeline (first seen, service restored, fixed) and the restoring step when users
  couldn't work. The description gains "the site is down" and nothing else (576 characters). The Credit section names
  viby-toolkit's `incident` skill, ideas only; `ATTRIBUTION.md`'s viby-toolkit entry adds the idea.
- **Step 3, read as an agent on "the site is down".** The new section is the first thing after the opening; its first
  step saves the evidence, and every step that changes the deployed app is written for the owner to run. Phases 1 to 3
  are unchanged.
- **Checks run.** `node scripts/check-skills.mjs` exit 0; `node scripts/check-version.mjs` 0.80.0 in all five places;
  `bash corpus/lint.sh` exit 0.
- **Checks skipped.** None.
- **Owner steps.** Update the plugin.
