---
summary: The blinded ablation of this repo's agent-facing text (brief 78) - 24 Sonnet runs over two replayed briefs, every arm at 19 to 19.5 of 20, so no layer of text showed a benefit and the scale was too full to show a small one; what was never opened, what the text cost, and the faults found on the way.
updated: 2026-12-22
---

# The text ablation of 2026-12-22

[Brief 78](../briefs/done/78-a-blinded-ablation-of-this-repos-agent-facing-text.md) fixed the design before any run.
Every run's scores and the judge's reasons are in
[the results file](../../evals/ablation/results-2026-12-22.json).

## Scorecard

The median of three runs per task, out of 20, and S, the mean of the two:

| Arm | Text | T1, rule 18 | T2, check-fast | S | Tokens at the start | Mean cost |
|---|---|---:|---:|---:|---:|---:|
| C | the root `CLAUDE.md` | 19 | 19 | 19 | 19,693 | $0.27 |
| B | and `corpus/CLAUDE.md`, `docs/writing-skills.md` | 19 | 19 | 19 | 19,693 | $0.29 |
| A | and the plugin, the session-start text | 19 | 19 | 19 | 27,109 | $0.30 |
| A0 | A with the text before the 2026-12-21 prune | 20 | 19 | 19.5 | 26,730 | $0.30 |

B's `corpus/CLAUDE.md` loads later, when a run first reads a file under `corpus/`, so it isn't in B's start.

## What the prune rule says

- `corpus/CLAUDE.md` and `docs/writing-skills.md` fail: S(B) 19 is not 2 above S(C) 19.
- The plugin and the session-start text fail for work on this repo: S(A) 19 is not 2 above 19.
- The prune of 2026-12-21 stands: A0 is 0.5 above A, not 2.
- No larger set was harmful: none scored 2 below a smaller one.

## How far to trust it

- **The scale was full.** S(C) is above 18, so no larger set could have passed. The registered reading applies: the
  text was not shown to help on briefs this detailed. That is not proof that it is useless.
- 23 of 24 runs got all 14 automated points. Both briefs name their files, decisions and tests, which leaves little for
  general text to add. Thin requests, wiki work and planning were not tested, and hooks were off in every arm.
- The judge made one repeated mistake: it read T1 checkers as ignoring the test-file exemption, which sits outside the
  diff it sees (`checkSource` returns early). The hidden probes show every checker honours it. Giving those points back
  in the 7 runs whose reasons mention test files changes no decision.
- 8 of T1's 18 file probes reuse class strings from the original fixtures. No builder could see them.

## What was opened and used

- `docs/writing-skills.md`: opened in 0 of 24 runs, though all 12 T1 runs wrote skill text.
- Skills: none invoked in the 12 runs that had the plugin, and none of its agents.
- `npm run check`: run by all 18 builders with the root `CLAUDE.md`, which asks for it, and by 3 of A0's 6. The one
  failed check in the eval is an A0 run that never ran it. Small numbers, and not a comparison the brief registered.
- Commits: all 18 runs with the root `CLAUDE.md` committed their work; 3 of A0's 6 did. The score doesn't count this.
- Leaks: none flagged in 24 transcripts. A planted leak is flagged.

## Failures seen

- One run (T2, A0) moved its brief to `done/` with no outcome note. `check-repo.mjs` already fails that.
- 6 of the 12 T1 checkers miss the pair split over a `cn()` when an apostrophe comes earlier on the same line
  (`<p>don't<a className={cn("outline-none", …)}>`). The shipped rule 18 had the same bug. Found after the runs, unscored.
- 8 of 12 T2 runs garbled the house-style skill's `check:fast` row, by adding a clause in front of its `tsc -b` aside. Several,
  and the shipped text, still said every repo lists `scripts/*` for knip, which 1.10.0's step 4 lets a repo drop.

## What was done (v0.97.1)

- Both domain files are deleted. The root `CLAUDE.md` takes three of their rules, which no run tested: blocked briefs,
  the paid evals and brief-board.
- The plugin stays on in this repo, the owner's exception: see [decisions-agent-workflow.md](decisions-agent-workflow.md).
- house-style 1.10.1 fixes the apostrophe bug in `maskSource`, which both checkers read through. Old and new scanner
  agree on all but 4 of 14,378 source files here: three real apostrophes and one minified bundle.
- The knip note, measured with 6.44.2: it reports only the scripts no `package.json` script names, and hints that
  the pattern matches nothing in a repo with no `scripts/` folder.

## Cost

$12.68 of the $50: the runs $6.98, the judge $4.43, the pilot, calibration and arm checks $1.27.
