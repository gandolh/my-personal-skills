# Task 62: verify-brief checks the test net, and builders never weaken a check

**Depends on:** none. Task 63 edits another section of the same reference file; build them one after the other.

**Builder:** opus. A new check in a gate script that every brief run goes through, with its tests, and two agent
prompts.

**Before you start:** run `brief-board guide`.

## Context

Filed 2026-12-04 by task 60 ([viby-toolkit-2026-12.md](../../wiki/viby-toolkit-2026-12.md), idea 2). viby-toolkit
compares a change's test files with the base: a deleted test file, fewer test cases or assertions, a new skip or an
early successful exit counts as a lost net. Its builder agents are told that code passes a test by being right,
never by recognising the test, and to halt when the task and a test pull in different directions. The ideas are taken, no text or code: the
repository has no licence.

Today `scripts/verify-brief.mjs` runs the repo's gate, the sync and format checks, a clean tree, the tracked-files and
diff-grep checks, the untouched globs and `npm audit`, one line each. A build that deleted or skipped its failing test
passes every one of them. `agent-sources/brief-builder.md` has no rule against weakening a check, and house-style
rule 19 catches only a committed `.only` and an empty test.

## Decisions

All settled. None of them is open.

- **A `test net` line in `verify-brief`,** after `untouched` and before `npm audit`. It reads
  `git diff --name-status -M <base>..HEAD`, keeps the test files, and compares each one's text at `<base>` and at
  `HEAD` (`git show <ref>:<path>`; a rename compares the old path at the base with the new one at HEAD).
- **A test file** is a path matching `*.test.*`, `*.spec.*` or `*-spec.*`, or a `.js`, `.mjs`, `.cjs`, `.jsx`, `.ts`
  or `.tsx` file under a `test/`, `tests/` or `__tests__/` folder. Exported as `isTestFile(path)`.
- **What is counted,** on the text with its strings and comments replaced by spaces (exported `blankCode(text)`; a
  regex pass is enough, template literals with nested `${}` don't need to be exact): test cases (`it(` and `test(`, with any
  modifier but `.skip` and `.todo`), assertions (`expect(`, `assert(` and `assert.<name>(`), skips (`.skip(`,
  `.todo(`, `xit(`, `xtest(`, `xdescribe(`, and a `skip:` or `todo:` option), and early exits (`process.exit()` or
  `process.exit(0)`). Exported as `countTests(text)`.
- **The verdict:** `0` "held" with the totals (`N files; cases a -> b, assertions c -> d`) when no test file was
  deleted and no file lost cases or assertions or gained a skip or an early exit; `1` "lost" with the first three
  losses (`x.test.ts deleted; y.test.ts cases 5 -> 3; z.test.ts +1 skip`); `skip` "no test file changed". The line
  says nothing about strength: it counts, so an assertion made looser but kept passes, and the doc says so.
- **A loss fails the run.** A loss the brief asks for (a feature it removes) is the controller's ruling, made from the
  builder's report, which names it. No flag to silence the check.
- **`brief-builder`, "How you work", gains one rule:** a failing check is fixed in the code it checks, never in the
  check. That rules out deleting, skipping or thinning a test, code that only works for the fixture a test uses, and
  turning a lint rule down. The exception is a check the brief, or the skill it follows, changes on purpose (a test
  for a removed feature, a rule lowered to a warning with its corpus todo, as house-style's adoption allows); name it
  in the report with the reason. If following the brief would mean changing any other check, report BLOCKED, naming
  the check, the brief's line it collides with and the change you would make.
- **`brief-auditor`, "Any kind", gains one item:** a test deleted, skipped or thinner (the `test net` line) that the
  brief doesn't ask for and the report doesn't name is unmet.
- **`plan-split-dispatch`'s `references/review-and-verify.md`:** the `verify-brief` bullet in "Verify gate: the
  passes" names the test net and its limit, and says a loss is ruled from the builder's report. Nothing else in that
  skill changes.
- **Minor version bump** (an agent prompt and a skill reference change). **Credit:** `ATTRIBUTION.md` "##
  Influences" gets a viby-toolkit entry if none exists yet (the repository's name linked, "(read at `15362dba75a0`,
  2026-12-04; no license file, so ideas only, no text or code copied)", and what was taken); if one exists, add this
  idea to its list.

## Files you OWN

- `scripts/verify-brief.mjs`, `scripts/verify-brief.test.mjs`
- `agent-sources/brief-builder.md` ("How you work" only), `agent-sources/brief-auditor.md` ("Any kind" only)
- `skills/plan-split-dispatch/references/review-and-verify.md` (the `verify-brief` bullet only)
- `ATTRIBUTION.md` (the Influences entry)
- The plugin version (`.claude-plugin/plugin.json`, both places in `.claude-plugin/marketplace.json`), the version
  line in `README.md` and `docs/history.md`
- `corpus/wiki/status.md`, `corpus/log.md`

## Files you must NOT touch

- `skills/plan-split-dispatch/SKILL.md` and every other skill.
- `agents/` (the generated copies are written by `scripts/install-agents.mjs`, which the owner runs).
- `hooks/`.

## Steps

1. Add `isTestFile`, `blankCode` and `countTests` with their unit tests in the `helpers` block.
2. Add the `test net` line to `main()`, and cases in the `verify-brief` block, each in a scratch git repo the way the
   existing cases build one: a deleted test file (1), a test case removed (1), an assertion removed (1), an added
   `.skip` (1), an added `process.exit(0)` (1), a renamed test file with the same cases (0), a test file that grew
   (0), no test file changed (skip), and an `expect(` inside a string that doesn't count.
3. Add the two prompt lines and the reference bullet.
4. Bump the minor version the way `corpus/CLAUDE.md` says, and add the credit.

## Acceptance

- [ ] `verify-brief` prints a `test net` line with the verdicts above, and a loss makes the run exit 1.
- [ ] `node --test scripts/verify-brief.test.mjs` passes with the cases in step 2; `node --test scripts/*.test.mjs`
      passes.
- [ ] `brief-builder.md` holds the never-weaken rule with the BLOCKED stop; `brief-auditor.md` holds the test-net
      item; `review-and-verify.md` names the check, its limit and the ruling.
- [ ] `node scripts/check-skills.mjs` and `bash corpus/lint.sh` exit 0.

## Owner steps

- Update the plugin, then re-run `node scripts/install-agents.mjs`, so the user-level `brief-builder` and
  `brief-auditor` get the rules.
- The paid evals for `plan-split-dispatch` (a front-door skill), by hand, recorded in `wiki/evals.md`.
- At the next estate run, the controller copies the never-weaken rule into the run's common build file.

## Owner decisions

- Asked 2026-12-03 (owner, task 60): "maybe we can borrow some ideas for our personal skills" from viby-toolkit.
  What is counted, that a loss fails the run with no override flag, and the BLOCKED stop are task 60's calls.

## Outcome (2026-12-05)

Built as decided (`cf425f8`, v0.77.0). Not on brief-board: no board is reachable from this session.

- `verify-brief` exports `isTestFile`, `blankCode`, `countTests` and `testNet(entries, show)`, and prints the
  `test net` line after `untouched`. On this repo's own last two commits it reads `held: 1 file; cases 0 -> 7,
  assertions 0 -> 15` (brief 61's new test file).
- Two refinements inside the decisions: a `skip:` or `todo:` option followed by `false` isn't a skip, and a rename or
  a type change compares the old path at the base with the new one at HEAD whichever side is the test file. A deleted
  test file is a loss even when it held no case, as decided (a helper under `tests/` included).
- Tests: the nine `verify-brief` cases in step 2 (deleted file, case removed, assertion removed, `.skip`,
  `process.exit(0)`, rename, growth, no test file changed, `expect(` inside a string), each in a scratch repo built by a
  new `change(before, after)` helper, plus unit tests for `isTestFile`, `blankCode` and `countTests`.
- `brief-builder` "How you work" holds the never-weaken rule with its exception and the BLOCKED stop;
  `brief-auditor` "Any kind" holds the test-net item; `review-and-verify.md`'s `verify-brief` bullet names the test
  net, its limit (it counts, so a looser assertion passes) and the ruling.
- `ATTRIBUTION.md`'s viby-toolkit entry (written by brief 61) lists this idea too.
- **Checks run.** `node --test scripts/verify-brief.test.mjs` 23 of 23; `node --test scripts/*.test.mjs` 40 of 40;
  `node scripts/check-skills.mjs` exit 0; `node scripts/check-version.mjs` exit 0 at 0.77.0; `bash corpus/lint.sh`
  exit 0.
- **Checks skipped.** The paid evals for `plan-split-dispatch`: they are an owner step, by hand.
- **Owner steps.** Update the plugin to 0.77.0, then re-run `node scripts/install-agents.mjs` so the user-level
  `brief-builder` and `brief-auditor` get the rules. The `plan-split-dispatch` evals, recorded in `wiki/evals.md`. At
  the next estate run, copy the never-weaken rule into the run's common build file.
