# The gate on a built brief, in full

Moved out of `plan-split-dispatch`'s verify gate. The rules that gate a run are in
`SKILL.md`, "3. Take back".

> **No completion claim without fresh verification evidence.** If you have not run the
> command *in this turn*, you cannot say it passes. Every later brief is built on this one.

The review gate of a brief is `brief-auditor` when `ship-brief` says it is due, plus the
built-in `/security-review` on briefs flagged auth, tokens, cookies or personal data. The
finder fan-out is for a fresh chunked task. What blocks and what doesn't, and the fix loop,
are the same for both: `plan-split-dispatch`'s `references/review-and-verify.md`, from
"What blocks".

Three passes, in this order:

- **`ship-brief`** (`node ${CLAUDE_PLUGIN_ROOT}/scripts/ship-brief.mjs <repo> <base>`): runs
  `verify-brief`, fetches and stops on a branch that is behind, scans every outgoing commit
  for machine paths and secrets (`--reviewed <n>` lets the n hits you read through), and
  says whether the auditor is due, for every commit the push would take: a reason from a
  commit older than `<base>`, such as one held for the auditor earlier, is named with its short
  hash (a merge there is read against its first parent). It pushes only with `--push`, which you pass when
  the user asked for a push.

  `verify-brief` is the repo's check gate, the house-style sync check, `format:check`, a
  clean tree, no tracked `node_modules` or `.env`, the added lines against machine paths and
  the words in `VERIFY_BRIEF_DENY`, `--untouched <glob>` paths, the test net, and `npm audit`
  high and above, once for each tracked `package-lock.json` outside `node_modules` and
  `fixtures`. A `--untouched` pattern also covers everything below what it matches, `*` stays
  within one level, and a brace is refused: pass two patterns. A test file on the repo's known-flaky list is re-run alone.
  The **test net** fails on a deleted test file, fewer test cases or assertions, a new skip
  or a new early `process.exit(0)`. A loss the brief asks for is your ruling, made from
  the builder's report.
  The **gate scan** catches the softer moves, as a `note` line that never fails the run (the
  full list is in `gate-scan.log`). In code files: a new suppression pragma, an empty
  `catch`, a placeholder or test-environment sniffing. In
  test files: a looser assertion or a raised timeout. Then a snapshot changed without its
  test, a brief's Acceptance edited, and a gate that ran zero tests. Read every hit: each is
  a question for the builder's report, not a verdict.
- **`brief-auditor`**, when `ship-brief` prints `due` and why: a risky area (sign-in, money,
  a migration, a delete, a deploy file), a test-net loss or a gate-scan hit. A light slot,
  read only, on opus: each acceptance line met, unmet or unverifiable with its evidence, plus
  the review-only rules for the brief's kind. Hand it the brief, the range, the builder's
  report and the `verify-brief` output. Its first line goes back as `--audited "<line>"`. It
  has three fields and a sentence: `pass`, `gaps` or `unsure`, then `push: ok` or `hold`, then
  `deploy: ok`, `hold` or `none`. The gate stops on a line of another shape. `push: hold` stops
  a run with `--push`; `--audit-overruled "<why>"` lets it through, and you pass that only when
  the user said so. `deploy: hold` never stops a push. The gate prints it, and it goes into the
  owner's steps.
  Where the project uses brief-board, `brief-board visit <ticket> brief-auditor` goes with the
  dispatch and `brief-board leave <ticket> brief-auditor` with the hand-back, or when you stop
  it. Skip both with no board, no ticket, or a board that already failed in this session.
- **Your own pass:** read the risky diffs (auth, tokens, personal data), look at one or
  two screenshots, and make the rulings. Check the closeout by the files, not the commit
  message: the brief is in `done/` with its outcome note, and `log.md` has its entry.
