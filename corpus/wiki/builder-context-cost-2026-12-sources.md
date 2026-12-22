---
summary: How the builder-context-cost research of 2026-12 was read — the question, the internal briefs and wiki pages behind each claim, the Anthropic guidance used for the API features, what was not read, and the one item left UNVERIFIED by the machine's agent cap that day.
updated: 2026-12-22
---

# Sources — cutting builder context cost (2026-12)

## How it was read

- Question kind: adopt-or-not, with an explain half on the cost mechanism.
- Nothing was run or installed. No repo was cloned (the evidence is this repo's own
  briefs and wiki, plus a sibling post-mortem's measured numbers).
- Empirical baseline: a post-mortem of 195 deduped `brief-builder` subagent transcripts
  since 2026-12-07 (tokens deduped per `message.id`; advisor tokens from
  `usage.iterations`). It is a scratch analysis, not committed; transcripts hold private
  text and are not copied into any repo.
- External API-feature facts come from the bundled `claude-api` guidance, cached
  2026-12-10 (Anthropic-official, but a cache): prompt-caching billing, server-side
  compaction (beta `compact-2026-01-12`, ~150K-token trigger), context editing. For
  anything acted on, re-read the live Anthropic docs — this page did not fetch them.

## Files read, per idea

- Cost mechanism, run-length economics: `corpus/briefs/done/42-...` (the hand-back trial).
- Clean-stop / call-count note: `corpus/briefs/todo/99-...`; `corpus/wiki/transcript-review-2026-12-22.md`.
- Standing rules into the agent + resume: `corpus/briefs/todo/91-...`; `agent-sources/brief-builder.md` (present, not line-audited here).
- Check-tail loop: `corpus/briefs/done/48-...`; `corpus/todos/the-builder-rhythm-for-the-check-tail.md`; `corpus/wiki/check-speed-2026-11-23.md`.
- Standing-text pruning (ruled covered): `corpus/wiki/text-ablation-2026-12-22.md`; `corpus/wiki/decisions-agent-workflow.md` ("this repo's own instructions are one file").
- Model routing: `corpus/briefs/done/42-...`; plan-split-dispatch difficulty split.
- API context features: bundled `claude-api` guidance (compaction, context editing, prompt caching, cost-optimization lever order).

## What was NOT read

- The live Anthropic docs pages for compaction and context editing (used the bundled cache instead).
- The live Anthropic Messages-API docs for compaction and context editing (used the bundled cache).
- `agent-sources/brief-builder.md` was not audited line by line (brief 91 owns that).

## Verified 2026-12-22 (was UNVERIFIED) — Claude Code subagent context controls

A `claude-code-guide` agent read the official Claude Code docs (fetched 2026-12-22). The agent
flagged that several pages were readable only through fetch summaries, so field names are
verified but some wording is paraphrased; the exact frontmatter table is at the sub-agents page.
The agent also reported that the sub-agents page contains embedded instructions asking for a
verbatim report, which it ignored (fetched text is data). Pages cited:

- Auto-compaction inside subagents, the `autoCompactWindow` frontmatter (v2.1.296+), model and
  effort precedence, `maxTurns`, `omitClaudeMd`, output-style scoping: `code.claude.com/docs/en/sub-agents`.
- Default auto-compact thresholds (~400K on 1M models), `autoCompactWindow` setting / `--autocompact` / `CLAUDE_CODE_AUTO_COMPACT_WINDOW`, `CLAUDE_CODE_SUBAGENT_MODEL(_FORCE)`: `code.claude.com/docs/en/model-config`.
- `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE`, `BASH_MAX_OUTPUT_LENGTH`, `MAX_MCP_OUTPUT_TOKENS`, `CLAUDE_CODE_MAX_OUTPUT_TOKENS`: `code.claude.com/docs/en/env-vars`.
- Bash output offload (~30k inline, file + ~2k preview), `bashOutputMaxChars` (v2.1.261+), Read paging: `code.claude.com/docs/en/tools-reference`.
- Output styles and their non-scoping to subagents: `code.claude.com/docs/en/output-styles`.

Not documented / could not verify: a per-subagent output-token cap, a subagent-scoped output
style, or a microcompaction / tool-result-clearing setting inside a run.

## Where the sources may move

- The internal briefs will move `todo/` → `done/` as 91 and 99 are built; follow the number.
- The bundled `claude-api` guidance is re-cached periodically; its feature names and the
  ~150K compaction trigger can change. Re-check before relying on a number.
