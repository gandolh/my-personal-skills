# Task 93: A read-only agent that finds faults in code

**Depends on:** 84 (it closes the holes in the read-only hook).

**Builder:** Sonnet: an agent file from rules that exist, and one step of a skill.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 from [a read of the session transcripts](../../wiki/transcript-review-2026-12-22.md), which says how each
number was counted. Line numbers are from that day.

## Context

`improve` and the sweeps over several repos send agents to look for faults. 58 of those runs since 2026-11-13 were
generic agents. They hold every tool, so "read only" is a request in the prompt. Each prompt brings the rules again,
about 2,400 characters, and the agent starts with about 15,000 tokens more than a typed one.

`improve` also says that finders run on Sonnet. The owner chose on 2026-11-17 that review runs on Opus, and
`plan-split-dispatch` was changed then. `improve` was not.

## Decisions

All settled. None is open.

- **`agent-sources/code-finder.md`,** on Opus, with Read, Grep, Glob and Bash, behind the guard's `audit` mode. No new
  mode. What needs a run to settle comes back as "unsettled: run this".
- **It carries the rules,** in this order: read the decisions, status and open briefs first, since what they settle isn't
  a finding; what to skip; the shape of a finding (place, the quoted lines, the input that breaks it and what goes wrong,
  what was read that could disprove it, the smallest fix, size, confidence); when to drop one itself; at most 6 per repo;
  what wasn't read.
- **The caller gives** the repo, the lenses, and what else to leave out. The lenses' definitions stay in `improve`.
- **`improve` step 2 sends it,** and says Opus. Without the agent installed it uses a generic one with the same rules.
- **At most three at once,** and never more than the run's cap.
- **The vetting stays with the controller:** it reads every cited line again.

## Files you OWN

- `agent-sources/code-finder.md`, `scripts/install-agents.mjs` (the list), `scripts/install-agents.test.mjs`
- `skills/improve/SKILL.md` (step 2), `README.md` (the agents table), `scripts/inventory-text.test.mjs` if it lists
  agents

## Files you must NOT touch

- `hooks/agent-guard.mjs`, `agents/`, the description of `improve`

## What to do

1. Write the agent. The session gives you the rules file of the last sweep; keep what holds for any repo.
2. Change step 2 and the model line. Say in one clause why it is Opus.
3. Run the finder on this repo's `scripts/` with the correctness lens.

## Acceptance

- [ ] The trial's findings are in the outcome note, each marked true or false after reading the code. Its transcript has
      no write and no blocked command it needed.
- [x] The agent file is under 5 KB.
- [x] `npm run check` exits 0.

## Owner steps

- The paid evals before the release, shared with 92. After the update, `node scripts/install-agents.mjs`.

## Outcome (2026-12-22)

`code-finder` is in the library, v0.102.0. The commit's subject ends in `(brief 93)`.

- **The agent** is 3.4 KB, Opus, behind the guard's `audit` mode. Its rules are those of the last sweep, without what
  held only for that run. It runs no code at all, so a single test file is "unsettled: run this" too.
- **Lockfiles** are skipped unless a lens is about dependencies, because `improve` has that lens.
- **`improve` step 2** sends it, with the fallback for a machine without it, and its finders are Opus, because finding a
  fault is review. The routing table lost its "one highest-risk finder" row.
- **A test** runs the installed hook: a read passes, an edit, a redirect and a commit are refused.

**Not done: the trial on `scripts/`, the controller's.** The first acceptance line stays open. A builder can't start
agents.

**Also in the release,** in the commit before: the three repairs of the log's "The gate and the stop hook read what is
there".
