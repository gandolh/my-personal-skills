# The text ablation

A blinded test of whether this repo's agent-facing text earns its context: the
same model does the same finished task several times, each run with a different
set of instruction text, and a grader that can't see which set scores the work.
The design, the prune rule and the budget are pre-registered in
[brief 78](../../corpus/briefs/done/78-a-blinded-ablation-of-this-repos-agent-facing-text.md).
Nothing here runs in `npm run check` except the harness's own unit tests:
a run costs money.

| File | What it does |
|---|---|
| `tasks.mjs` | The two replay tasks: how each base undoes the work and scrubs its traces, the brief's edits, the leak patterns, the reference solution |
| `arms.mjs` | The arms and the text each one has |
| `prepare.mjs` | Builds a task's base repo (one commit, leak-checked), a replicate per arm, and the reference tree |
| `run.mjs` | Runs replicates, three at a time, each in its own mount namespace with this checkout hidden |
| `manipulation.mjs` | One small call per arm, before the runs: which instruction text really reaches the model |
| `probes/` | The hidden behaviour tests, one file per task |
| `grade.mjs` | The automated 14 points and the blinded diff |
| `judge.mjs` | The judged 6 points |
| `audit.mjs` | What each run opened, used and saw, and anything that looks like a leak |
| `report.mjs` | The scorecard and the prune rule |

The runs of 2026-12-22 used commit `f80c4cd`. The prune they led to deleted two
of the files under test, so a re-run starts from that commit; `prepare.mjs`
refuses any commit without them. The scores are in `results-2026-12-22.json`, the
reading in [the wiki](../../corpus/wiki/text-ablation-2026-12-22.md).

It needs root (for the mounts), the Node in `.nvmrc` on `ABLATION_NODE_BIN`,
and `npm ci` in `house-style/` and `test/skill-code/`. Output goes wherever
`--out` points; keep it out of the repo.
