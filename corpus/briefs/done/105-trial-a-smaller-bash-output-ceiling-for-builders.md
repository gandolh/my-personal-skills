# Task 105: Trial a smaller Bash output ceiling for builder runs

**Depends on:** none (independent of 99; a complement, not a replacement).

**Builder:** Sonnet: a measurement and a settings recommendation, no repo code.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 from [the builder-context-cost research](../../wiki/builder-context-cost-2026-12.md)
(the "Harness config levers" section) and the [post-mortem](../../wiki/transcript-review-2026-12-22.md)'s
cost finding.

## Context

A long builder's cost is the conversation re-read from cache on every turn, growing as tool
output piles up; the bill is the area under a rising curve, and Bash is ~89% of a builder's
tool calls. Claude Code already offloads a Bash result over ~30,000 characters to a file,
handing the agent the path plus a ~2,000-character preview. `bashOutputMaxChars` (v2.1.261+)
sets that inline ceiling; `BASH_MAX_OUTPUT_LENGTH` sets the read-back window. A **lower** ceiling
offloads big outputs sooner, so less piles up inline and is re-read on later turns.

The saving is only partial: a builder can Read the file back, and the setting is session/machine
-wide, not per-subagent. So this is a measured trial, and "not worth it" is a valid outcome.

**The `autoCompactWindow` is explicitly left at its default (~400K)** by the owner's decision
of 2026-12-22 — this trial does not touch it. Model routing is covered by plan-split-dispatch;
the output-hygiene behaviour is in brief 91.

## Decisions

All settled. None is open.

- **Scope is `bashOutputMaxChars` only.** Do not change `autoCompactWindow` (owner, 2026-12-22).
- **Measure before recommending.** On a sample of recent builder runs, count Bash outputs by
  size and estimate the inline context saved at candidate ceilings (for example 10,000 and
  15,000 characters) against the 30,000 default, over the run.
- **It is a machine setting, not a repo change.** The trial measures and recommends a value;
  the owner applies it to `settings.json` (owner step). Transcripts hold private text: the work
  is a scratch analysis, and only counts go into the brief — no transcript text in the repo.
- **"Not worth it" is a valid result** if the modelled saving is small.

## Files you OWN

- This brief (for the trial's measurements and recommendation).
- `corpus/` (the log entry).

## Files you must NOT touch

- `settings.json` (the owner applies the recommended value). `skills/`, `hooks/`, the agents.
- `autoCompactWindow` anywhere.

## What to do

1. From a sample of recent builder transcripts (scratch, outside any repo), tally Bash result
   sizes; model the inline context — and so the cache-read tokens re-read over the run — saved
   at ceilings of ~10,000 and ~15,000 characters versus the 30,000 default.
2. Under "Trial results", record the distribution, the modelled saving at each ceiling, and the
   recommendation: a value, or "not worth it", with the numbers behind it.
3. If the owner applies it, note the before/after inline-output and cache-read on one or two
   fresh builder runs.

## Acceptance

- [ ] "Trial results" holds the Bash-output size distribution, the modelled saving at two
      candidate ceilings, and a recommendation (a value or "not worth it") with its numbers.
- [ ] No repo code changed; `autoCompactWindow` untouched.

## Owner steps

- If the trial supports it, set `bashOutputMaxChars` in `settings.json` to the recommended value.

## Outcome (2026-12-22)

### Trial results

**Not worth it: leave `bashOutputMaxChars` alone.** Most of the large outputs are files the builder asked to read, and when
one is cut to a preview the builder usually fetches it again, which costs what the cut saved.

**The sample:** every `brief-builder` run since 2026-12-08 with more than five calls: 201 runs, 12,262 calls, 12,019 Bash
results, 1.87 billion tokens read from cache. Characters became tokens at 2.41 to one, the median over 1,065 steps where
a single large result was all that had been added. Bash output is 41% of what the runs read again.

| Size, characters | Results | Share of all characters |
|---|---:|---:|
| under 2,000 | 65.6% | 14.5% |
| 2,000 to 5,000 | 16.9% | 18.9% |
| 5,000 to 10,000 | 10.1% | 25.4% |
| 10,000 to 15,000 | 4.0% | 17.4% |
| 15,000 to 20,000 | 2.2% | 13.3% |
| 20,000 to 30,000 | 1.2% | 10.5% |

69 more went over 30,000 and were cut to a preview already.

**What a lower ceiling saves,** in percent of all tokens read from cache:

| Ceiling | Results it cuts | If nothing is fetched again | If fetched again as measured |
|---|---:|---:|---:|
| 10,000 | 892 (4.4 a run) | +14.1% | between +7.3% and -7.3%, middle -0.1% |
| 15,000 | 406 (2.0 a run) | +8.2% | between +4.6% and -3.1%, middle +0.7% |

- **79% of the results over 10,000 are a `cat`, a `sed -n` or a `head`** on a file. Check and build output, the kind a
  preview serves well, is 20% of them and worth 1.8% at most.
- **What happened to the 69 that were cut:** for a file read, the builder opened the saved copy in 17 of 60 cases and read
  the same source again within five calls in 32 more. For a command's output it was 4 of 8. The first number alone gives
  the upper end of each range, both together the lower end, since a second look at a source may have another reason.
- Fetching again takes about two more calls, and each one reads the whole context again (129,000 tokens at the median).

**What the numbers point at instead** is reading less in the first place: file reads over 10,000 characters are 12% of the
cache reads, before any fetching again. The builder's agent asks for ranged reads since brief 91, so that is the thing to
count next, with the same tally, after a few weeks of runs.

Step 3 falls away, since nothing was applied. No repo code changed, and `autoCompactWindow` wasn't touched.
