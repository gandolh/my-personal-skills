# my-personal-skills corpus: rules

This directory is the project's wiki and work tracker, kept by the LLM. The
owner curates sources and asks questions; you write the synthesis and track
the work. The repo is public: write for a stranger reading it on GitHub, with
no personal details.

`npm run check` from the repo root fails on every mechanical corpus rule
(frontmatter, the generated catalog, brief names and numbers, the `blocked/`
lines, done and superseded briefs staying as they are, links, page length),
and its message names the fix. This page holds what it can't check.

## Retrieval budget

1. Read `index.md` first and triage on the `summary:` lines.
2. Open at most 2-3 wiki pages. Needing a fourth means a page straddles two
   topics or a summary is vague. Fix that instead of reading more.
3. Don't read `briefs/` or `todos/` wholesale. `wiki/status.md` has the
   snapshot. Open a brief only for the spec behind a specific piece of work.

## Briefs

- Finished work moves from `briefs/todo/` to `done/` with an outcome note. Work
  later undone moves to `superseded/` with a note on top.
- Work that waits on something outside the work goes in a `blocked/` folder,
  its condition one short line someone can check. Never start a blocked brief;
  the owner says when it moves. This is separate from brief-board's Blocked
  status.

## When things disagree

The skill files win over a wiki claim: verify a path or section before acting
on it. A `done/` brief wins over the wiki until the wiki catches up.
`wiki/decisions.md` wins over `wiki/status.md`; changing a recorded decision
needs an explicit revisit and a `log.md` entry.

## Skill changes

- The version bump is checked; you choose its size (a patch for a fix, a minor
  for a new rule or skill). The commit message ends with the version:
  `feat(corpus-flow): blocked briefs and todos -> v0.34.0`.
- Before a minor bump that changes a front-door skill's description or rules
  (`orchestrate`, `corpus-flow`, `plan-split-dispatch`, `grill-me`, `improve`),
  run the evals by hand and record the pass rates in `wiki/evals.md`. They cost
  money, so never on a patch. See `evals/README.md`.
- Text an agent reads follows [the skill-writing rules](../docs/writing-skills.md).
  Absolute dates; one concept per page.

## Hard rules

- **No pushes.** Commit locally. The owner pushes.

## brief-board

Brief progress goes on brief-board. Run `brief-board guide` before you start
or resume a brief, and follow it. Until the owner's first sync puts this repo
on the board, skip the board and say so in the hand-back.
