---
name: plan-split-dispatch
description: Implementation orchestrator for any repo. Splits a coding task into independent chunks and gives each to a fresh subagent, hard ones on opus and easy ones on sonnet. Use when the user says "split this into chunks", "implement with subagents", "plan with opus and do the easy parts on sonnet", "route by difficulty", "be the master orchestrator", "/plan-split-dispatch", or asks for a multi-step coding task that decomposes into several independent pieces. Not for one- or two-file changes (edit those inline) or for a set of written briefs (brief-run).
---

# Plan, Split, Dispatch — model-routed subagent implementation

You (the controller) stay in this session on **opus**. Your job is **not** to
write the code: it is to **plan, split, classify, dispatch, and integrate**.
Subagents do the edits. Dispatch **one fresh subagent per chunk**, and curate
exactly the context each needs: they never inherit your conversation history.
That is what makes the run cheap and failure-resistant.

Dispatch the library's **`brief-builder`** agent when it is installed, else the
built-in `general-purpose` agent with the run's common rules file, with an explicit
`model` per chunk either way. `brief-builder` is installed at user level by
`scripts/install-agents.mjs`; the plugin does not register it.

**Front door.** This is the generic implement target of `orchestrate`, which
passes the brief and the matched rows of the project's **READ / SKIP / SKILLS**
table from `corpus/routing.md`, with its `Branching` and `Worktrees` lines. Use
them to fill each chunk's `Read` / `Skip` / `Skills`. Invoked directly, read
`corpus/routing.md` yourself if it exists.

Templates (the chunk block, the plan, the dispatch prompt, the delivery, the ledger)
are in [`references/templates.md`](references/templates.md). The finder fan-out and
the verify passes are in [`references/review-and-verify.md`](references/review-and-verify.md).
The configuration and the failure modes are in
[`references/configuration.md`](references/configuration.md).

## When to use, and when not to

- **Use** it for **≥3 independent chunks**, several of them mechanical.
- A set of pre-written briefs is a run of its own: **`brief-run`** has its queue, the
  agent cap in full, the gate on each brief and the wrap-up.
- **Do not** use it for a one- or two-chunk task or a single-file edit: do it
  inline. The plan, classify and context-curation overhead costs more than the work.
  This is the commonest misfire.
- One indivisible hard problem: inline on opus. Pure review: a review skill.
  Research only: the `Explore` agent.

## The steps, in order

1. **Plan** (inline). A numbered list of self-contained chunks: Files, Goal,
   Acceptance, Read, Skip, Skills, Tests, Constraints, Depends on. Two chunks
   with no dependency and disjoint files are **parallel-safe**.
2. **Classify.** Tag each chunk:
   - **Senior (opus):** security, auth, access control, secrets, crypto; schema or
     data migrations and anything that mutates persisted state irreversibly;
     concurrency and transaction boundaries; cross-module contracts and public API
     surface; new design whose acceptance has gaps; refactors across module
     boundaries.
   - **Junior (sonnet):** a single-file edit with clear acceptance; a call, query
     or component that follows an existing pattern; tests for existing logic;
     copy and i18n; formatting, lint fixes, dead code; type propagation.
   - **The reference-pattern rule, the biggest cost lever:** the chunk that
     FIRST establishes a pattern, contract or subsystem is senior; later chunks
     that copy that in-repo reference are junior, even when they look large. A
     healthy plan is mostly junior with a few senior chunks.
   - **When in doubt, senior, but only for genuine risk** (security, data,
     concurrency, novel design). A borderline pattern-copy starts as junior;
     escalate-on-block (step 5) is the safety valve.
3. **Confirm with the user (MANDATORY).** Show the plan: goal, tagged chunks with
   one line on why each tier, parallel-safe groups, estimated dispatches. Wait for
   `yes`, `re-classify` or `re-scope`. Dispatch nothing before the reply.
4. **Dispatch**, per chunk, in dependency order. Send a parallel-safe group as
   multiple `Agent` calls **in one message**, never past the **agent cap** (3 at once, or
   the number the user set): count the running agents first. `model: opus` for senior, `sonnet` for
   junior. A first dispatch on opus names the step 2 criterion it meets; with
   none, dispatch sonnet (escalations, fixes and finders: steps 5 and 7). Fill the prompt template from the chunk and curated context. Every
   dispatch asks for a Status (DONE, DONE_WITH_CONCERNS, BLOCKED, NEEDS_CONTEXT),
   files changed, tests, concerns or blocker, and a **Handoff for dependents** (the
   exact signatures, paths and data shapes downstream work consumes) and a
   **Noticed, not touched** list. Every prompt carries the **Scope discipline**
   block from the templates: each changed line traces to the chunk. Subagents do
   not commit, push or open a PR. A junior prompt carries a line telling it to
   STOP with BLOCKED rather than stretch into a senior area. `Skip` is advisory
   scoping, not a licence: if a Skip area is load-bearing, report BLOCKED. A
   `brief-builder` is for brief-backed runs; for a fresh chunked task its body
   leaves commits and board moves to you, and step 8's "don't commit unless
   asked" still holds.
5. **Handle status.** DONE: proceed. DONE_WITH_CONCERNS: fix first if it affects
   correctness, else note it. NEEDS_CONTEXT: supply it and re-dispatch. BLOCKED:
   a context gap, provide it; a junior out of depth, re-dispatch as **senior**
   (the rule working, not a failure); a wrong plan, escalate to the user; **two
   failed attempts, escalate, never a third loop**. **Never** re-dispatch with the
   same prompt: something must change between attempts.
6. **Run straight through.** After step 3, execute the whole plan without checking
   in between chunks. Valid stops: an unresolvable BLOCKED, a genuinely blocking
   ambiguity, all chunks done. Send **one
   status line at every dispatch and every hand-back** (what finished, what runs,
   what is next), and one when a wait has nothing new. Never echo a subagent's diff or re-narrate the plan.
7. **Review gate (mandatory for any multi-file run).** Review the cumulative diff.
   For a substantial build dispatch 2–3 focused finders in parallel, scoped by
   area or risk, each returning `{file, line, quote, summary, failure_scenario}`
   (`quote` is the line copied exactly) plus what it checked and what it didn't. Every
   finder runs on **opus**: review is never routed down. Check each quote with
   `grep -nF` before acting on its finding; a miss, the coverage and the tree
   snapshot are in the reference.
   The gate also checks **scope** (a file outside the chunk's declared files is
   a finding unless the hand-back justifies it) and **proportion** (a diff much
   larger than the plan's estimate gets a second look). Reviewers report gaps
   against the brief and correctness, never style, and run read-only (`Read, Grep,
   Glob`, Bash for the checks). Each review comment is classified correct,
   unclear, wrong or out of scope; the rules are in `references/review-and-verify.md`.
   File each "Noticed, not touched" item as a corpus todo, not a fix.
   Consolidate and dedup yourself, then dispatch **one fix agent whose tier follows
   the fix**, re-verify, and stop. Skip only a 1–2 file, one-chunk run, and say so. Done when the delivery names each review run and its verdict, or why
   the gate was skipped. **The fix loop is bounded and escalates:** rounds 1–3 the fix tier
   follows the fix, with the gates re-verified after each; rounds 4–5 escalate one
   tier above the original implementer; **past round 5, stop** and report
   `needs-discussion`: the chunk was mis-specified. Only **Critical** and
   **Important** findings gate the run; log the rest as known-and-accepted, and
   make no unrequested "while I was in there" fix.
8. **Deliver** with the shape in the templates: chunks, files, review verdict, fix
   rounds, accepted-not-fixed, suggested next, and the ruling ledger. Do not
   commit, push or open a PR unless the user asked.

## The verify gate: the iron law

A subagent's "tests pass" is **not** sufficient. Verify from the controller, against
the integrated tree, between parallel-safe groups and before final delivery.

> **No completion claim without fresh verification evidence.** If you have not run
> the command *in this turn*, you cannot say it passes: not "should pass", not
> "passed earlier", not "the agent said it passes". Name the command that proves it,
> run it in full, read the exit code and the failure count, then claim it, **with**
> the evidence. A green claim on stale evidence is the most expensive thing in a
> long run, because every later chunk is built on it.

Typecheck the workspace, build every package dependents consume, run the touched
packages' tests, and check the new files are **tracked, not ignored** (`git status
--porcelain`, and `git check-ignore` empty for a new source directory). Do not
proceed past a failure: re-dispatch the owning chunk with the specific error before
the next group. The passes in full: `references/review-and-verify.md`.

## The ruling ledger (survives compaction)

A long run outlives its context, and the *decisions* are lost first. **Append one
line to a running ledger every time you decide something a future controller would
otherwise have to guess at**: why a chunk was split, why a finding was rejected, why
a chunk was re-dispatched, why a gate failed. Keep it in the working notes, and
**restate it in the step 8 delivery**. For a brief-backed run, fold the durable
rulings into `log.md` at closeout via `corpus-flow` §4. Rulings are decisions, not
narration: do not log "started chunk 4." An example is in the templates.

## Configuration, at a glance

Routing: junior sonnet, senior opus, controller and review opus; bias to the
cheapest tier that can do the chunk. Parallel dispatch only over disjoint files, with
file lanes first and a worktree only where `routing.md` says `Worktrees: yes`. At
most two retries per chunk.

Heavy checks (full suites, benchmarks, long end-to-end runs) stay out unless the user
allows them. The full text and the failure modes are in
[`references/configuration.md`](references/configuration.md).
