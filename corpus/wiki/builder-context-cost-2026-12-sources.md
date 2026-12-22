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
- The Claude Code docs on subagent context management, output limits, output styles, and the default subagent model — this is the UNVERIFIED item below.
- `agent-sources/brief-builder.md` was not audited line by line (brief 91 owns that).

## UNVERIFIED (open)

- Whether Claude Code exposes any **subagent** context control we could use (an output-size
  cap, an output style, a per-agent context limit, or a builder-default model). Needs the
  Claude Code docs or the `claude-code-guide` agent; deferred because the machine was over
  its agent cap on 2026-12-22 (9 agents already running).

## Where the sources may move

- The internal briefs will move `todo/` → `done/` as 91 and 99 are built; follow the number.
- The bundled `claude-api` guidance is re-cached periodically; its feature names and the
  ~150K compaction trigger can change. Re-check before relying on a number.
