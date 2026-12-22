---
summary: Research into cutting the context/cache-read cost of long brief-builder runs. We learned the cost is context that piles up during a run, re-billed every turn; the main levers are behavioural and already filed (briefs 42, 48, 91, 99). The API's own context features (compaction, context editing) belong to the Claude Code harness, not to a subagent, so they are not ours to configure. One open item needs a harness-docs read.
updated: 2026-12-22
---

# Cutting builder context cost (2026-12)

We learned that a long builder's cost is the conversation re-read from cache on every
turn, growing as tool output piles up — not the standing prompt. You should finish the
behavioural work already filed (99 then 91, with 48 done), because the API-level context
features are the harness's to run, not a subagent's to set.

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
| API compaction (beta) / context editing (tool-result clearing) | nothing | **no — not ours to set (see below)** |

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

### API context features — exist, but not reachable from a subagent (no)
The Messages API can shrink a long context two ways: server-side **compaction** (beta
`compact-2026-01-12`, summarises earlier context near a ~150K-token trigger) and **context
editing / tool-result clearing** (drops old tool results). Both are request-level features
the *client loop* sets. Our builders are Claude Code subagents: we do not own their request
loop, so we cannot set a beta header or a clear policy for them. Claude Code already manages
their context itself and auto-compacts long runs (14 of 38 long runs were compacted mid-run
— brief 99), which is why the levers we can pull are behavioural. Verdict: not adoptable as
an API change; it is the harness's job.

### Model routing — a real lever, already governed, with a quality tradeoff
Sonnet costs half of Opus ($2/$10 vs $4/$20) and in the month's data Sonnet builders made
fewer calls (85 median) than Opus (164) — brief 42. The text-ablation ran Sonnet builders
at 19/20 on two detailed briefs, so Sonnet is not obviously worse on well-specified work.
Routing more builder work to Sonnet is governed by plan-split-dispatch's difficulty split;
pushing the Opus/Sonnet line is a quality-vs-cost taste call for the owner, not a new
mechanism. Covered.

## Weighed and left
- **A context-editing config for builders:** no subagent hook to set it; dropped.
- **Spawning a sub-agent to offload a search and return only the conclusion:** the
  brief-builder cannot start sub-agents by design; dropped.
- **UNVERIFIED (needs a harness-docs read):** whether Claude Code exposes any *subagent*
  context setting we could use — an output-size cap, an output style, a per-agent context
  limit, or a default builder model. This is the one open, possibly-actionable external
  item; it needs the Claude Code docs, not memory. Deferred by the machine's agent cap on
  the research day.
