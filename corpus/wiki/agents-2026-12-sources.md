---
summary: How the agents research of 2026-12-29 was read - the week's transcripts counted by agent type and by job, the agent definitions at commit 1ecbb0e, and the controller's own rule files for writers and drawers. Says what was counted how, and what was not read.
updated: 2026-12-29
---

# Sources of the agents research (2026-12)

The page it belongs to: [agents-2026-12.md](agents-2026-12.md). Nothing was run except the scripts that count.

## The transcripts

- The same scan as [the transcript review of 2026-12-29](transcript-review-2026-12-29.md): every agent run from
  2026-12-22 16:00 to 2026-12-29 19:20, 599 of them. The type of each is in the small file Claude Code keeps beside
  an agent's transcript.
- A general-purpose run was put under a job by the short description its sender gave it: "Write briefs", "Draw",
  "Sweep", "Backlog triage". The 47 test agents were told apart by their one or two calls and by what they were
  asked.
- Cost is counted for the 549 runs of the sessions that hold the brief runs. The other 50 are the 47 test agents and
  a few builders of sessions started elsewhere.
- For each writer and drawer the first message was read: its length, and the files it names.
- For each auditor the last report was read, and its first line. "Named something to repair first" is a search of
  the report's first 500 characters for words like "hold the push" and "before the deploy", checked by reading the 50
  first lines. It is between 8 and 11.
- A builder's calls by kind come from its commands: a command that sleeps is a wait, one that runs a check, a test,
  a build or an install is a check, one that rewrites a file is an edit, and the rest read.

## The library, at commit 1ecbb0e

- `agent-sources/brief-writer.md`: what the caller gives, the seven rules, the fence, the report.
- `agent-sources/brief-auditor.md`: the report's shape, with its first line.
- `agent-sources/screen-capturer.md`: what the caller gives, and the fence by a marker file.
- `skills/draw-first/SKILL.md`: who draws, and the steps.
- `hooks/agent-guard.mjs`: the five modes, and the marker file of the capturer.
- `scripts/ship-brief.mjs`: what it does with the auditor's line.
- `scripts/install-agents.mjs`: the list of installed agents.

## The controller's own files

Read on the machine and not copied: the rules for the writers of one day, one order for a drawer, and the three
copies of the script that files drafts. Tasks 167 to 169 say again, in their own words, what those files asked for.

## Not read

- Whether the drafts became good briefs, and how often a brief written by a batch writer was repaired later.
- How often a builder's work was repaired, by model.
- Any week but this one. Three backlog days in one week is more than usual, so the share of the writers is high.
