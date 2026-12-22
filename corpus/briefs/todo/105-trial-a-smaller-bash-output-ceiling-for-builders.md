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
