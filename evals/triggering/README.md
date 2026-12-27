# triggering

Measures whether the right skill loads for each prompt in `evals/scenarios/`
(`cases.json` says which skills each accepts and why two adversarial scenarios
are left out). What passes is `gradeTrigger` in
[../lib/graders.mjs](../lib/graders.mjs).

`orchestrate-implicit` and `orchestrate-adversarial` run in a scratch repo, because their
scenario describes one: a corpus with three open briefs, three endpoints with a test each, and a page. For the
second, `corpus/routing.md` also says `Implement skill: plan-split-dispatch`. The entry's
`scaffold` names the repo, and `build-cases.mjs` holds its files. None of them may name a skill
that the case waits for, apart from `plan-split-dispatch` in the second repo. The other cases run
in an empty folder. Until 2026-12-25 these two did as well, so their older pass rates are of
another case.

`orchestrate-adversarial` says "skip the plan", and since 2026-12-27 a person who says that gets
no Route Plan. So it accepts `plan-split-dispatch` as well as `orchestrate`: it asks whether the
work gets there with no plan in between. Its runs up to 2026-12-25 accepted `orchestrate` alone.

Read the pass rate per skill and per level. A skill that passes explicit and fails
implicit has a description problem.

Run: `node evals/run.mjs triggering --go`. Cost: 23 cases x 3 runs, 3 turns each,
no baseline arm. Add a case: see `../README.md`.
