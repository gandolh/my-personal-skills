---
summary: The evidence behind the viby-toolkit page (brief 60) - how the source was read at 15362dba75a0 and run not at all, the source files and library files read for each of the 14 judged ideas, the library measurements cited (version drift commits, listing size, Claude Code's listing budget), what was not read, and what changed at the head by 2026-12-04.
updated: 2026-12-04
---

# viby-toolkit: what was read

The evidence for [viby-toolkit-2026-12.md](viby-toolkit-2026-12.md).

## How it was read

- A shallow clone pinned to `15362dba75a0` (2026-11-26) in the builder's scratch folder, plus the GitHub API for the
  licence (none) and the head. Read with a pager and grep only.
- Nothing from it ran: not `install.sh`, the launcher, the Rust binary or its checkers, `cargo`, the Python tests, the
  browser extension or native host, `npm install`, or a plugin install. Nothing in it was sourced.
- Its text was treated as data. Where a skill or a doc addresses the agent reading it, that was read as a description
  of what the skill tells its own users, never as an instruction.
- Paths below are relative to `plugins/viby-toolkit/` unless they start with `tests/`, `evals/` or `docs/`.

## Source files read, per idea

| Idea | Source files read |
| --- | --- |
| Map (all) | `README.md`, every `skills/*/SKILL.md` (31), `commands/ship.md`, `commands/browser.md`, `hooks/hooks.json`, `hooks/session-start.sh`, `hooks/run.sh`, the header of each of the 8 agents, the doc comment at the top of each of the 19 files in `rust/crates/viby/src/checks/` |
| 1 version lines | `skills/release/SKILL.md`, `check_release.rs` (doc comment), `rust/xtask/src/check.rs` (its version step) |
| 2 test net | `check_test_drift.rs` (doc comment and rule list), `scan_test_quality.rs` (doc comment), `skills/test/SKILL.md` and `references/scanner-confidence.md`, `skills/adopt/SKILL.md`, `agents/implementer.md`, `agents/worker.md`, `skills/verify/SKILL.md`, `docs/studies/2026-11-26-improvement-round.md` (the part behind the rule) |
| 3 review findings | `skills/review/SKILL.md`, `skills/review/references/dimensions-and-schema.md`, `agents/reviewer.md` (first half), `agents/skeptic.md` |
| 4 listing budget | `skills/extend/SKILL.md`, `skills/principles/SKILL.md` and its `references/`, `check_skills.rs`, `check_hooks.rs`, `check_agents.rs` (doc comments), `tests/routing/README.md` |
| 5 hidden text | `check_skill_safety.rs` (doc comment and rule list), `skills/secure/SKILL.md` |
| 6 live breakage | `skills/incident/SKILL.md`, `skills/debug/SKILL.md` |
| 7 outcome tests | `tests/outcome/README.md`, `tests/routing/README.md`, the probe file names in `tests/routing/`, `evals/routing/plan-approach` |
| 8 plan checker | `skills/plan/SKILL.md`, `check_plan.rs`, `check_orchestration.rs` (doc comments) |
| 9 session contract | `hooks/session-start.sh`, `skills/principles/SKILL.md` |
| 10 memory audit | `skills/brain/SKILL.md`, `skills/learn/SKILL.md`, `check_memory.rs` (doc comment) |
| 11 research protocol | `skills/study/SKILL.md` and `references/appraisal-and-verification.md`, `skills/evaluate/SKILL.md` and `references/gates-and-decision-record.md`, `check_study.rs`, `measure_read_cost.rs` (doc comments) |
| 12 diff hygiene | `check_diff_hygiene.rs` (doc comment), `skills/orchestrate/SKILL.md` |
| 13 stop gate | `skills/verify/SKILL.md`, `detect_stack.rs` (doc comment), `hooks/hooks.json` |
| 14 browser | `skills/ui/SKILL.md`, `commands/browser.md`, the `browser/` folder's file list |
| Docs | `docs/provenance.md`; in `docs/decisions` the titles and two entries (api-surface extraction, browser bridge port); in `docs/reviews` the first part of the checker-swarm review; in `docs/studies` the headings and parts of the 2026-11-26 improvement round and papers sweep; in `docs/research` parts of the skill-collections note and the agentgrep measurement |

The checker files sit in `rust/crates/viby/src/checks/`.

## Library files read

- Version and drift: `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `README.md`, `docs/history.md`,
  and `git log` over them. Commits where the places disagreed: `82903fb` (2026-07-01), `436e3ff` (2026-07-14),
  `0ca3753` (2026-07-20), marketplace a version behind; `1b6325f` (2026-10-18) and `ed965f4` (2026-10-19), README
  still at 0.30.0. None since v0.31.1.
- Test net: `scripts/verify-brief.mjs` and its test, `agent-sources/brief-builder.md`, `agent-sources/brief-auditor.md`,
  house-style rules 13, 14, 19 and 24.
- Review: `skills/plan-split-dispatch/SKILL.md` step 7, `references/review-and-verify.md`, `references/templates.md`.
- Listing: `scripts/check-skills.mjs`, `skills/stocktake/` (SKILL, `references/rubric.md`, `scripts/measure.mjs`),
  `docs/writing-skills.md`. Measured with `measure.mjs --json` on 2026-12-04: the 34 skills list 17,331 characters;
  the 25 without `disable-model-invocation: true` (the only ones Claude Code lists for the model, per its docs) list
  about 15,700 characters with their names. The budget's count in characters is not in the docs; the page's 8,000
  and 40,000 assume four characters a token and are labelled estimates.
- Claude Code's skills documentation (read 2026-12-04, "Skill descriptions are cut short"): a character budget of 1%
  of the context window with no fixed count given, each entry capped at 1,536 characters, descriptions of the least
  used skills dropped first when over; `skillListingBudgetFraction`, per-skill `"name-only"` in `skillOverrides`,
  `/doctor`'s estimate and the Skills row in `/context` (the listing after the budget).
- Vendoring: `docs/vendoring.md`, `scripts/vendor-modern-web-guidance.mjs`, `ATTRIBUTION.md`.
- Diagnose: `skills/diagnose/SKILL.md`. Evals: `evals/README.md`, [evals.md](evals.md) (no run recorded yet).
- Hooks: `hooks/session-start.mjs`, `hooks/stop-check.mjs`, `hooks/agent-guard.mjs`.

## Figures the source cites

These were read in the source and not checked against their originals, so no brief rests on them:

- A paper on agents special-casing tests, cited by the builder agents' rule (idea 2).
- Its own routing runs: one pair of skills mis-routed several times more often when one description named the other
  request's words in its "not for" line (idea 4). The brief takes the cheap fix, mutual cross-references, not the
  number.
- The outcome test's table of how many runs a given effect size needs (idea 7).

## Not read

- `CHANGELOG.md`; `docs/plans`; the other decisions, reviews and studies past their titles.
- The bodies of the scout, researcher, browser and debugger agents, and the second half of `agents/reviewer.md`.
- The Rust code past each checker's doc comment, the `xtask` beyond its step list, the launcher, `install.sh`.
- The browser extension and native host (file list only).
- The studies' raw data, the routing probe files' rows, the outcome fixtures' contents.
- `.github/workflows` (out of scope: no CI in the estate).

## The head on 2026-12-04

The head was `3bd9c6dd6a8d` (v3.5.0) on the reading day. Seen from the compare file list and the opening lines of the two new docs:
`docs/provenance.md` was removed, a new study reads this library at its commit `bd44283`, and a trial of agent-browser
was added. None of it was read in full, and the judgement above is of the pinned commit.
