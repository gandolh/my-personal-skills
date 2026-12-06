---
summary: What the library took from twelve public skill plugins read on 2026-12-06 (bmad-method, superpowers, gstack, mattpocock/skills, Understand-Anything, agent-reach, claude-mem, i-have-adhd, addyosmani/agent-skills, ecc, the Karpathy skills, Vercel's agent-skills) - each repo mapped to what came in and where it landed (v0.81.0 to v0.91.0), the calls recorded, what was weighed and left out for good, and the two briefs filed outside the library.
updated: 2026-12-06
---

# Skill plugins, read 2026-12-06

**We learned** that the best ideas in these twelve plugins are checks and hooks around a
build, not new prose: what they ask agents to remember, the library can now enforce in
`verify-brief`, `agent-guard` and a stop hook on `brief-builder`. **You should** update the
plugin to 0.91.1 and re-run `node scripts/install-agents.mjs`, because the guard rules and
the stop hook run only from the user-level agent copies.

The owner asked on 2026-12-06 which of twelve skill plugins the library should adopt, as
copies with credit or as ideas folded into its own skills. Each repo was cloned at one
commit into an empty scratch folder; nothing was installed or run, and its text was read
as data. Each idea was judged against the library's nearest piece, taste calls went to the
owner one repo at a time, and technical calls were decided and told. What was read in each
repo, and what wasn't: [the sources page](skill-plugins-2026-12-sources.md).

## The map

| Repo (licence) | What it is | What came in | Where it landed |
| --- | --- | --- | --- |
| bmad-code-org/bmad-method (MIT) | a planning-to-build method run through templates and an installer | the research method; a grill session file and a killed exit; traps filed in the repo; review triage; tests that don't count | `research`, `grill-me`, `corpus-flow` §4, `plan-split-dispatch`, `brief-builder` |
| obra/superpowers (MIT) | a skill suite with a forced skill check at session start | rules for good tests; the fix loop's detail; batching; "ask why first"; scenarios out of skill folders; session look-backs | `brief-builder`, house-style checklist, `plan-split-dispatch`, `grill-me`, `evals/scenarios/`, `post-mortem` |
| garrytan/gstack (MIT) | about 65 skills plus tools, measured against a plain model | gate-integrity scans; destructive commands blocked; a skill contract hook; review sized by the diff; the edit ladder; attack the premise; explain the number | `verify-brief`, `agent-guard`, `brief-builder`'s stop hook, `plan-split-dispatch`, `docs/writing-skills.md`, `stocktake`, `diagnose`, `research` |
| mattpocock/skills (MIT) | plain markdown skills | two skills vendored; primary sources only; bold glossary terms; dated resume entries | `wait-what`, `to-questionnaire`, `research`, `corpus-flow` |
| Egonex-AI/Understand-Anything (MIT) | a code knowledge graph with a dashboard | nothing | `codegraph` and `readme-docs` cover it |
| Panniantong/agent-reach (MIT) | a CLI that reads social sites for agents | honest fetch reports; stop rules; politeness limits; captions-only video reads | `research` |
| thedotmack/claude-mem (Apache-2.0) | a memory daemon fed by hooks | cost per finished outcome; waste by kind | `post-mortem` |
| ayghri/i-have-adhd (MIT) | a reply-shape mode | the pre-send check on pause messages; a "cause, then fix" warning | `corpus-flow`, `plan-split-dispatch`, a decision |
| addyosmani/agent-skills (MIT) | 26 lifecycle skills | the predict-three stop; restartable resume entries; review noise and doubt theater; source order; derived-path deletes; CLI and procedure rules; more gate-scan pragmas | `grill-me`, `corpus-flow`, `plan-split-dispatch`, `research`, `code-structure` rule 12, `docs/writing-skills.md`, `verify-brief` |
| affaan-m/ecc (MIT) | over 300 skills and hook packs | a hook wiring check; GateGuard's evaluation as evidence; a perimeter smoke idea | `check-skills`, a decision, `corpus/wiki/evals.md`, a vps-deploy brief |
| multica-ai/andrej-karpathy-skills | coding principles, unchanged since the last read | nothing new; the licence line corrected (README states MIT, no LICENSE file) | `ATTRIBUTION.md` |
| vercel-labs/agent-skills (MIT) | the two vendored guideline skills | `web-design-guidelines` now bundles its rules at the same pinned commit | `web-design-guidelines` |

Credits and pins: [ATTRIBUTION.md](../../ATTRIBUTION.md), the pins table and Influences.

## What landed, in order

- **`verify-brief` gate scan** (script): a `note` line listing the moves that get past a check
  without failing it, such as a suppression pragma, an empty `catch`, a placeholder,
  test-environment sniffing, a looser assertion, a raised timeout, a snapshot without its test,
  an edited Acceptance, or a gate that ran zero tests. `brief-auditor` reads every hit.
- **v0.81.0 `agent-guard`:** builders can't throw away uncommitted work or data: `git reset
  --hard`, `checkout --`, `restore`, `clean -f`, `stash drop`, a broad `rm -r`, container and
  volume removal, and SQL `DROP`, `TRUNCATE` or an unbounded `DELETE`.
- **`check-skills`** (script): every script a hook names exists, and agent sources name only
  the guard path.
- **v0.82.0 to v0.83.0 `brief-builder`:** a stop hook sends it back once when its report lacks a
  Status, Commits or Checks line, or a brief started on the board never reached `done/`. Test
  rules, a "Noticed, not touched" line and a Traps line in the report.
- **v0.84.0 house-style checklist:** the test rules, and a structural finding names its move.
- **v0.85.0 `diagnose`:** after two failed fixes on one premise, test the premise.
- **v0.86.0 `code-structure` rule 12:** a delete on a path the code builds checks the root, the
  depth and the owner first.
- **v0.87.0 `stocktake`:** adversarial scenarios move to `evals/scenarios/`; a skill 10% larger
  than at its last check is a finding.
- **`docs/writing-skills.md`** (docs): fix it below the skill first; write the procedure, not
  the workaround; a CLI a skill runs is non-interactive and machine-readable.
- **v0.88.0 `web-design-guidelines`:** upstream `5a37a63`, which bundles the rules it fetched.
- **v0.89.0 `research` and `post-mortem`:** two first-party skills, run by name.
- **v0.90.0 `wait-what` and `to-questionnaire`:** vendored from mattpocock/skills, run by name.
- **v0.91.0 the front door:** `grill-me`, `corpus-flow` and `plan-split-dispatch` rules;
  `brief-builder` batches; `security-audit` runs only when typed. The evals were skipped on
  the owner's word; [log.md](../log.md) says why.

## Calls recorded

On [decisions-agent-workflow.md](decisions-agent-workflow.md): `security-audit` runs by name
only (gstack's cut-skill measurements); no fact-forcing gate before a builder's first edit
(GateGuard: not confirmed, 40% more cost); no rule may demand a cause (i-have-adhd's own
regression); traps go where they are true. Three lessons for writing an eval case are on
[evals.md](evals.md).

## Weighed and left out

Not to be offered again unless the ground changes:

- **A seam review after a batch of briefs** (bmad-method): the per-brief checks were judged
  enough.
- **Personas, party mode and cold readers** (bmad-method): the cold read was dropped on
  2026-11-20, and personas clash with the plain style.
- **A plan template with frozen intent and EARS acceptance** (bmad-method): format churn across
  every repo's briefs.
- **A blind hunter with a finding floor** (bmad-method): asked-for findings get padded.
- **An open-asks mode** (claude-mem) and **automatic observations** (its daemon): a local
  service, telemetry on by default.
- **`/teach`** (mattpocock/skills): no use here.
- **Vendoring i-have-adhd, or its always-on injection:** about 1,700 tokens in every session
  and after every compaction; the pre-send check was the part worth taking.
- **Pre-action fact-forcing gates** (ecc's GateGuard): see the decision.
- **A second model to doubt the first** (addyosmani/agent-skills): the same as the library's
  blocked brief 22.
- **Understand-Anything's graph, wiki graph and tours:** `codegraph`, the corpus lint and
  `readme-docs` cover them, without a whole-repo token run.
- **Global installs, daemons, telemetry and self-updating hooks**, in every repo that ships one.

## Filed outside the library

- **vps-deploy:** a passive perimeter smoke check after a rollout (a dotfile, an env file or
  `/.git/HEAD` reachable; HSTS, CSP and cookie flags), from ecc's perimeter audit. A brief in
  that repo's corpus.
- **This library, brief 67:** which estate dependencies run install scripts, and whether
  house-style's harness should block them by default (addyosmani/agent-skills).

## Owner steps

1. Update the plugin to 0.91.1.
2. Run `node scripts/install-agents.mjs`: the new guard rules and the stop hook run only from
   the user-level copies.
3. The stop hook is unit-tested, not yet seen in a live run; watch the first brief run for a
   builder sent back with "not finished".
