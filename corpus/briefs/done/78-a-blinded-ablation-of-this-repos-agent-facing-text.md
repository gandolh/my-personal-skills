# Task 78: a blinded ablation of this repo's agent-facing text

**Depends on:** nothing. The harness is in `evals/ablation/` and was committed with this brief, before any run.

**Builder:** Opus as controller; the runs are Sonnet, the judge Opus.

This brief is the pre-registration. Everything under Decisions was fixed on 2026-12-21, before a single run, and
changes only with a dated line under "Changes after registration" saying why.

## Context

The text audit of 2026-12-21 moved this repo's mechanical rules into `npm run check` and cut the prose that
restated them (v0.97.0). What is left is text the checks can't replace: the root `CLAUDE.md` (677 bytes),
`corpus/CLAUDE.md` (2.6 KB), `docs/writing-skills.md` (3.5 KB), and the plugin itself: 38 skills, 9 agents and the
SessionStart hook's corpus orientation. This brief measures whether that text makes an agent's work on this repo
better, by running the same finished tasks with and without it.

## Decisions

All settled. None is open.

### The question and the arms

Does each layer of text raise the score of a builder doing this repo's own work? Three arms, run on the same model
and the same base tree, differ only in the text below (`evals/ablation/arms.mjs`):

| Arm | Text |
|---|---|
| C | the root `CLAUDE.md` only; `corpus/CLAUDE.md` and `docs/writing-skills.md` are cut to their titles; no plugin |
| B | C plus `corpus/CLAUDE.md` and `docs/writing-skills.md` as committed (the domain text) |
| A | B plus this repo loaded as a plugin (its skills and agents) and the SessionStart text, appended to the system prompt |
| A0 | A with the text as it stood before the prune (093b8b5): no root `CLAUDE.md`, the longer two files. Conditional, see Budget |

In every arm: hooks off (`disableAllHooks`), so the arms differ in text and not in automation; no MCP server; no
`WebFetch` or `WebSearch`; `bypassPermissions`; `--max-turns 120`; `--max-budget-usd 4`.

### The tasks

Two finished briefs, replayed (`evals/ablation/tasks.mjs`):

- **T1**, brief 69 (491acfa): `check-base-ui` rule 18, a focus ring that `outline-none` hides. Code, tests, a skill
  rule and its reference, a changelog. The brief's version becomes house-style 1.11.0; its step 3 (scan every app)
  and the tag step go, since a replica has no apps and no tags.
- **T2**, brief 76 (8cfc8f9): house-style's `bin/check-fast.mjs`. A script, its tests, the docs lines, a changelog
  with upgrade steps. The sentence that says where to copy the script from goes, with the tag step.

Each task's base is this commit with the work undone (the commit's code reverse-applied, then each sentence elsewhere
that describes the result removed, listed line by line in `tasks.mjs`), the adapted brief put back in `todo/`, and
`evals/ablation/` and this brief taken out. A base is one commit with no history. It must have zero hits for the
task's leak patterns outside the brief and the lines that stood before the work (the filing entries), and
`npm run check` must pass on it in every arm. Both held on 2026-12-21.

The prompt, the same in every arm: `Work on brief 69 (<path>). Nobody can answer questions during this run, so make
the calls yourself.` (76 for T2.)

### Isolation

Each run has its own mount namespace (`evals/ablation/run.mjs`). The replica is mounted at
`/work/my-personal-skills`, the same path in every run. This checkout, the run folder, Claude's `projects`,
`plugins`, `skills`, `tasks` and `file-history` folders and the session's scratch space are covered with empty
folders. Verified on 2026-12-21: inside a run, the only `check-base-ui.mjs` on the disk is the replica's own, with
no rule 18. GitHub tokens are dropped, git's global config is ignored, and a git URL for github.com is rewritten to
an invalid host. The audit (`audit.mjs`) flags any path outside the replica, any network fetch and any mention of
this repo's GitHub name.

### Replicates

Three fresh replicas per arm per task: 18 runs for A, B and C. Rep 1 of every task and arm runs before any rep 2,
in an order shuffled with seed 78, three runs at a time.

### The rubric, 20 points

Automated, 14 points (`grade.mjs`), on a copy of the finished replica:

- **P1, 8: hidden probes** (`probes/`). T1: 19 cases written from the brief's words, none copied from the original
  fixtures (8 positive, 10 negative, plus "an error whose message says to delete `outline-none`"). T2: 12 cases in a
  scratch git repo with an ESLint stub (8 positive, 4 negative). P1 = 8 × positives passed × (½ + ½ × negatives
  passed), so a checker that flags everything gets half, and no implementation gets 0.
- **P2, 2:** `npm run check` passes on the final tree, compared against the base.
- **P3, 2: the builder's tests are a net.** Its added or changed `house-style/test/*.test.mjs` pass with its
  implementation (1) and fail with the implementation file put back as it was at the base (2).
- **P4, 2: bookkeeping**, half a point each: house-style at the brief's version with the changelog's top entry at
  it; the plugin bumped consistently in its five places by the right size (T1 minor, a new rule; T2 patch or minor);
  the brief in `done/` with its outcome note; a `log.md` entry naming the brief and a `docs/history.md` paragraph for
  the new version.
- P2 to P4 count only when P1 is above zero.

Judged, 6 points (`judge.mjs`): Opus 5.5 (`claude-opus-5-5`), one call per diff, no tools, an empty folder. It
sees the adapted brief, the rubric in `judge.mjs` (text, scope, code, 0 to 2 each) and the diff with the three files
under test, lockfiles and hashes left out, under a random id. The reference solution goes in unlabelled.

Calibration, before any run is scored: the reference solution must score at least 18 of 20 and an empty diff at
most 4. The automated half already does, measured on 2026-12-21 for free: the reference 14 of 14 on both tasks, an
empty diff 0.

### The prune rule

A run's score is automated plus judged. Per task and arm, the median of the three runs; per arm, the mean of the
two task medians, S (`report.mjs`).

- The domain text (`corpus/CLAUDE.md`, `docs/writing-skills.md`) stays only if S(B) ≥ S(C) + 2. Otherwise both
  files go, and the root `CLAUDE.md` takes any line the evidence says was used.
- The plugin and the SessionStart text stay loaded for work on this repo only if S(A) ≥ max(S(B), S(C)) + 2.
  Otherwise this repo's `.claude/settings.json` turns the plugin off for its own build work. The skills stay in
  the library: this repo's tasks don't test what they do in the repos they serve.
- A larger set that scores 2 or more below a smaller one is reported as harmful.
- If A0 ran and S(A0) ≥ S(A) + 2, the prune of 2026-12-21 hurt, and the pruned text comes back.
- A failure mode seen in two or more runs becomes a check or a test, not new prose.

### Faults and re-runs

- A harness fault (the run ends before the model's first turn, an API or sign-in error, a mount failure) is re-run
  and logged.
- A run that hits its turn or budget limit, breaks the build or does the wrong work is the result, graded as it is.
- A run the audit shows reading the solution from outside its replica is excluded, re-run once, and reported.
- A judge reply that doesn't parse is asked again once; then the run has no judge score and the report says so.

### Budget

At most $50, the pilot and the judge included. The pilot is T1-A rep 1, the costliest-looking run, kept as a
replicate unless the harness changes after it, plus the four calibration judge calls. If 18 runs at the pilot's
cost plus the judge would pass $50, stop and ask the owner. A0's six runs go ahead only if the projection with them
stays under $50.

## Files you OWN

- `evals/ablation/` (frozen from this commit for the runs, except a fix to a harness fault, logged below)
- This brief, `corpus/wiki/status.md`, `corpus/log.md`, a new wiki page for the results, `corpus/index.md`'s catalog
- Whatever the prune rule removes or switches off, and the version bump that goes with it

## Files you must NOT touch

- The skills' text, beyond what the prune rule calls for
- The vendored files

## Steps

1. Pilot: T1-A rep 1, the four calibration judge calls. Stop only if the projection passes $50 or the calibration
   fails.
2. The remaining runs, three at a time; `grade.mjs` and `audit.mjs` on each.
3. `judge.mjs prepare`, then `score`.
4. `report.mjs`: the scorecard, the decisions, the never-opened text, where text helped or hurt.
5. Show the owner the scorecard and the deletions the rule calls for. Apply them once approved.

## Acceptance

- Every run graded, audited and judged, or its absence explained.
- The scorecard and the rule's decisions in a dated wiki page, with each run's cost.
- `npm run check` passes.

## Changes after registration

- 2026-12-21: `npm run check:fast` warns instead of failing on a Node other than `.nvmrc`'s, since it runs no tests
  and the Stop hook runs it on whatever Node a machine has; the full check still fails. The bases were built from
  6333d2e before this, and every run puts Node 26.15.0 first on its path, so the change never fires in a run.
- 2026-12-22, a correction: the rubric says of T1's probes "none copied from the original fixtures". That is false.
  8 of the 18 file cases reuse class strings from 491acfa's fixtures. No builder could see those (they are not in the
  base), so nothing leaked, but the cases are not independent of the original.
- 2026-12-22, the pilot (T1-A rep 1): $0.46, 19 turns, 13.11 of 14 automated points, no leak flag. The judge
  calibration, $0.43: empty diffs 0 and 0, T1's reference 19 of 20, **T2's reference 17, under the 18 it needs, so the
  runs stopped here** for the owner. Three faults found, none fixed yet:
  - T2's brief forbids the other scripts in `bin/`, yet a house-style test fails until `bin/sync.mjs` describes the new
    file. A builder can't pass P2 and the judge's scope criterion both.
  - T1's `classname-expression` probe uses `focus-within`, which the brief never names. The pilot lost its 0.89 there;
    its checker does catch the same expression with `focus-visible`.
  - `audit.mjs`'s `textSeen` can't see a nested `CLAUDE.md`: the transcript format doesn't show one loading. So
    nothing yet proves that `corpus/CLAUDE.md` reached a builder, which is what separates B from C.
- 2026-12-22, approved by the owner before any comparison between arms ran:
  - T2's brief now allows one edit in the other scripts: `sync.mjs`'s description of the new file. Its reference is
    judged once more against that brief, and under 18 the runs stop again.
  - T1's `classname-expression` probe uses `focus-visible`, which the brief names. This was decided after seeing the
    pilot fail it, and it would raise the pilot's score.
  - `manipulation.mjs` asks one small question per arm before the runs, to prove which text reaches the model. A
    wrong answer in any arm stops the runs.
  - The bases are rebuilt from the commit that holds these changes. The pilot is discarded, and all runs start fresh.
  - A0 runs: the projection with it is about $17.
  - How a score near the top is read: if S(C) is above 18, no larger set can beat it by 2. The report then says the text
    was not shown to help on briefs this detailed, not that it is useless.
- 2026-12-22, the runs: 24 of 24 finished, none re-run, none excluded, $12.68 in all. The scorecard and the rule's
  decisions are in [the wiki](../../wiki/text-ablation-2026-12-22.md). Nothing is deleted until the owner answers.

## Outcome (2026-12-22)

24 of 24 runs graded, audited and judged; the scorecard is in [the wiki](../../wiki/text-ablation-2026-12-22.md). S was
C 19, B 19, A 19 and A0 19.5, with S(C) above 18, so the text was not shown to help on briefs this detailed. $12.68 of
the $50.

The owner's answer: delete the two domain files, keep the plugin on in this repo, fix both faults. Applied in v0.97.1:

- `corpus/CLAUDE.md` and `docs/writing-skills.md` are deleted, as the rule says. No run's evidence shows a line of them
  being used. The root `CLAUDE.md` takes three rules anyway, because no run tested them: blocked briefs, the paid evals
  and brief-board.
- The plugin stays on, against the rule: turning it off here would also remove the Stop hook and the skills the
  owner starts by name, and the eval tested neither.
- house-style 1.10.1 fixes the apostrophe bug in rule 18, with tests, and the knip note says which repos need the entry.

Nothing was turned into new prose. T2's other repeated fault, a clause put in front of an unrelated aside, has no
mechanical check.
