---
summary: Research into cutting the context/cache-read cost of long brief-builder runs. We learned the cost is context that piles up during a run, re-billed every turn; the main levers are behavioural and already filed (briefs 42, 48, 91, 99). The API's own context features (compaction, context editing) belong to the Claude Code harness, not to a subagent, so they are not ours to configure. One open item needs a harness-docs read.
updated: 2026-12-29
---

# Cutting builder context cost (2026-12)

We learned that a long builder's cost is the conversation re-read from cache on every
turn, growing as tool output piles up — not the standing prompt. You should finish the
behavioural work already filed (99 then 91, with 48 done); the harness also exposes a few
per-subagent config knobs (a lower `autoCompactWindow`, a cheaper subagent model, a smaller
`bashOutputMaxChars`) worth a trial on top.

## The cost mechanism (explain)

Each model turn re-sends the whole conversation; cached bytes are billed at the cache-read
rate, uncached at the write rate (Anthropic prompt-caching guidance, bundled claude-api,
cached 2026-12-10: "any byte change in the prefix invalidates everything after it";
cache-read $0.20/MTok on Opus). A builder's context starts small (~31k on turn one) and
grows as each Bash/Read output is kept and re-read on every later turn. So total cache-read
is the area under a rising curve: a run twice as long costs about four times as much to
re-read (brief 42). Measured on our own runs: cache reads are ~60% of a subagent's token
spend (brief 42); of 189 builder runs since 2026-12-07, the one-in-five that pass 100 calls
read 69% of all tokens (brief 99; same figure in the 2026-12-22 post-mortem). The lever is
therefore tool-call count and per-output size, not the starting text.

## Map: each lever against what we already have

| Lever | Nearest thing here | Verdict |
|---|---|---|
| Stop a long run at a clean point, hand off "part N of M" | brief 99 (filed, settled: call-count hook notes at 90/130) | **covered — ship it** |
| Standing rules in the agent + `progress.md` for cheap resume | brief 91 (filed, settled) | **covered — ship it** |
| Check-tail loop: read the kept log, don't re-run the gate | brief 48 (done); check-speed 2026-11 | **covered — done** |
| Output hygiene: targeted reads over full dumps, batch checks | partly brief 48; not yet a standing agent rule | **adapt — fold into 91** |
| Prune standing agent text (CLAUDE.md etc.) | text-ablation (done, v0.97.1) | **covered — no quality cost, tiny $** |
| Controller splits a clearly-long brief before dispatch | plan-split-dispatch rule 3b | **covered** |
| Route more builder work to Sonnet | plan-split-dispatch difficulty routing | **covered — see below** |
| Claude Code per-subagent config: `autoCompactWindow`, `model`, `maxTurns`, `bashOutputMaxChars` | nothing set for the builder | **adapt — trial, see below** |
| Messages-API compaction/context-editing betas | nothing | **no — not reachable in the harness** |

## The judged ideas

### Behavioural levers — already the right answer (adopt what's filed)
The dominant, in-our-control lever is to make runs shorter and lighter: stop at a clean
point before the context is huge (99), resume cheaply when a run dies (91's `progress.md`),
and stop re-reading logs (48). The 2026-12-22 post-mortem re-derived exactly these from a
fresh read, which is independent support. Cost to adopt: 99 and 91 are already specced and
small; no new standing-context cost. One addition worth folding into 91 while it is open:
a one-line output-hygiene rule (prefer a ranged read or `grep`/`head` over a whole-file
dump; batch independent shell checks into one call; keep a check's pass/fail line, not its
whole log). It attacks the per-output half of the curve and costs a line.

### Harness config levers (Claude Code) — verified 2026-12-22
A `claude-code-guide` agent read the Claude Code docs (fetched 2026-12-22; some pages read
through fetch summaries, so field names are verified but some wording is paraphrased — see the
sources page). What we *can* set for the builder subagent:
- **`autoCompactWindow`** (subagent frontmatter, v2.1.296+; or globally via the setting,
  `CLAUDE_CODE_AUTO_COMPACT_WINDOW`, or `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE`, which the docs say
  applies to subagents). A 1M-model subagent compacts near ~400K by default (~367K observed —
  our builders' peak). A lower window caps peak context but trades detail and a summarisation
  cost each time; it pairs with brief 99, which tries to *stop before* a compaction. **Adapt:
  a trial, a backstop under 99, not a replacement for it.**
- **`model` per subagent** (`model: sonnet`/`haiku`, or `CLAUDE_CODE_SUBAGENT_MODEL`): the
  config form of the Sonnet routing below. **Covered** by plan-split-dispatch.
- **`maxTurns`**: caps turns but returns partial output abruptly — brief 99's graceful stop is
  better. **No.**
- **`bashOutputMaxChars` / `BASH_MAX_OUTPUT_LENGTH`** (session/machine settings): Bash already
  offloads output over ~30k chars to a file with a ~2k preview; a lower ceiling offloads sooner,
  so less piles up inline. **Adapt:** a machine-settings trial; partial, since a builder may
  Read the file back.
  **Tried 2026-12-22: not worth it** ([brief 105](../briefs/done/105-trial-a-smaller-bash-output-ceiling-for-builders.md)).
- **`omitClaudeMd`**: would drop the root CLAUDE.md from the builder's context, but the
  text-ablation showed it is load-bearing (it asks for `npm run check` and the commit). **No.**
  **Yes since 2026-12-29** ([brief 165](../briefs/done/165-a-builder-starts-with-16000-tokens-less.md)). A trial that day
  showed that it also leaves out the main session's memory index, about 5,300 tokens, and that the `CLAUDE.md` of a
  folder below the session's still arrives when the agent reads a file there. The builder's own rule 2 has it read the
  repo's `CLAUDE.md`, so the check and the commit stay asked for.
- **Output styles are not subagent-scopeable** (docs: other subagents run their own system
  prompt), so terseness must live in the agent's body — which confirms the brief-91 output-
  hygiene line is the right home. **Covered by 91.**

### Messages-API betas — not reachable in the harness (no)
The Messages API can also shrink context with server-side compaction and context-editing
(tool-result clearing) betas, but those are request-level flags the *client loop* sets; our
builders run inside Claude Code, which owns that loop, so we cannot set them. The harness's own
`autoCompactWindow` above is the reachable equivalent. Claude Code already auto-compacts long
builds (14 of 38 long runs compacted mid-run — brief 99).

### Model routing — a real lever, already governed, with a quality tradeoff
Sonnet costs half of Opus ($2/$10 vs $4/$20) and in the month's data Sonnet builders made
fewer calls (85 median) than Opus (164) — brief 42. The text-ablation ran Sonnet builders
at 19/20 on two detailed briefs, so Sonnet is not obviously worse on well-specified work.
Routing more builder work to Sonnet is governed by plan-split-dispatch's difficulty split;
pushing the Opus/Sonnet line is a quality-vs-cost taste call for the owner, not a new
mechanism. Covered.

## Weighed and left
- **Spawning a sub-agent to offload a search and return only the conclusion:** the
  brief-builder cannot start sub-agents by design; dropped.
- **A per-subagent output-token cap or a subagent-scoped output style:** not offered by Claude
  Code (verified 2026-12-22). `CLAUDE_CODE_MAX_OUTPUT_TOKENS` is per-request and session-wide,
  not per-subagent.
- The earlier UNVERIFIED item is now answered — see Harness config levers above.
