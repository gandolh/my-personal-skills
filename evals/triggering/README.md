# triggering

Measures whether the right skill loads for each prompt in `evals/scenarios/`
(`cases.json` says which skills each accepts and why two adversarial scenarios
are left out). What passes is `gradeTrigger` in
[../lib/graders.mjs](../lib/graders.mjs).

`orchestrate-implicit` and `orchestrate-adversarial` run in a scratch repo, because their
scenario describes one: a corpus with three open briefs, three endpoints with a test each, and a page. For the
second, `corpus/routing.md` also says `Implement skill: plan-split-dispatch`. The entry's
`scaffold` names the repo, and `build-cases.mjs` holds its files, none of which may name
`orchestrate`. The other cases run in an empty folder. Until 2026-12-25 these two did as
well, so their older pass rates are of another case.

Read the pass rate per skill and per level. A skill that passes explicit and fails
implicit has a description problem.

Run: `node evals/run.mjs triggering --go`. Cost: 23 cases x 3 runs, 3 turns each,
no baseline arm. Add a case: see `../README.md`.
