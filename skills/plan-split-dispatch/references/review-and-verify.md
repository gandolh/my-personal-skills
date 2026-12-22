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

This fan-out is for a fresh chunked task. A set of written briefs has its own gate, in
`brief-run`'s `references/the-gate.md`.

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

Run in order, and do **not** proceed past a failure:

1. **Typecheck** the whole workspace (the repo's typecheck cmd, e.g. `npm run typecheck`).
2. **Build** every package that emits artifacts dependents consume (a downstream
   chunk often resolves a dependency from its built `dist/`, not source).
3. **Tests** for the packages touched by this group — and confirm earlier groups still pass.
4. **Tracked, not just on-disk** (the silent-ignore check): `git status --porcelain`
   must list the expected new files, and `git check-ignore <new-source-dir>` must be
   empty for any new source directory. A chunk can build and test green entirely from
   files git is **ignoring** (e.g. an over-broad `store/` rule that also hides
   `src/store/`); this step catches that before it ships as "done".

On failure: fix in place — re-dispatch the owning chunk with the specific error —
before the next group. Never let unverified breakage flow into a dependent chunk; that
cascade is the whole reason this gate exists.
