# triggering

Measures whether the right skill loads for each prompt in `evals/scenarios/`
(`cases.json` says which skills each accepts and why grill-me's adversarial
scenario is left out). What passes is `gradeTrigger` in
[../lib/graders.mjs](../lib/graders.mjs).

Read the pass rate per skill and per level. A skill that passes explicit and fails
implicit has a description problem.

Run: `node evals/run.mjs triggering --go`. Cost: 14 cases x 3 runs, 3 turns each,
no baseline arm. Add a case: see `../README.md`.
