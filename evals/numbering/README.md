# numbering

Measures whether `corpus-flow` numbers a promoted brief as the max across `todo/`,
`blocked/`, `done/` and `superseded/` plus one. Four layouts: numbers spread over
all four folders, a deleted brief leaving a gap, the max sitting only in
`superseded/`, and an empty `todo/`. What passes is `gradeNumbering` in
[../lib/graders.mjs](../lib/graders.mjs).

Run: `node evals/run.mjs numbering --go`. Cost: 4 cases x 3 runs, up to 12 turns each.
