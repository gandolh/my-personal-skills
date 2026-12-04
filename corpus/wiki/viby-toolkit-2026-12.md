---
summary: What the library can borrow from viby-toolkit (a Claude Code plugin with 31 skills and 19 checkers, no licence, read at 15362dba75a0 on 2026-12-04) - every piece mapped to the library's nearest one, 14 ideas judged with cost, fit, estate conflicts and first use, 6 adopted as briefs 61-66 (version check, test net, quote-checked review findings, listing budget, hidden text in vendored files, live breakage in diagnose), and what each side does better where they overlap.
updated: 2026-12-04
---

# viby-toolkit, read 2026-12-04

Brief 60. The owner asked on 2026-12-03 whether the library could borrow ideas from viby-toolkit, a public Claude Code
plugin. It was read at commit `15362dba75a0` (2026-11-26) from a shallow clone in a scratch folder, and none of its
code ran. It has **no licence file**, so this page and its briefs describe ideas in the library's own words and copy
no text or code ([decisions.md](decisions.md), "Adopt ideas, copy no text, when a source is not vendored"). Files
read per idea, what was not read and where the head has moved since: [the sources page](viby-toolkit-2026-12-sources.md).

## What it is

31 skills (16 name one or more of 19 checkers built into a Rust binary), eight agents, two commands, two MCP tools, a
session-start hook with opt-in stop, format and statusline hooks, Python routing and outcome tests, GitHub workflows,
an installer and a launcher, and dated decisions, studies and reviews. Much of it is doctrine for work this estate
doesn't do (product metrics, analytics SQL, public API contracts). Its strongest parts are the mechanical checks under
a skill's prose and the way it tests whether a skill fires.

## The map

Paths in the table and below are relative to `plugins/viby-toolkit/` in the source repo, unless they start with
`tests/`, `evals/` or `docs/`. A checker in brackets is one the skill runs. "Idea N" points to the judged ideas.

| viby-toolkit piece | What it is for | Nearest library piece | Verdict |
| --- | --- | --- | --- |
| skill `brainstorm` | shape an idea by questions before planning | `grill-me` | no; grill-me is stronger (overlaps) |
| skill `plan` [check-plan] | ordered tasks, each owning its files and its check | `plan-split-dispatch` steps 1-4, corpus briefs | no (idea 8) |
| skill `orchestrate` [check-diff-hygiene, check-orchestration] | research, plan, build, verify, self-review; checks diff noise and that skills fan out by default | `orchestrate` + `plan-split-dispatch` | no (ideas 8, 12) |
| skill `review` | fresh review whose findings are quoted, checked and challenged | `plan-split-dispatch` step 7, `brief-auditor`, `thermo-nuclear-review` (vendored) | idea 3, adopt |
| skill `verify` [detect-stack, stop-gate] | run the project's real checks before calling work done | `verify-brief.mjs`, `stop-check` hook, `brief-auditor` | no (idea 13); library stronger |
| skill `test` [scan-test-quality] | test design; flags tests with no assertion, skips, sleeps | house-style rule 19 (vitest lint) | part of idea 2 |
| skill `debug` | find a root cause | `diagnose` | overlap, see below |
| skill `incident` | production is broken now | none | idea 6, adopt |
| skill `explore` | orient in unfamiliar code | `codegraph` | no |
| skill `refactor` | change shape, keep behaviour | `code-structure`, `house-style` | no |
| skill `migrate` | move a codebase from one thing to another | `code-structure` (server order), `base-ui` (Tailwind method) | no |
| skill `schema` [check-migration] | database changes that deploy beside old code | none | no; no estate brief has asked |
| skill `api` [check-api-surface] | tell whether an interface change breaks callers | `code-structure` | no |
| skill `release` [check-release] | pick the version, pre-release checks | corpus/CLAUDE.md "Skill changes" | idea 1, adopt |
| skill `deps` | dependency upgrades | the estate's npm sweeps (by hand) | no |
| skill `secure` [check-skill-safety] | security pass, plus skills and plugins as a supply chain | `security-audit`, docs/vendoring.md | overlap; idea 5, adopt |
| skill `perf` | measure before optimizing | none (owner: light work needs no measurement) | no |
| skill `observe` [check-logging] | logs and metrics someone can use | none | no; monitoring is off the box |
| skill `ui` | drive the person's own browser | `ui-test-plans`, `screen-capturer` | no (idea 14) |
| skill `kpi` | define a product metric | none | no |
| skill `analytics` [check-analytics-sql] | reconcile a metric's SQL with a second source | none | no |
| skill `docs` [check-docs] | docs written for one reader | `readme-docs`, `writing-guidelines`, `unslop` | no |
| skill `study` [check-study] | outside research, protocol first, claims quoted | the corpus research briefs | no (idea 11) |
| skill `evaluate` [measure-read-cost] | adopt a tool only after measuring it on a known answer | `codegraph` (oracle first), research briefs | no (idea 11) |
| skill `adopt` [check-test-drift] | take over code: capture behaviour, then change it | `improve` | idea 2 takes the checker |
| skill `learn` | keep a lesson for later sessions | corpus-flow log and wiki | no (idea 10) |
| skill `brain` [check-memory] | audit memory for stale or unsourced entries | none in the repo | no (idea 10) |
| skill `handoff` | write the next session's starting note | corpus-flow resume entry, `session-start` hook | no |
| skill `worktrees` | parallel work in git worktrees | none, on purpose | no; one builder per repo, on main |
| skill `extend` [check-skills, check-hooks, check-agents] | add to the toolkit without hurting routing | `check-skills.mjs`, `stocktake`, docs/writing-skills.md | idea 4, adopt |
| skill `principles` [check-plan, check-skills] | the always-on working rules | `session-start` hook, builder prompts, `house-style` | no (idea 9) |
| command `ship` | the whole pipeline in one go | `orchestrate` then `plan-split-dispatch` | no |
| command `browser`, MCP `browser` | the person's browser through an extension and a native host | none (agent-browser, Playwright) | no (idea 14) |
| MCP `agentgrep` | a search tool for agents | none (grep, `codegraph`) | no; its own study found no saving |
| agents: scout, researcher, implementer, worker, reviewer, skeptic, debugger, browser | sonnet helpers for the skills | `brief-builder`, `brief-auditor`, the finders, built-in Explore | idea 2 takes one builder rule |
| hooks: session-start, stop-gate, format, statusline | contract text each session; opt-in gates | `session-start.mjs`, `stop-check.mjs`, `format-saved-file.mjs` | no (ideas 9, 13) |
| `tests/routing`, `evals/routing` | does the right skill fire, with a no-skill control | `evals/triggering` | no for now (idea 7) |
| `tests/outcome` | does the skill improve the result on known-answer tasks | none | no for now (idea 7) |
| Rust contract tests, `cargo xtask check` | the checkers' own tests and gate | `scripts/*.test.mjs`, `corpus/lint.sh` | no; same idea, no new toolchain |
| `.github/workflows`, `install.sh`, launcher | CI and setup | `install-agents.mjs`, the plugin marketplace | no; no CI in the estate |
| `docs/decisions`, `studies`, `research`, `reviews`, `provenance.md` | dated records | corpus wiki, decisions.md, ATTRIBUTION.md | no; same practice |

## The judged ideas

### 1. The version lines agree (adopt, brief 61)

- **Idea:** a skill change touches four version places; a script checks they agree. The source's release checks and
  its own gate do this for its manifests.
- **Today:** a rule in corpus/CLAUDE.md, nothing mechanical. The library's history has 5 commits where the places
  disagreed (README behind at 0.30.0 twice, marketplace a version behind three times, the last at v0.31.1).
- **Cost** one small script, its test and one lint line. **Fit** high. **Conflicts** none. **First use** the next
  skill bump.
- **Source:** `rust/crates/viby/src/checks/check_release.rs`, `rust/xtask/src/check.rs`, `skills/release/SKILL.md`.

### 2. The test net may not shrink, and a check is never weakened to pass (adopt, brief 62)

- **Idea:** compare the test files before and after a build: deleted test files, fewer test cases or assertions, new
  skips and an early successful exit all count as a lost net unless the builder says why. Its builder agents also
  carry a rule against special-casing a test to make it pass. The source cites a paper that measured less of that
  with such a rule; not checked here.
- **Today:** `verify-brief.mjs` runs the gates but would pass a build that deleted a failing test; the
  `brief-builder` prompt has no such rule; house-style rule 19 catches only a committed `.only` and a test with no
  assertion.
- **Cost** one check in an existing script, two prompt lines, one review line. **Fit** high: every brief run passes
  through verify-brief. **Conflicts** none. **First use** the next estate brief run. Limit: it counts, so it can't see
  an assertion weakened in place.
- **Source:** `rust/crates/viby/src/checks/check_test_drift.rs`, `agents/implementer.md`, `agents/worker.md`.

### 3. Review findings quote their line, and say what wasn't checked (adopt, brief 63)

- **Idea:** each finding carries the exact line it is about; the line is looked up at that file and line before anyone
  spends effort on the finding. The report ends with what was covered, a verdict and what was not checked, and the
  tree is compared before and after the reviewers to prove they changed nothing.
- **Today:** step 7's finders return file, line, summary and failure scenario; uncertain ones get an adversarial
  pass. A finder can still cite a line that isn't there, and a silent finder reads as a clean area.
- **Cost** edits to one skill's reference and its finder template. **Fit** high. **Conflicts** none; review stays on
  opus. **First use** the next substantial build.
- **Source:** `skills/review/SKILL.md` and its references, `agents/reviewer.md`, `agents/skeptic.md`.

### 4. Skill listings share one budget (adopt, brief 64)

- **Idea:** count the listing of every skill together, against the budget Claude Code gives it, and treat a one-sided
  "not for" between two skills as a routing bug: each side names the other.
- **Today:** `check-skills.mjs` checks each skill alone; stocktake judges overlap. Claude Code's docs (read
  2026-12-04) give the listing a character budget of 1% of the context window and, past it, drop descriptions of the
  least used skills first. The library's 25 model-visible skills list about 15,700 characters, some 5,800 tokens at
  stocktake's 2.7 characters a token, against 2,000 tokens on a 200k window or 10,000 on a 1M one, shared with every
  other plugin. The builder's session listed `security-audit` and `stocktake` with no description (cause inferred).
- **Cost** a total in stocktake's measure script, two rubric lines, one writing rule. **Fit** high. **Conflicts**
  none. **First use** the next stocktake.
- **Source:** `skills/extend/SKILL.md`, `skills/principles/SKILL.md`, `rust/crates/viby/src/checks/check_skills.rs`.

### 5. Hidden text in vendored files (adopt, brief 65)

- **Idea:** before vendored text reaches an agent, search it for invisible Unicode (zero-width and direction marks)
  and for long encoded blobs or decode-then-run lines, which hide instructions a reader can't see.
- **Today:** docs/vendoring.md greps for fetch-at-runtime patterns and asks the reader to read the diff; a reader
  cannot see a zero-width character.
- **Cost** two doc rules, one script check with a test, a one-time sweep. **Fit** high: the library vendors more
  each month. **Conflicts** none. **First use** the next vendor refresh.
- **Source:** `rust/crates/viby/src/checks/check_skill_safety.rs`, `skills/secure/SKILL.md`.

### 6. Live breakage: restore service before debugging, and save the evidence (adopt, brief 66)

- **Idea:** when production is broken, restore service with the most reversible step, save the evidence before that
  step destroys it, change no code on a guess, then debug from what was saved.
- **Today:** `diagnose` starts by building a loop. Nothing says what to do while users can't work.
- **Cost** one section in one skill. **Fit** good: the estate runs a VPS. **Conflicts** deploys and rollbacks are the
  owner's; the section makes them owner steps. **First use** the next outage.
- **Source:** `skills/incident/SKILL.md`, `skills/debug/SKILL.md`.

### 7. Outcome tests with a no-skill arm, and how to read a routing result (no, for now)

The source runs each task with and without the skill and reports intervals, and warns that small samples can't show a
small effect. Worth it once the library has a recorded eval run; `evals/triggering` has none yet (wiki/evals.md). The
lessons to keep for that day: a miss counts only if the no-skill control does better, and compare two descriptions in
one session. Source: `tests/outcome/README.md`, `tests/routing/README.md`.

### 8. A plan checker for disjoint file ownership (no)

It proves parallel tasks never write the same file. The estate runs one builder per repo, on main, so no two writers
share a tree. Source: `rust/crates/viby/src/checks/check_plan.rs`, `skills/plan/SKILL.md`.

### 9. An always-on session contract (no)

The session-start hook injects working rules every session (when to ask, how small a change should be, when to fan
out). Paid in every session; the builder prompts, the hooks and plan-split-dispatch's surgical-change rules (brief 20) already carry them, and fanning out
by default fights the cap of three agents. Source: `hooks/session-start.sh`, `skills/principles/SKILL.md`.

### 10. A memory audit (no)

It checks memory entries for staleness and sources. The library's memory is the corpus, which `corpus/lint.sh` already
checks; personal memory lives outside the repo. Source: `skills/brain/SKILL.md`, `rust/crates/viby/src/checks/check_memory.rs`.

### 11. A research protocol and tool evaluation (no)

Protocol-first research with quoted claims, and tool trials against a known answer. The pruned web-research skill went
unused; research briefs and `codegraph`'s oracle-first trial cover it. Source: `skills/study/SKILL.md`,
`skills/evaluate/SKILL.md`.

### 12. Diff hygiene and size (no)

It flags debug prints, leftover notes and oversized diffs. House-style rules 13, 14, 19 and 24, `verify-brief.mjs` and small
briefs already do. Source: `rust/crates/viby/src/checks/check_diff_hygiene.rs`.

### 13. Stack detection and a stop gate (no)

It guesses the check command and blocks the stop until checks run. The library's `stop-check` hook runs the repo's
`check:fast` itself, which is stronger. Source: `skills/verify/SKILL.md`, `rust/crates/viby/src/checks/detect_stack.rs`, `hooks/hooks.json`.

### 14. Driving the person's own browser (no)

An extension and native host let the agent use the logged-in browser. That reaches every account the owner has open;
the estate uses agent-browser and Playwright with scratch accounts. Source: `skills/ui/SKILL.md`, `commands/browser.md`.

## Where both sides cover the same work

- **`diagnose` and `debug`:** diagnose is better at the method (a fast deterministic loop first, one hypothesis at a
  time, the loop kept as a test, an incident entry in the log). debug is better at what surrounds it: handing an
  incident over and adding checks at several layers after the fix. Brief 66 takes the incident part.
- **`grill-me` and `brainstorm`:** grill-me is better: one explained question at a time, facts looked up instead of
  asked, decisions written to the corpus. Nothing to take.
- **`security-audit` and `secure`:** security-audit goes deeper (validators per finding, a sandbox). secure orders the
  pass better (credentials first, then supply chain) and treats skills and plugins as a supply chain. Brief 65 takes
  the supply-chain part.
- **`check-skills.mjs` and stocktake versus `extend` and its checkers:** the library checks portable limits and judges
  overlap by hand; the source counts the whole listing and checks boundaries mechanically. Brief 64 takes the count.
- **`verify-brief`, `brief-auditor` and `stop-check` versus `verify`:** the library is better: it maps each acceptance
  line to evidence and runs the checks itself. Brief 62 adds the one thing it lacks, the test net.

## Verdict

14 ideas judged, 6 adopted, each a small brief in `briefs/todo/` with a ticket: 61 version check, 62 test net, 63
quote-checked review findings, 64 listing budget, 65 hidden text in vendored files, 66 live breakage in diagnose. None
adds a skill. The owner picks which to run.
