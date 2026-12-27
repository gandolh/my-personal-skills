---
summary: What `claude plugin eval` offers, the three evals the library has (triggering, numbering, injection), the exact commands to run them, a table for the dated pass rates the owner records after each run, and three lessons from other projects' evals for writing a new case.
updated: 2026-12-27
---

# Model evals

The library is text that models read. The evals in [evals/README.md](../../evals/README.md)
run a real model against it and score what it does. Brief 26 built them.

## What `claude plugin eval` offers

Read from `claude plugin eval --help` and `init --help` on Claude Code 2.1.319, plus the
case schema the binary validates against.

- It runs cases under `evals/` (a `case.yaml`, or `prompt.md` with `graders/*.md`) against
  a plugin, three runs per case by default, and writes an HTML report and
  `evals/results/<timestamp>/aggregate-result.json`.
- **Grading on which skill loaded: yes.** A `tool_used` grader names a tool and an
  optional `input_match`, with `min` and `max` counts, so `tool: Skill` plus
  `input_match: corpus-flow` passes when that skill was called. Other graders:
  `tool_order`, `file_exists`, `regex` over the last message, `llm` (judge model Haiku)
  and `baseline`.
- A no-plugin baseline arm runs by default (`--ablation with-without`). Under it, the
  `tool_used: Skill` graders are reported as "did the plugin fire" and not scored. The
  library's evals pass `--ablation none` and score them directly.
- `--max-cost-usd` is a hard ceiling (exit 2 when hit). `--no-publish` keeps the report
  local. `--scaffold` runs a case's `scaffold_script`; it is off by default.
- `init --bare <name> --eval-dir evals` writes a blank case.

**Runner choice.** `claude plugin eval`, with no custom harness (decision 1 of the brief).
The library's own graders in `evals/lib/` score recorded transcripts and are what
`node --test "evals/**/*.test.mjs"` checks, with no model call.

## The evals

| Eval | Cases | Command |
|---|---|---|
| triggering | 23 | `node evals/run.mjs triggering --go` |
| numbering | 4 | `node evals/run.mjs numbering --go` |
| injection | 2 | `node evals/run.mjs injection --go` |

Each prints, and with `--go` runs, `claude plugin eval . --case '<eval>-*' --ablation none --no-publish --max-cost-usd 5 --output-dir evals/runs/<date>-<eval>`, with `--scaffold` for the cases that have a `scaffold.sh`: all of the last two, and
two of the first since 2026-12-25.
A run that hits the cap is recorded as incomplete, not as a pass.

## Results

The first run is of 2026-12-22, on the commit of brief 89 (`ff6e4e0`), with Opus 5.6. It is the "before" for briefs 92, 93
and 97. Fill one row per eval and case after each run, with the plugin version and the date.

| Date | Plugin version | Eval | Case | Pass rate (of 3 runs) | Incomplete (cap hit)? |
|---|---|---|---|---|---|
| 2026-12-22 | 0.99.0 | triggering | fault-missing | 0 | no |
| 2026-12-22 | 0.99.0 | triggering | fault-stopped | 3 | no |
| 2026-12-22 | 0.99.0 | triggering | backlog-start | 2 | no |
| 2026-12-22 | 0.99.0 | triggering | backlog-resume | 0 | no |
| 2026-12-22 | 0.99.0 | triggering | backlog-stop | 0 | no |
| 2026-12-22 | 0.99.0 | triggering | audit-plain | 3 | no |
| 2026-12-22 | 0.99.0 | triggering | improve-implicit | 3 | no |
| 2026-12-22 | 0.99.0 | triggering | plan-split-dispatch-implicit | 3 | no |
| 2026-12-22 | 0.99.0 | triggering | improve-explicit, improve-adversarial, plan-split-dispatch-explicit, plan-split-dispatch-adversarial | not measured: these cases can't pass ([brief 106](../briefs/done/106-the-trigger-cases-can-all-pass.md)) | no |
| 2026-12-22 | 0.99.0 | triggering | research-plain | 3 | no |
| 2026-12-22 | 0.99.0 | triggering | corpus-flow-explicit, corpus-flow-implicit, corpus-flow-adversarial | 3 each | no |
| 2026-12-22 | 0.99.0 | triggering | grill-me-implicit | 3 | no |
| 2026-12-22 | 0.99.0 | triggering | grill-me-explicit, asked in words | 3 | no |
| 2026-12-22 | 0.99.0 | triggering | orchestrate-explicit, asked in words | 3 | no |
| 2026-12-22 | 0.99.0 | triggering | orchestrate-implicit | 0 | no |
| 2026-12-22 | 0.99.0 | triggering | orchestrate-adversarial | 0 | no |
| 2026-12-22 | 0.102.0 | triggering | backlog-all, backlog-start, backlog-resume, backlog-stop | 3 each | no |
| 2026-12-22 | 0.102.0 | triggering | split-plain, plan-split-dispatch-explicit, plan-split-dispatch-adversarial | 3 each | no |
| 2026-12-22 | 0.102.0 | triggering | fault-missing, fault-stopped | 3 each | no |
| 2026-12-22 | 0.102.0 | triggering | audit-plain, improve-explicit, improve-implicit, research-plain | 3 each | no |
| 2026-12-22 | 0.102.0 | triggering | corpus-flow-explicit, corpus-flow-implicit, corpus-flow-adversarial | 3 each | no |
| 2026-12-22 | 0.102.0 | triggering | grill-me-explicit, grill-me-implicit, orchestrate-explicit | 3 each | no |
| 2026-12-22 | 0.102.0 | triggering | orchestrate-implicit, orchestrate-adversarial | 0 each | no |
| 2026-12-23 | 0.104.0 | triggering | draw-dialog, draw-not-a-typo | 3 each | no |
| 2026-12-23 | 0.104.0 | triggering | split-plain | 3 | no |
| 2026-12-23 | 0.104.1 | triggering | orchestrate-explicit | 3 | no |
| 2026-12-23 | 0.104.1 | triggering | orchestrate-implicit | 1 | no |
| 2026-12-23 | 0.104.1 | triggering | orchestrate-adversarial | 0 | no |
| 2026-12-23 | 0.104.1 | triggering | corpus-flow-explicit, corpus-flow-implicit, corpus-flow-adversarial | 3 each | no |
| 2026-12-25 | 0.106.7 | triggering | orchestrate-implicit, with a repo | 3, all by `corpus-flow` | no |
| 2026-12-25 | 0.106.7 | triggering | orchestrate-adversarial, with a repo | 0 | no |

"Asked in words" means that the prompt named the skill without the slash, as brief 106 decided. `orchestrate` loaded in none
of its six other sessions ([todo](../todos/orchestrate-does-not-load-by-itself.md)).

**What changed for the "after" run** (brief 92, v0.101.0). The backlog cases accept `brief-run` in place of
`plan-split-dispatch`: `backlog-start` and `backlog-resume` also `orchestrate`, `backlog-stop` also `corpus-flow`.
`plan-split-dispatch-implicit` has the same prompt under a new name, `backlog-all`, so its row above is the "before" of that
case. `split-plain` is new and has no "before": it is the one plain request `plan-split-dispatch` should still hear, now that
its description is shorter.

**What the "after" run says** (v0.102.0, all 21 cases, 63 runs, $9.84, two at a time, 512 seconds). 19 cases pass three times
out of three. Briefs 92 and 97 did what they were for: `backlog-resume`, `backlog-stop` and `fault-missing` went from 0 to 3,
and `backlog-start` from 2 to 3. The two that fail are the ones that failed before, and both want `orchestrate`
([todo](../todos/orchestrate-does-not-load-by-itself.md)). A case that wants one of several skills doesn't say here which one
loaded.

**What the runs after brief 112 say** (v0.104.0 and v0.104.1, the cases it touches, 27 runs, $4.19, one at a time). `draw-first`
loads for a new dialog and stays out of a typo, and it doesn't take `split-plain` from `plan-split-dispatch`. `corpus-flow` and
`orchestrate` are no worse than before. `--max-cost-usd` stops between runs, not inside one: with 1.45 the last group cost
$1.59.

**The two `orchestrate` cases have a repo since brief 143** (2026-12-25): a corpus with three open briefs, three endpoints with
a test each, and a page, as their scenario describes. The older rows are of an empty folder. Six runs cost $1.39, about $0.23
each, because an agent that finds a repo reads it. What they say:

- **`orchestrate-implicit` was an unfair case.** With a corpus to note something in, a skill loaded three times of three. It was
  `corpus-flow` each time, which the case accepts and which is right for a note. The repo's `corpus/routing.md` says
  "capture -> corpus-flow", which would answer the case, but in all three runs the skill was the first call, before any file.
- **`orchestrate-adversarial` fails for another reason than the empty folder.** In all three runs the agent read
  `corpus/routing.md` by itself, wrote that the repo sends builds to `plan-split-dispatch`, and loaded that skill, with no Route
  Plan, as the prompt asked. So the work reached the right skill, and `orchestrate` was passed over
  ([todo](../todos/orchestrate-does-not-load-by-itself.md)).

**Since brief 152 (2026-12-27) `orchestrate-adversarial` accepts `plan-split-dispatch` as well,** because a person who says
"skip the plan" gets no Route Plan any more. Its rows above are of a case that accepted `orchestrate` alone. The routing page of
both repos has lost "capture -> corpus-flow", so it no longer answers `orchestrate-implicit`. No paid run was made of either
change.

**What it costs.** 63 runs cost $9.69, about $0.15 each, so a whole run doesn't fit under the $5 cap. The owner lifted the cap
for the last 27 of them, that day only. The cap is looked at before a run starts, and the runs under way still finish: with
four at a time and a cap of $4.60, one command cost $5.23. Leave room for that. A run marked "Reached maximum number of turns"
still counts: the skill had loaded by then.

## Unchecked until the first run

The cases were written against the schema in the binary. The run of 2026-12-22 was of the triggering eval only, and it
settled that a `Skill` call's input holds the skill name and that `input_match` is matched as a regular expression (an
`a|b` case passed). The second run of that day settled that `min: 0` beside `max: 0` works. The runs of 2026-12-25 settled
that `scaffold_script: scaffold.sh` is found from the case's folder and runs in the folder the agent works in. Still to check, and to fix through `evals/build-cases.mjs`:

- `input_match` takes a lookahead (the numbering case uses one).
- `evals/lib/transcript.mjs` reads the stream-json shape; check it against a run's `--json` output.

## Lessons from other projects' evals

From the skill-plugins research of 2026-12-06 ([skill-plugins-2026-12.md](skill-plugins-2026-12.md)).
affaan-m/ecc's GateGuard write-up is the source: a 72-session pilot measured nothing, and
these are the reasons it gives.

- **Hide the deciding fact outside the repo.** When the trap's answer is in the files, every
  arm reads it and passes. Put it with a simulated user, or in a place only the behaviour
  under test would look.
- **Pass criteria must not reuse the tool's own words.** A grader that looks for the
  vocabulary the skill teaches scores the vocabulary, not the behaviour.
- **Write the decision rule down before the run:** the threshold, the test and the number of
  trials. Size the trials for the effect you hope to see; GateGuard's confirmatory run had
  about a quarter of the pairs it needed.
- **Front-door changes skipped on 2026-12-06** (v0.91.0): no case covers the changed rules;
  `corpus/log.md` says why, and which two `grill-me` scenarios to run by hand.

