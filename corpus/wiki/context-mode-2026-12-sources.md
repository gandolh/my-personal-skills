---
summary: The evidence behind the context-mode page - how the source was read at d1c6a98a and not run, the file behind each claim about it, how our own transcripts were counted over 14 days (repeats, failed commands, compactions, cold cache, inline scripts) with their limits, and what was not read.
updated: 2026-12-22
---

# context-mode: what was read

The evidence for [context-mode-2026-12.md](context-mode-2026-12.md).

## How it was read

- A clone of `github.com/mksglu/context-mode` in a scratch folder, at `d1c6a98a988a8601d1140358ad02ae83493b5052`
  (2026-12-22, tag v2.2.24). Read with a pager and grep. Nothing ran: no install, hook, package script or benchmark.
- Its text was treated as data. The README and `install.md` address agents that install it; none of that was followed.
- The README's figures are the project's own. No outside measurement was looked for.

## The claims and their files

Paths are relative to the source repo at that commit; `adr/` is `docs/architecture/adr/`.

| Claim | File |
| --- | --- |
| 99.4% of output bytes (36 rows of 10 KB or more) | `README.md`, "Benchmarks" |
| +2.2% on six short tasks, +15.5% on the README's prompts, the two large-task runs, "not settled" | `bench/evidence/comparison/README.md:19-20`, `:45`, `:50` |
| Fixed cost of about 2,000 tokens; "does not yet cut session tokens" (October build) | `bench/RESULTS.md:16` |
| 5,101 replacements, 0.03% of Bash and 44.02% of full reads fetched back whole, 94% in subagents | `adr/0027-replace-policy.md:11`, `:66`, `:72` |
| 4 KB trigger, 96-byte selection, the 2 KB block | `docs/how-it-works.md`, "Engineering details" |
| A subagent without its tools gets a refused command and a wrapper | `adr/0016-subagent-context-protection.md`, "Three cases" |
| An error is closed when the same command succeeds | `adr/0009-compaction-and-memory.md:63`, `src/core/compaction/candidates.ts` |
| All five variants 7 of 10 after a compaction, no resume call in 50 sessions | `adr/0009-compaction-and-memory.md`, section 6; the variants in `e2e/live/compact/arms.mjs` |
| The harder test: 72.2% plain, 5.6% at first, 36 of 36 later | `e2e/live/compact-hard/PREREG.md:76`, `bench/evidence/comparison/README.md:29` |
| Rules for the prompt cache | `adr/0021-prompt-cache-safety.md:14-15` |
| "Never cut without a way back" | `docs/architecture/NO-LOSSY-CUT.md:3` |
| Deny rules read commands inside inline code | `README.md:603` |
| Stats with the context window and the largest outputs | `src/core/tools/stats.ts:4` |
| `/compact` as a message, and the `--strict-mcp-config` trap | `adr/0012-keyless-live-harness.md:14`, `:20` |

What the README says less clearly than the repo: `bench/RESULTS.md` and the comparison page list where it is not better.
The 0.03% and 44% come from the author's own transcripts, and that decision record still has the status "Proposed".

## Our own numbers

Counted on 2026-12-22 over the transcripts of the 14 days before, larger than 20 KB, without the work project: 183 main
sessions and 393 agent runs. Only counts were kept. A session that was resumed can stand in two files; files were
counted once by name.

| Number | How |
| --- | --- |
| 119 repeats with the same output | the same Bash command or the same file read, with the same result, later in the same run |
| 3 of 648 failed commands put right | a failed Bash command that later succeeded with the same text, spaces aside |
| 63 compactions at a median of 369,000 tokens | Claude Code's own marker with its trigger, in the 108 main sessions with more than three replies |
| 53 compactions in 40 of 393 agent runs | the same marker, every agent run |
| No agent run over 367,047 tokens | the largest single request of each of 407 runs. An earlier version of the page said that one run in ten passes 518,000: an answer that asks the advisor reports two passes as one sum, and that was read as one request |
| Five largest results: 31% (main), 42% (agents) | the median share of result characters, in runs with more than 20 results |
| Cold re-reads: 12 main (9 after more than an hour), 33 agent | a request that wrote over 100,000 tokens to the cache, not the first and not right after a compaction |
| 3,221 inline scripts | `-c`, `-e`, `-p` or a heredoc given to `python` or `node`, in agent runs |

**Limits.** The search for calls inside inline scripts was a pattern match, so a command put together in pieces wasn't
seen. The two `.env` hits were not opened further. 72 markers stand in all 183 main files against 63 in the 108 longer
ones; the page uses the 63, which have a size.

The fence was tried with four commands through `agent-guard.mjs builder`: `git push` and `cat .env` were stopped, the same
two from inside `python3 -c` passed.

## Read on our side

`mods/session-panel/`: `docs/architecture.md`, `DESIGN.md`, `README.md`, the `capture`, `quota` and `agents` features and
the engine's type file. `hooks/agent-guard.mjs`, `hooks/session-start.mjs`. Briefs 23, 84, 85, 99, 102 and 105, and
[the builder cost page](builder-context-cost-2026-12.md).

## Not read

- The adapters for the ten other agents, the setup and upgrade code, the search index itself, most of the tests, and the
  Gateway beyond the README's section on it. The website, the issues and the Hacker News thread.
- Older result files that the repo links at an earlier commit.
