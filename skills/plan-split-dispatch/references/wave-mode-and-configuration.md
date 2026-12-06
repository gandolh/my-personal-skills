# Wave mode, configuration and failure modes, in full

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

## Backlog / wave mode

Use this when the unit of work is a **set of pre-written briefs** with dependencies
between them (e.g. `corpus/briefs/todo/*`), not chunks of one fresh task. The briefs
already are the chunks; your job is to order, dispatch, verify, and integrate them.

**Only `corpus/briefs/todo/` is the backlog.** A brief in `corpus/briefs/blocked/` waits on
an outside condition (its `**Blocked by:**` line) and is in no wave. A brief that depends on
a blocked brief goes in no wave either: report it with that condition. Never move a file out
of `blocked/` without the owner (`corpus-flow` §2b).

1. **Build the dependency DAG.** Read each brief's *depends-on*, *Files you OWN*, and
   *Files you must NOT touch*. An edge = brief B consumes a file or contract brief A
   owns. (If briefs don't declare ownership, infer it — and prefer adding it.)
2. **Group into waves.** A wave = every brief whose dependencies are all already done.
   Two briefs are **parallel-safe in the same wave iff their OWN sets are disjoint** —
   this, not worktrees, is the cheap parallelism lever (see Configuration → Parallel
   dispatch). Dispatch a wave as multiple `Agent` calls in **one** message. The
   `brief-builder` commits and stops on a dirty tree, so with it two briefs of one
   repo run one after the other even inside a wave: the wave runs at once across
   repos, or with subagents that leave the commit to you.
3. **Carry contracts forward.** Harvest each completed brief's **Handoff for dependents**
   and paste the relevant pieces into the prompts of briefs that depend on it. Dependent
   briefs are only as accurate as the contracts you thread in — don't make them re-derive
   an interface a prior brief already pinned down.
3b. **Split a long brief at its steps.** Before dispatch, split a brief you expect to pass
   about 100 builder calls (several packages, or an in-browser walk) into two or three parts
   at its own steps, each a dispatch of its own with a prompt that says "part N of M" and
   names the steps. The walk goes in a part of its own, last, with the end move and the
   closeout; earlier parts make no end move. Each call re-reads the run's whole context, so
   past about 100 calls a call costs about twice what it did (brief 42's trial: one 196-call
   run read 38.5M cached tokens, split runs 40k to 91k a call). A fresh part re-reads before
   its first edit (6 to 9 calls in the trial), so don't split a brief that must read a large
   codebase before it can edit unless it is also long. Hand each part the last one's note.
3c. **Batch small briefs of one shape.** Several small briefs in one repo with the same
   shape (the same rule added to each app, one rename across packages) go to one builder
   in one dispatch, built one after the other, each with its own commits, end move and
   closeout. Every dispatch re-reads the repo and the prompt files; a batch pays that once.
   Batch only briefs that are each expected well under the split size in 3b.
4. **Verify gate + checkpoint between waves.** After each wave, run the **Verify gate**.
   Then, if the user asked for per-brief / per-wave commits, commit each completed brief
   separately where `routing.md`'s `Branching` line says (absent: on the current
   branch, never a protected branch without asking). Only then
   dispatch the next wave. Present a one-line wave plan up front so the user sees the
   shape (`01 → 02‖08 → 03 → 04‖06 → 05 → 07`).
5. **Standing authorization.** If the user pre-authorized the whole build ("build all the
   briefs", "be the master orchestrator", "just go"), present the wave plan **once** and
   execute through it — don't re-gate every wave. Reserve the Step-3 confirm gate for
   genuinely ambiguous scope. Closeout (move briefs to done, log, fold findings —
   including any deviations/discovered-gaps the agents reported — into the wiki) is the
   controller's, via `corpus-flow` §4.

6. **Pause & checkpoint on demand (quota / session boundary).** If the user says they are
   near a quota/usage limit or asks to pause, **stop at the next wave boundary** (never
   mid-wave with subagents in flight) and write a durable resume point to the corpus before
   ending: which waves/briefs are **done** (with their Handoff-for-dependents contracts),
   which are **in-flight or next**, the current branch + last commit, and any open decisions.
   Put it at `corpus/log.md` (or a `corpus/resume-<date>.md` brief) so a **fresh session can
   pick up cold** without re-deriving state. When the run leaves deploys for the owner,
   dispatch `owner-steps` (read only) for the deploy list (one ordered checklist per
   stack, each phase checked against the paths its tickets changed), and put its list
   in the resume point. Do the same at the end of a session. Confirm what was written and stop — do not start
   another wave. This is a first-class action, not a failure mode.
   The resume point follows `corpus-flow`'s shape (`references/workflow-steps.md`, §4):
   dated from the clock with "claims below may have moved on", the working tree
   (`git status --short` in each repo touched) and each check command with its result.
   Before you send the pause message, read only its first and last line: together they
   must say what just happened and what the owner does next. If not, rewrite it.

Each brief is dispatched with the Step-4 template and must return a **Handoff for
dependents** section.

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
- **Agent cap**: the most agents running at once, builders and finders together.
  The user sets it, and the default is **3**. The default is a guess for one
  laptop: the owner moved the cap between 1 and 10 in one week, by the machine's
  load.
  1. Count the running agents before every dispatch. A resume of a paused agent
     (a `SendMessage` continuation) counts as a dispatch.
  2. When the user states a cap, it replaces the default for the rest of the run.
     Write it into the ruling ledger, so it survives compaction.
  3. When the cap goes down, let the running agents finish and start none until
     the count is under the new cap. Never stop a running agent to meet it.
  4. A parallel-safe group larger than the cap goes out in several messages.
- **One committing agent per checkout**: an agent that commits (the
  `brief-builder`, in a brief-backed run) runs one per repo at a time, because it
  stops on a dirty tree. Parallel chunks inside one repo are for subagents that do
  not commit, which is every subagent of a fresh chunked task (step 4). In a run
  across several repos, parallelism comes from the repos.
- **Heavy checks stay out by default**: a chunk runs typecheck, lint and the tests
  for the code it changed. Full cross-workspace suites, benchmarks, repeated timing
  runs, long end-to-end runs and full-site crawls wait for the user's word, and
  never two at once. A brief whose acceptance needs one closes on the rest, and
  its outcome says what was skipped. Don't give a slow test a time budget; skip it.
  A builder runs the fast check and the touched tests after each step and the full
  gate once, after its last code change; the controller's verify gate is unchanged.
- **Status lines**: one line at every dispatch and every hand-back, in plain
  words: what finished, what is running, what is next. During a long wait with
  nothing new, say what the run is waiting for. A quiet run reads as a stuck one.
- **Run notes**: keep what a resume needs (the common rules file, the ruling
  ledger, fixture sources, walk plans) in the repo or the run's own folder, and
  commit it. A session scratch folder does not survive a restart.
- **Max retry per chunk**: 2. After two failures, escalate.

## Failure modes

- **Invoked on a 1–2 chunk task** → the orchestration tax loses tokens. Decline
  and edit inline instead; this skill is for ≥3 independent chunks.
- **Junior BLOCKED on a senior-only area** → re-classify, re-dispatch as senior.
  Signal, not failure.
- **Senior BLOCKED on a design call** → escalate to user; don't invent the design.
- **Two parallel juniors edit the same file** → controller bug; sequence them, or
  use worktree isolation where `routing.md` allows it.
- **More agents running than the cap** → controller bug: the count before the
  dispatch was skipped. Start nothing new until the count is back under it.
