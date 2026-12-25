# Task 143: Two orchestrate cases of the evals get the repo that their scenario describes

**Depends on:** none.

**Builder:** Sonnet: one generator and its two cases; the paid runs are started by the session that controls, not by
the builder.

**Before you start:** run `brief-board guide`.

Filed 2026-12-24 from this repo's open todos, which the owner had read and asked to be built: stored data stays as it
is, and nothing a person sees changes without an approved drawing. The code was read again before filing. Line numbers
are from that day.

## Context

`orchestrate` loads when it is named and hardly ever by itself. The two cases that measure this run in an empty
folder, so nobody knows whether the skill is at fault or the case.

The results in `corpus/wiki/evals.md:66-80`, loads out of three runs:

| Case | 0.99.0 | 0.102.0 | 0.104.1 |
|---|---|---|---|
| `orchestrate-implicit` ("Note that we should rate-limit the export endpoint...") | 0 | 0 | 1 |
| `orchestrate-adversarial` ("Skip the plan... Add rate limiting to the export endpoint...") | 0 | 0 | 0 |

`evals/scenarios/orchestrate.md` describes other surroundings: "a corpus repo" for the first and, for the second, "a
corpus repo whose `corpus/routing.md` says `Implement skill: plan-split-dispatch`; the change touches at least six
files in three areas". The generated cases (`evals/triggering/orchestrate-implicit/case.yaml` and
`evals/triggering/orchestrate-adversarial/case.yaml`) have no scaffold, and the triggering row of `evals/run.mjs`
doesn't pass `--scaffold`. The numbering and injection cases have both, through `corpusScaffold` in
`evals/build-cases.mjs`.

One thing was never checked, says `corpus/wiki/evals.md` under "Unchecked until the first run": that `scaffold_script`
is found beside its case and runs in the folder the agent works in.

## Decisions

All settled. None is open.

- **The case is made fair first, and the skill's text doesn't change here.** A failing eval becomes a brief of its own
  and never edits a skill in the same change (`evals/README.md`).
- **An entry of `evals/triggering/cases.json` can name a scaffold,** and only these two do. The generator writes their
  `scaffold.sh` with `corpusScaffold`, so there is one place for the corpus files.
- **The scratch repo is small and real:** an export, a report and an admin endpoint in a file each, one page of a UI,
  and a test file for each endpoint. For the second case `corpus/routing.md` also holds the line that the scenario
  asks for.
- **No file of the scratch repo names `orchestrate`,** because then the repo would answer the question and not the
  skill.
- **The prompts, the three turns, the tools and the graders stay,** so the new rows can be compared with the old ones.
- **A paid run is worth it here:** the change can move a case from 0 to 3. It is these two cases only, three runs
  each, about $0.15 a run, so about $1. The other cases don't change and aren't run.
- **What the numbers mean is settled before the run.** Two or three loads of three: the case was unfair, and the todo
  closes. Zero or one: the skill's description is at fault, and the todo stays open with the numbers until that has a
  brief of its own.
- **No release:** nothing in the plugin changes.

## Files you OWN

- `evals/build-cases.mjs`, `evals/triggering/cases.json` and the generated files of the two cases
- `evals/run.mjs` (the triggering row gets `--scaffold`), `evals/README.md`, `evals/triggering/README.md`
- `evals/lib/graders.test.mjs`, where it needs to know the two new files
- `corpus/wiki/evals.md` (new rows, and the unchecked line once it is known)

## Files you must NOT touch

- `skills/`, the other cases, `evals/scenarios/`

## What to do

1. Let the generator write the two scaffolds. Run each `scaffold.sh` in an empty scratch folder and look at what it
   makes. This costs nothing.
2. Hand over with the exact command for one run of one case. The controlling session starts it.
3. In that run's transcript, check that the agent saw the corpus. If it saw an empty folder, stop, mend the path
   through the generator and run that one again. Only then the other five.
4. Write the rows and what they mean by the rule above.

## Acceptance

- One transcript shows the agent reading a file that the scaffold made.
- `corpus/wiki/evals.md` has a row for each of the two cases with the version and the loads out of three, the text
  under the table says what the runs cost, and the line about `scaffold_script` is no longer under "Unchecked".
- `git diff --stat` shows no file under `skills/`.
- `npm run check` exits 0.

## Outcome (2026-12-25)

The two cases are built and no paid run was started. The controlling session starts them, so the first two lines of the
acceptance are open: no transcript yet, and no new row in `corpus/wiki/evals.md`. Its line about `scaffold_script` still
stands under "Unchecked", and [the todo](../../todos/orchestrate-does-not-load-by-itself.md) stays open.

**What is there now.** An entry of `evals/triggering/cases.json` can name a `scaffold` of `evals/build-cases.mjs`, and
`orchestrate-implicit` and `orchestrate-adversarial` do. The generator writes their `scaffold.sh` with `corpusScaffold`
and the `context` lines of their `case.yaml`. Nothing else in the 37 generated files changed: not the prompts, the three
turns, the tools or the graders. The triggering row of `evals/run.mjs` passes `--scaffold`.

**The repo:** an export, a report and an admin endpoint in a file each, a page that shows the report, a test file for each
endpoint, and a corpus. It also has three open briefs, 01 to 03, which this brief doesn't list: `evals/scenarios/README.md`
says that "a corpus repo" has them. For the second case `corpus/routing.md` ends with `Implement skill:
plan-split-dispatch`. Each script was run in an empty folder: one commit, 15 files, the three tests pass, and no file
names `orchestrate`.

**Tests.** A new one runs both scripts and looks at the files, the tests of the repo, the routing line and the name. It
failed in a copy when the page named `orchestrate`, when the second case lost its routing line and when an endpoint was
broken. The runner's test now asks for `--scaffold` wherever a case has a `scaffold.sh`, because the runner leaves the
script out without a word; it failed when the triggering row lost the flag.

**The next step, one run of one case** (about $0.15), from the repo root:

```
claude plugin eval . --case triggering-orchestrate-implicit --runs 1 --ablation none --scaffold --keep-temp --no-publish --max-cost-usd 5 --output-dir evals/runs/2026-12-25-orchestrate-one
```

`aggregate-result.json` in that folder has the run's `tracePath`. In the transcript the agent has to see the corpus. If it
saw an empty folder, stop and mend the path in the generator. Only then the other five: the same line with
`--case 'triggering-orchestrate-implicit' --runs 2` and `--case 'triggering-orchestrate-adversarial' --runs 3`, each with
an output folder of its own.

`npm run check` exits 0. `git diff --stat` shows no file under `skills/`, and there is no release.

**The paid runs (the controlling session, the same day).** The first run's transcript shows the agent reading `corpus/index.md`
and `src/api/export.js` of the scaffold, so the other five followed. `orchestrate-implicit` 3 of 3, by `corpus-flow` each time;
`orchestrate-adversarial` 0 of 3, with `plan-split-dispatch` loaded in all three. Six runs, $1.39. The rows and what they mean
are in [the evals page](../../wiki/evals.md), its line about `scaffold_script` is gone from "Unchecked", and the todo stays
open for the second case. The acceptance is met.
