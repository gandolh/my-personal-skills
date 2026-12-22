# Configuration and failure modes, in full

Moved out of `SKILL.md` verbatim.

## Why it pays off, and when it does not

This skill is a **router that puts cheap tokens on cheap work**, not a universal
saver. Be honest about the trade-off:

- **Wins** when ≥3 independent chunks exist and several are mechanical: sonnet on
  the easy chunks is far cheaper than opus, and the controller's context stays
  small (the conversation isn't reprocessed every turn; each subagent gets only
  curated context).
- **Loses** on small tasks: planning + classification + context curation is real
  overhead that dominates 1–2 chunk work.
- **Backfires** if you undersize: sonnet stalls on a hard chunk → `BLOCKED` →
  re-dispatch on opus = *more* tokens than just using opus once. Hence the
  **when in doubt → senior** rule below.

## Configuration

- **Default model routing**: junior = Sonnet, senior = opus, controller = opus.
  **Bias to the cheapest tier that can do the chunk** — opus is the
  exception (novel/risky/security/data), not the default. Current-generation Sonnet is a
  strong *executor* — reliable on well-specified, well-gated chunks **including medium-hard
  ones** (not just mechanical copies), so **bias borderline chunks → junior** rather than
  reflexively senioring them. Review finders run on opus (Step 7). **Keep opus in the
  controller/verify seat — do NOT promote Sonnet to it**: the controller's value is planning
  the grounded briefs the executors succeed *inside*, plus being a *stronger second opinion*
  at verify time and making the expensive-if-wrong calls (design/contract decisions,
  real-bug-vs-stale-test adjudication). Hard objective gates (tests, determinism/
  byte-identity checks) are the net that makes routing risky chunks down safe. Keep the
  controller's own turns lean (don't echo subagent diffs) so the one unavoidable opus seat
  stays cheap. Override per-chunk when the user asks ("do all of these on sonnet to save
  cost" / "promote chunk 3 to opus").
- **Opus names its reason, and there are two tiers**: the first dispatch of a chunk
  or a brief goes on opus only when it states the senior criterion it meets
  (`SKILL.md`, step 2), in the plan line and in the prompt. With none, it goes out on
  sonnet. The rule is for first dispatches: a chunk escalated after BLOCKED (step 5),
  a fix agent on a subtle bug and a review finder (step 7) run on opus by their own
  rules. Measured on the owner's runs from 2026-10-19 to
  2026-11-17: 33 of 84 opus builds met no listed criterion and wrote 3.26M output
  tokens, while sonnet handed back BLOCKED 3 times in 155. There is no tier below
  junior. A haiku tier for find-and-replace existed until v0.60.0; no chunk was ever
  classed into it, and the work it described came to about 0.12M tokens in that month.
- **Parallel dispatch**: only within a parallel-safe group, and only for chunks
  that edit disjoint files. Never run two implementers against the same file in
  parallel.
- **File lanes** (preferred over worktree when feasible): when two parallel chunks
  would *otherwise* both touch a shared hub file (a central `main.ts`, a barrel, a
  router), split the work so each owns a disjoint set of files and state the lane
  **explicitly in each chunk prompt** ("you may edit ONLY X/Y; chunk N owns Z — do not
  touch it; if you can't avoid Z, report BLOCKED"). This keeps them genuinely
  disjoint → safe to run in one message, no worktree/merge overhead. Each chunk's
  transient typecheck errors from the other's half-done hub edits are expected; verify
  the *combined* gates after both land. Reach for worktree only when the edits can't be
  cleanly laned apart.
- **Worktree**: only where `corpus/routing.md` says `Worktrees: yes`. There, if
  chunks mutate files in parallel and could conflict, dispatch with
  `isolation: "worktree"`. Where it says `no`, sequence the chunks instead. Where
  the line is absent, ask once and write the answer into `routing.md`.
- **Branching**: follow `routing.md`'s `Branching` line. `main only`: work and
  commit on the main checkout, with no branch. `a branch per task`: if the work
  is still on the protected branch, ask the user to branch first. Absent: read the
  repo's instruction file for a branch rule, else ask once.
- **Agent cap**: 3 agents at once, builders and finders together, or the number the
  user set. How to count, and what to do when the cap moves:
  `brief-run`'s `references/sending.md`, "The agent cap".
- **Parallel chunks inside one repo** are for subagents that do not commit, which is
  every subagent of a fresh chunked task (step 4).
- **Heavy checks stay out by default**: a chunk runs typecheck, lint and the tests
  for the code it changed. Full cross-workspace suites, benchmarks, repeated timing
  runs, long end-to-end runs and full-site crawls wait for the user's word, and
  never two at once. Don't give a slow test a time budget; skip it.
- **Status lines**: one line at every dispatch and every hand-back, in plain
  words: what finished, what is running, what is next. During a long wait with
  nothing new, say what the run is waiting for. A quiet run reads as a stuck one.
- **Max retry per chunk**: 2. After two failures, escalate.

## Failure modes

- **Invoked on a 1–2 chunk task** → the orchestration tax loses tokens. Decline
  and edit inline instead; this skill is for ≥3 independent chunks.
- **Junior BLOCKED on a senior-only area** → re-classify, re-dispatch as senior.
  Signal, not failure.
- **Senior BLOCKED on a design call** → escalate to user; don't invent the design.
- **Two parallel juniors edit the same file** → controller bug; sequence them, or
  use worktree isolation where `routing.md` allows it.
