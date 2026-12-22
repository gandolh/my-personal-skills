# Review gate and verify gate, in full

Moved out of `SKILL.md` verbatim. The rules that gate a run are in `SKILL.md`.

## Step 7: the finder fan-out

### Step 7 — Review gate

If the run was non-trivial (or the user asks), review the cumulative diff
(`git diff <base>...HEAD` — also `git diff HEAD` if uncommitted). For a substantial
multi-file build, **don't rely on one broad review agent** — dispatch **2–3 focused
finder agents in parallel, scoped by area/risk** (e.g. one on cross-file integration +
wiring correctness, one on the new module's own logic, one on reuse/cleanup/conventions),
each returning concrete `{file, line, quote, summary, failure_scenario}` findings, where
`quote` is the line copied exactly from the file, plus `checked` and `not_checked` (the
template is in `templates.md`, "Step 7: what a finder returns"). **Every
finder runs on opus**, and so does an agent that adversarially verifies an uncertain
finding before you act on it. Review is the one seat that is never routed down (the
owner's rule, 2026-11-17). It is also cheap: in a month of the owner's runs, 17 review
runs wrote 148k output tokens between them. Then **consolidate + dedup**
their findings yourself, and dispatch **one fix agent whose tier follows the fix**
(sonnet for mechanical fixes: dead code, padding, a guard; opus only for subtle
correctness, integration or security), re-verify the gates, and stop. The scoped-finder shape catches integration bugs a single
generalist pass routinely misses (it has, every time). A repo review skill/command can
stand in for a finder. In a TypeScript repo, give the conventions finder the `house-style`
skill's review checklist (`${CLAUDE_PLUGIN_ROOT}/skills/house-style/references/review-checklist.md`)
and tell it to skip style the linter and formatter already enforce.

**Quotes, coverage and the tree.** Four rules around the finders:

1. **Snapshot the tree before dispatch.** Save `git status --porcelain` and `git diff HEAD`
   to your scratch folder.
2. **Check each quote before acting on its finding.** Run `grep -nF -- '<quote>' <file>`
   with the quote's leading and trailing whitespace trimmed and the quote passed as one
   shell argument (escape any `'` in it). The quote holds when a match
   is within 3 lines of the named line. On a miss, send the finding back to its finder once,
   with what the grep found (or that it found nothing). On a second miss, drop the finding
   and add a ledger line (`[finding N] dropped: quote not in <file> near line <L>, twice`).
   The adversarial check runs only on findings whose quote held.
3. **Read the coverage.** Each finder returns `checked` (what it read and found clean:
   files, call sites, cases) and `not_checked` (what in its area it did not get to, and
   why). Re-ask a finder once if it returns no findings and no `checked` list. Done when
   every finder has findings or a `checked` list; the delivery merges them into
   `**Review coverage:**` and `**Not checked:**`.
4. **Compare the tree after the last finder returns.** Save the two outputs again and
   compare them with the first pair. If they match, go on. If they differ, a finder wrote
   to the tree: hold that round's findings, read the difference, put back only what the
   finder changed (the saved `git diff HEAD` is the build's own work, so anything outside
   it is the finder's), add a ruling, then act on the findings.

**For a brief-backed run** (Backlog / wave mode), the review gate is `brief-auditor` when
`ship-brief` says it is due, plus the built-in `/security-review` on briefs flagged auth,
tokens, cookies or personal data. The finder fan-out above is for a fresh chunked task.

**Scope, proportion and read-only.** Two checks run on every diff:
- **Scope:** compare the diff with the chunk's declared files. A file outside them
  is a finding unless the hand-back justifies it.
- **Proportion:** a diff much larger than the plan's estimate is flagged for a second look.

Reviewers report gaps against the brief and correctness problems, not style: the
formatter and linter own style, and a reviewer asked to find problems always finds
something. Fixing every finding adds layers and tests for cases that cannot happen.
Make a reviewer read-only through its tool list (`Read, Grep, Glob`, and Bash for the
checks), not by instruction.

**Review comments and findings.** Classify each one before acting:
- **Correct:** verify it against the code before any change.
- **Unclear:** ask one question; change nothing yet.
- **Wrong:** reply with the evidence (a file and line, a command's output).
- **Out of scope:** write a corpus todo, and say so in the reply.

A builder's "Noticed, not touched" items are filed the same way, as todos.

### Size the review by the diff

Count the changed production lines (tests, lockfiles and generated files left out):

- **Under 100:** review it yourself, inline. That is still the gate, not a skip.
- **100 and more:** two or three finders matched to the risks the diff carries (auth,
  persisted data, concurrency, the seam between modules), as above.
- **Past 200:** one of them is cross-cutting: it reads the whole diff for the seams
  the area finders each see only half of.

### What blocks

Ignore the severity a reviewer puts on a finding; set it yourself. A finding is
**Critical** or **Important**, and so gates the run, only when it has all four:

1. **`path:line`**, and
2. **the line quoted exactly** (the quote check above), and
3. **a trigger that can happen**, traced from an entry point to the line, and
4. **the callers and guards checked:** nothing upstream already stops it.

Never blocking, whatever the label: "consider adding", "what if" with no trigger
traced, a null no caller can pass. Those go to the ledger as known-and-accepted
and never enter the fix loop.

### Triage, in order

1. **Verify each claim** against the code before anything else (Correct, above).
2. **A finding that comes from the brief** (a requirement missing, a contract the
   brief got wrong): fix the brief, then rebuild the part it changes. Patching the
   code around a wrong brief leaves the brief wrong for the next reader.
3. **For each finding that turned out wrong, ask:** would one more line in the
   brief or the prompt have stopped it? If yes, add that line to the next prompt
   and write a ruling.
4. **Doubt theater:** two or more rounds whose findings sound substantive but none
   is actionable means the review is now validating, not finding. Stop the rounds,
   write a ruling, and deliver.

### The fix loop, in detail

Within SKILL.md's bound (five rounds, tier rules, then `needs-discussion`):

- **Rounds 1 to 3 resume the builder that wrote the work** (`SendMessage` to its
  agent), when the fix is in its own work and its tier fits the fix: it still
  holds the context a fresh agent would re-read. Send the findings it must answer
  and tell it to run only the tests that cover the fix. Otherwise a fresh fix agent
  at the fix's tier.
- **A small fix you make yourself:** a one-line change you have already verified
  isn't worth a dispatch. Make it, run its check, and write a ruling.
- **Re-review only the fix.** The reviewer gets the fix diff and the findings it
  answers, and marks each one ADDRESSED or NOT ADDRESSED. It doesn't review the
  rest again.
- **Attack the premise.** After two failed rounds that rest on the same belief
  about the code, write the belief as one sentence that could be false and run the
  cheapest observation that tests it, before a third round.

**This gate is mandatory for any multi-file run.** Skip it only on a genuinely small
run (1–2 files, one chunk), and say so explicitly rather than silently dropping it.

## Verify gate: the passes

For a brief-backed run, the gate per brief result is three passes, in this order:

- **`ship-brief`** (`node ${CLAUDE_PLUGIN_ROOT}/scripts/ship-brief.mjs <repo> <base>`): runs
  `verify-brief`, fetches and stops on a branch that is behind, scans every outgoing commit
  for machine paths and secrets (`--reviewed <n>` lets the n hits you read through), and
  says whether the auditor is due. It pushes only with `--push`, which you pass when
  the user asked for a push.

  `verify-brief` is the repo's check gate, the house-style sync check, `format:check`, a
  clean tree, no tracked `node_modules` or `.env`, the added lines against machine paths and
  the words in `VERIFY_BRIEF_DENY`, `--untouched <glob>` paths, the test net, and `npm audit`
  high and above. A test file on the repo's known-flaky list is re-run alone.
  The **test net** fails on a deleted test file, fewer test cases or assertions, a new skip
  or a new early `process.exit(0)`. It only counts: an assertion made looser but kept still
  passes. A loss the brief asks for is your ruling, made from the builder's report.
  The **gate scan** catches the softer moves, as a `note` line that never fails the run (the
  full list is in `gate-scan.log`). In code files: a new suppression pragma, an empty
  `catch`, a placeholder (`not implemented`, `todo!()`) or test-environment sniffing. In
  test files: a looser assertion or a raised timeout. Then a snapshot changed without its
  test, a brief's Acceptance edited, and a gate that ran zero tests. Read every hit: each is
  a question for the builder's report, not a verdict.
- **`brief-auditor`**, when `ship-brief` prints `due` and why: a risky area (sign-in, money,
  a migration, a delete, a deploy file), a test-net loss or a gate-scan hit. A light slot,
  read only, on opus: each acceptance line met, unmet or unverifiable with its evidence, plus
  the review-only rules for the brief's kind. Hand it the brief, the range, the builder's
  report and the `verify-brief` output. Its first line goes back as `--audited "<line>"`.
- **Your own pass:** read the risky diffs (auth, tokens, personal data), look at one or
  two screenshots, and make the rulings. Check the closeout by the files, not the commit
  message: the brief is in `done/` with its outcome note, and `log.md` has its entry.

For a chunked run, run in order, and do **not** proceed past a failure:

1. **Typecheck** the whole workspace (the repo's typecheck cmd, e.g. `npm run typecheck`).
2. **Build** every package that emits artifacts dependents consume (a downstream
   wave often resolves a dependency from its built `dist/`, not source).
3. **Tests** for the packages touched this wave — and confirm prior waves still pass.
4. **Tracked, not just on-disk** (the silent-ignore check): `git status --porcelain`
   must list the expected new files, and `git check-ignore <new-source-dir>` must be
   empty for any new source directory. A chunk can build and test green entirely from
   files git is **ignoring** (e.g. an over-broad `store/` rule that also hides
   `src/store/`); this step catches that before it ships as "done".

On failure: fix in place — re-dispatch the owning chunk with the specific error —
before the next wave. Never let unverified breakage flow into a dependent wave; that
cascade is the whole reason this gate exists.
