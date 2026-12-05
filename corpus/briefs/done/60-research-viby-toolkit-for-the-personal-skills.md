# Task 60: research viby-toolkit for ideas the personal skills can borrow

**Depends on:** none.

**Builder:** opus. Reading another Claude Code plugin in full, a judgement of what transfers, and follow-up briefs
written to the bar. Needs web access (the GitHub API or a clone).

**Before you start:** run `brief-board guide`.

## Context

On 2026-12-03 the owner wrote: "Add a brief to take a look into https://github.com/CrySteRz/viby-toolkit and maybe we
can borrow some ideas for our personal skills".

viby-toolkit is a Claude Code plugin in one public GitHub repository, read for this brief at commit `15362dba75a0`
(2026-11-26). It is small (two stars) and has **no licence file** (the repository API returns no licence). At that
commit it holds:

- 31 skills under `plugins/viby-toolkit/`: brainstorm, plan, orchestrate, review, verify, test, debug, incident,
  explore, refactor, migrate, schema, api, release, deps, secure, perf, observe, ui, kpi, analytics, docs, study,
  evaluate, adopt, learn, brain, handoff, worktrees, extend and principles. Several ship a checker script that the skill
  runs (`check-plan`, `check-diff-hygiene`, `scan-test-quality`, `check-skill-safety`, `measure-read-cost`,
  `check-memory`, `check-skills`, `check-hooks`, `check-agents`, `check-study` and others).
- Two commands (`ship`, which runs the pipeline end to end, and `browser`) and a browser MCP tool that drives the
  user's own browser through an extension and a native host.
- `tests/routing` and `evals/routing` (does the right skill fire for a prompt), `tests/outcome` (fixture tasks with a
  known answer), and `docs/decisions`, `docs/studies`, `docs/research`, `docs/reviews`, `docs/provenance.md`.
- `.github/workflows` and an `install.sh`.

The library already has pieces in most of those places: skills such as `grill-me`, `plan-split-dispatch`,
`orchestrate`, `diagnose`, `improve`, `security-audit`, `stocktake`, `readme-docs`, `ui-test-plans`, `corpus-flow`,
`house-style` and `code-structure`; the agents (the design team here, brief-builder, brief-auditor, screen-capturer and
owner-steps from `agent-sources/`); the hooks (`stop-check`, `agent-guard`, the formatter); `scripts/check-skills.mjs`
and `scripts/verify-brief.mjs`; and `evals/triggering` and `evals/injection`. The last outside-sources research is
[skill-sources-2026-11-20.md](../../wiki/skill-sources-2026-11-20.md), and its verdict outcomes come from
[decisions.md](../../wiki/decisions.md) ("Adopt ideas, copy no text, when a source is not vendored").

## Decisions

All settled. None of them is open.

- **Research only in this task.** No change to `skills/`, `agents/`, `agent-sources/`, `hooks/`, `scripts/`,
  `evals/`, `commands/` or `house-style/`. Each change the research recommends becomes its own brief in `briefs/todo/`
  with a board ticket and no open question, so the owner sees each change before it ships.
- **Ideas only, no text or code.** With no licence the repository can't be vendored or quoted at length. The page says
  what an idea does, why it works and where it would sit in the library, in the library's own words; follow-up briefs
  do the same. Short quotes of a skill's name or a checker's name are fine.
- **Read at the pinned commit, run nothing.** Read through the GitHub API or a shallow clone into your scratch folder
  (`<scratchpad>/my-personal-skills-60/`), pinned to `15362dba75a0`. Don't run `install.sh`, its checkers, its tests,
  its browser host or its extension, and don't install the plugin: reading is enough to judge an idea. If the head has
  moved on, note the new commit and what changed, and judge the pinned one.
- **Every viby-toolkit piece gets a line.** A table maps each of its skills, commands, checkers and test suites to the
  library's nearest piece, or to "none". Then 8 to 15 ideas are judged in full, picked for what the library lacks or
  does worse, each with its cost, its fit, its conflicts with the estate's rules, its first use in the estate and a
  verdict: adopt the idea (with the follow-up brief's number) or no.
- **The estate's rules hold.** No CI or GitHub automation (its workflows are out), no worktrees or branches (one
  builder per repo, on main), no new toolchain unless the idea needs it and the page says why. The owner's standing
  preferences (familiar UI, restrained palettes, small briefs one at a time, cap of three agents) are in the grilling
  pages the library keeps; an idea that contradicts one is judged no and the page says which.
- **Overlap is judged, not merged.** Where a viby-toolkit skill and a library skill cover the same work (its `debug`
  and `diagnose`, its `brainstorm` and `grill-me`, its `secure` and `security-audit`, its `extend` and
  `check-skills.mjs`), the page names what each does better. The follow-up brief changes the library's skill; it
  never adds a second skill for the same job.

## Files you OWN

- `corpus/wiki/viby-toolkit-2026-12.md` (new): the map table, the judged ideas, the verdicts.
- `corpus/wiki/viby-toolkit-2026-12-sources.md` (new, if the evidence doesn't fit on the first page): the files read,
  per idea.
- New follow-up briefs in `corpus/briefs/todo/` at the next free numbers, and their tickets.
- `corpus/log.md`, `corpus/wiki/status.md` (if it keeps a line for research), `corpus/index.md` (regenerated).

## Files you must NOT touch

- Everything outside `corpus/`.
- Other repos (read none; this is about the library).

## Steps

1. `brief-board show 60`, read its comments, start it.
2. Read the repository at the pinned commit: the README, each skill's `SKILL.md` and the checker it names, the
   commands, `tests/` and `evals/`, `docs/decisions` and `docs/provenance.md`. Skim `docs/studies` and
   `docs/research` for measurements that back an idea.
3. Read the library's matching pieces (the skills, agents, hooks, scripts and evals named in Context) to judge each
   overlap against what the library has today, not against its README.
4. Write the map table, then the judged ideas, then the verdicts.
5. Write one brief per adopted idea, to this repo's bar (Decisions with none open, Files you OWN, Acceptance), and
   create its ticket.
6. `bash corpus/lint.sh --index`, then `bash corpus/lint.sh`.

## Acceptance

- [ ] `corpus/wiki/viby-toolkit-2026-12.md` exists, names the commit it read, maps every viby-toolkit skill, command,
      checker and test suite to a library piece or "none", and holds 8 to 15 judged ideas, each with its source files
      and a verdict.
- [ ] No text or code from viby-toolkit is copied into the library beyond skill and checker names.
- [ ] Every adopted idea is a brief in `briefs/todo/` with a ticket; none has an open question, and none adds a skill
      that duplicates one the library has.
- [ ] `bash corpus/lint.sh` exits 0. End move `done`.

## Owner steps

- Read the page and pick which follow-up briefs to run.

## Owner decisions

- Asked 2026-12-03 (owner): "Add a brief to take a look into https://github.com/CrySteRz/viby-toolkit and maybe we can
  borrow some ideas for our personal skills".
- Controller's calls (2026-12-03): research split from the skill changes; ideas only, since the repository has no
  licence; read at a pinned commit and run none of its code.

## Outcome (2026-12-04, research only, no version change)

- The page: [viby-toolkit-2026-12.md](../../wiki/viby-toolkit-2026-12.md), read at `15362dba75a0` from a scratch
  clone, nothing run. Every skill, command, MCP tool, agent, hook, checker and test suite is mapped to the library's
  nearest piece or "none". 14 ideas are judged with cost, fit, estate conflicts, first use, source and verdict; the
  overlaps (`diagnose`/`debug`, `grill-me`/`brainstorm`, `security-audit`/`secure`, `check-skills.mjs` and stocktake
  against `extend`, `verify-brief` against `verify`) say what each side does better. Files read per idea, what was
  not read, the figures the source cites and the moved head: [viby-toolkit-2026-12-sources.md](../../wiki/viby-toolkit-2026-12-sources.md).
- Six ideas adopted, each a brief with a ticket and no open question, none adding a skill:
  [61](../done/61-the-corpus-lint-checks-the-version-lines-agree.md) the version lines agree,
  [62](../done/62-verify-brief-checks-the-test-net-and-builders-never-weaken-a-check.md) the test net and the
  never-weaken rule, [63](../todo/63-review-findings-quote-their-line-and-say-what-was-not-checked.md) review
  findings quote their line, [64](../todo/64-stocktake-counts-the-whole-skill-listing-against-its-budget.md) the
  listing budget, [65](../todo/65-vendoring-checks-for-hidden-characters-and-encoded-blobs.md) hidden text in
  vendored files, [66](../todo/66-diagnose-restores-service-before-the-root-cause.md) live breakage in `diagnose`.
  The other eight are judged no (one builder per repo, the cap of three agents, privacy, or the library already
  stronger); outcome tests wait for the first recorded eval run.
- Not read: the source's `CHANGELOG.md`, `docs/plans`, most decisions, reviews and studies past their titles, four
  agent bodies, its Rust past each checker's header, its installer, launcher and browser extension. The head had
  moved to `3bd9c6dd6a8d` (v3.5.0); judged at the pin.
- No text or code copied: the pages and briefs describe ideas in the library's words; names of skills and checkers
  only. Figures the source cites (a paper on test shortcuts, its routing runs) are labelled unverified and no brief
  rests on them.
- Commits: f55f44a (the pages), 69d93f0 (briefs 61-66), 40d2747 (fixes), and this closeout. Checks:
  `bash corpus/lint.sh` exits 0. Owner steps: pick which of 61-66 to run; 62 and 63 change `plan-split-dispatch`, so
  their builds carry the paid evals, and 62 the `install-agents.mjs` re-run.
