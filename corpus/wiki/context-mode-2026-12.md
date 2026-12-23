---
summary: What the session-panel mod and the hooks can take from context-mode (a plugin that keeps tool output out of the context, Elastic License 2.0, read at d1c6a98a on 2026-12-22) - don't install it, take three ideas (how full the context is in the pane, how full each agent is, a fence that reads inline scripts), with our own transcripts measured against each of its mechanisms.
updated: 2026-12-22
---

# context-mode, read 2026-12-22

**We learned** that context-mode cuts the bytes of large outputs very well, but its own tests don't show a cheaper
session, and the class of output it handles best is a small one in our runs. **You should** leave it uninstalled and take
three ideas: show how full the context is, show the same for each agent, and let the builder's fence read inline scripts.

The owner asked on 2026-12-22 what the `session-panel` mod could take from it. It was read at commit `d1c6a98a`
(v2.2.24, the same day), and nothing from it ran. Its licence, **Elastic License 2.0**, isn't an open-source one, so this
page has ideas in our own words and no code or text of theirs. Its paths, what wasn't read and how our numbers were
counted: [the sources page](context-mode-2026-12-sources.md).

## What it is

Hooks and an MCP server with nine tools, for eleven coding agents. An output over 4 KB goes whole into a local SQLite
index, and Claude gets a stub of under 200 characters with a search call for the rest. A large file read or a web fetch is
refused, with a tool to use instead. A journal of prompts, edits and errors gives Claude a 2 KB block after a compaction.
The same author sells a hosted Gateway, which sends every request through their server.

## Should we install it? No

- **No proven saving.** The headline, 99.4%, is bytes of single outputs. In whole sessions against plain Claude Code it
  cost 2.2% more on six short tasks (Opus 5.5, 48 pairs, cheaper in 23) and 15.5% more on its README's own prompts (20
  pairs). On large tasks one run used 19.6% more tokens and a later one 3.8% fewer; its authors call that not settled.
  These runs are from October, on earlier builds; no newer whole-session runs were found.
- **It bets against how we read.** In 5,101 of its replacements, Claude fetched the whole output back after 0.03% of the
  cut Bash outputs and 44% of the cut file reads. In our builder runs 79% of the results over 10,000 characters are file
  reads, done through Bash ([brief 105](../briefs/done/105-trial-a-smaller-bash-output-ceiling-for-builders.md)).
- **It costs every session** about 2,000 tokens of tool descriptions, and keeps a second copy of prompts and outputs on disk.
- **Our builders don't have its tools,** so they would get its fallback: a refused command and a wrapper to run instead.

## The map

| context-mode piece | Nearest piece here | Verdict |
| --- | --- | --- |
| Stats: context window, largest outputs | the quota rows; a token count in a status line | **idea 1, adapt** |
| The same output budget for every subagent | the Agents tab, tokens only on an agent's own page | **idea 2, adapt** |
| Deny rules that also read `python -c` and similar | `agent-guard.mjs`, which reads shell and not inline scripts | **idea 3, adapt** |
| Replace a large output with a stub and a search call | Claude Code's own cut at 30,000 characters; brief 105 | no, measured |
| State block after a compaction | corpus log, run ledgers, `session-start` hook | not now, see below |
| "An error is open until the same command succeeds" | the failed calls in the Files tab | no, measured |
| Store an unchanged source once | none | no, measured |
| Prompt-cache rules: nothing sent to the model changes mid-session | our hooks and the one tool send fixed text | covered |
| "Never cut without a way back" | the note in the pane, brief 105's saved copies | covered |
| Code Mode: write a script that prints only the answer | the builder's output rule (brief 91) | covered |
| Nine tools, search index, doctor, setup for eleven agents | none | no; another product |
| Live tests on a subscription, rules fixed before the run | [evals](evals.md), the text ablation | covered; one trick below |

## The judged ideas

All three were filed on the owner's yes, on 2026-12-22: tasks [108](../briefs/done/108-the-pane-shows-how-full-the-context-is.md),
[109](../briefs/todo/109-a-working-agents-row-says-how-full-it-is.md) and
[110](../briefs/done/110-the-builders-fence-reads-inline-scripts.md).

### 1. How full the context is, in the pane (adapt)

A third row beside `5h` and `Week`: how close the conversation is to its next compaction. Pressing it shows what fills
the window, by kind and by tool, with the five largest results.

- **Why:** in 14 days, 63 compactions hit our main sessions. All 63 were automatic, at a median of 369,000 tokens. A
  status line shows a token count, but not where the limit is. The five largest results hold 31% of a main session's
  result text (median), so a short list says a lot.
- **Better than the original:** a mod can ask Claude Code itself (`$.session.usage()`), which counts by category and tool.
  context-mode has to estimate from bytes, and only for what passed through it.
- **One mark more:** the same call says whether the prompt cache is still warm. After an hour away the next message reads
  everything into the cache again: 9 times in 14 days, about 146,000 tokens each. The row can go dim when it is cold.
- **Cost:** no tokens. The plain reading is free and `quota.service.ts` already makes that call; the breakdown has a local
  mode that sends no request. The size of each result has to be added to what `capture` records.
- **Checked when it became a brief:** the breakdown names the limit itself (`autoCompactThreshold`, 367,000 that day). The
  plain reading's percentage is of the model's full window, so it can't be used.
- **Built** in brief 108, session-panel 1.3.0. The engine measures a session at the end of a turn and not at each answer, so
  the pane also reads the count when the main conversation calls a tool.

### 2. How full each working agent is (adapt)

The same share on a working agent's row, coloured from 75% like the quota. Today the tokens are one click away.

- **Why:** 40 of 393 agent runs were compacted, 53 times in all, at about 367,000 tokens. Runs over 100 calls
  read 69% of all tokens ([brief 99](../briefs/done/99-a-long-build-stops-at-a-clean-point.md)). The builder is
  now told to stop; the owner still can't see which one is about to be compacted.
- **Cost:** no tokens. The engine's agent list already has `tokenCount`. Its `contextWindowSize` is the model's
  full window, so the limit comes from the session's own reading.

### 3. The builder's fence reads inline scripts (adapt)

`git push` and `cat .env` are stopped. The same push through `python3 -c`, or a `.env` opened from Python, passes: tried
on 2026-12-22 with invented input. context-mode matches its rules against strings inside inline code as well.

- **Why:** agents wrote 3,221 inline Python and Node scripts in 14 days, so this is a normal way to work. None pushed or
  killed a process, one ran `git rm`, and two named a `.env` path. So it closes a gap before it costs something.
- **Cost:** a rule and its tests in `agent-guard.mjs`. Only a string that is a command or a path counts, or a script that
  writes documentation about `.env` would be stopped. A command the script puts together while it runs stays out of reach.
- **Built** in briefs 110, 113 and 114. As of v0.104.3 the fence reads inline scripts, `mise exec`, `flock`, a `.sh`
  script that is given a command, and a program in a variable that the same line sets (`H=heavy.sh; $H git push`). It can't
  see a variable inside `bash -c "…"` or `eval`, what a script does inside itself, a wrapper that isn't a `.sh` file, or
  `watch`, `parallel` and `find -exec`.

## Weighed and left

- **Cutting output:** brief 105 modelled it. Check and build output, the part a stub serves well, is worth 1.8% at most.
- **Open errors:** of 648 failed commands, 3 were later put right by the same command. Claude changes the command, so
  nearly every error would stay on the list for good.
- **Repeats:** 119 repeats with the same output in 30,700 Bash and Read calls, about 7,700 characters in all. Nothing to
  save.
- **The block after a compaction:** in their simple test every variant scored 7 of 10, the one with only Claude Code's own
  summary too. In a harder one, with facts that stood only in a large output whose file was gone, plain Claude Code got 72%,
  the first version 6% and the reworked one 100% (36 of 36). That is real, but our files are still there after a
  compaction, and the corpus and the ledgers hold the state. If a session does lose something, a mod has a cleaner way: the
  engine's `session.compact` event would let it tell the summary what to keep. In two tries
  with `/compact` that event never reached a mod, so it can't be built today.
- **Search over past sessions:** the wiki, the log and memory answer that, and transcripts hold private text.

## Found on the way

- **A gate just over five minutes costs a full re-read.** Agents' prompt cache lives five minutes. 20 of their 33 cold
  re-reads came after a Bash call with a pause longer than that; the median pause of the 33 was six minutes. All 33 are
  8.6% of what agents write to the cache. A gate in two parts under five minutes each avoids it.
- **A compaction can be tested without a person:** `claude -p` with stream-json input takes `/compact` as a later message.
  Useful for testing idea 1. `--strict-mcp-config` drops the MCP server of a plugin loaded with `--plugin-dir`.
