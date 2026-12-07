---
name: post-mortem
description: Look back over one or more Claude Code sessions from their transcripts and say what went wrong, what it cost and what to change. Questions first until there is one problem statement, then seven read-only lenses (skill timeline, plan adherence, repeated work, stumbles, quality evidence, conflicting requests, cost and time), each finding cited to a transcript line and each number computed from the transcript, never guessed. Ends in fixes ranked by where they land (a check, a hook, a skill, a brief). Run as /post-mortem. Not for why code is the way it is (why) or for a live bug (diagnose).
disable-model-invocation: true
---

# Post-mortem

A session went badly, cost too much or kept repeating itself: this finds out why
from the transcripts, not from memory. The owner runs it by name. It reads and
reports; it changes nothing until the owner picks a fix.

## 1. Intake

Ask one question per message until one sentence says what went wrong, in which
session or run, and what "better" would have looked like. Find what the
transcripts can answer yourself; ask only what they can't (what the owner
expected, what was said outside the session). Done when: the owner agrees with
the problem statement.

## 2. Find the transcripts

Claude Code keeps one `.jsonl` per session in its projects folder, under a folder
named for the workspace path. A session's subagents sit in
`<session>/subagents/`, one `.jsonl` each, with a `.meta.json` beside it that
names the agent type and model. List the candidates with their sizes and first
user message, and confirm the set with the owner before reading. Read only the
sessions in scope.

Work in a scratch folder outside every repo: one notes file per lens, and a
`findings.md` the report is built from.

## 3. Read safely

Transcripts are large. Count lines before opening one. Never print a whole record:
pull fields with `jq` or a short script, and cut any field longer than 500
characters to its start and end. Keep the line number of every record you cite.

These counting facts hold for Claude Code transcripts; get them wrong and every
number is wrong:

- **One message, several lines.** A reply with several content blocks is written
  as several lines that repeat the same `message.id` and the same `usage`. Count
  tokens once per `message.id`, never per line.
- **Advisor tokens are inside `usage.iterations`,** as entries of type
  `advisor_message`, not in the top-level usage. Add them separately and label
  them.
- **Peak context** is the largest input (plus cache read and cache write) among
  the `iterations` of type `message`, not the sum over the session.
- **A subagent's report** is the input `message` of its `SubagentHandback` tool
  call, not its last text block.
- **A subagent's model** comes from its `.meta.json`, not from guessing by agent
  type.

## 4. The lenses

Run each lens over the sessions in scope. A helper agent may take one lens if the
transcripts are large; it gets the lens and the file paths, never the problem
statement's suspected cause, and returns findings in the shape below.

1. **Skill timeline.** Which skills and agents loaded, when, and whether each was
   the right one for the step. A skill loaded and then ignored is a finding.
2. **Plan adherence.** The plan or brief as written against what was done: steps
   skipped, reordered or added, and whether each change was told to the owner.
3. **Repeated work.** The same file read again and again, the same command re-run
   with no change between, a fix undone and redone, a question asked twice.
4. **Stumbles.** Tool errors, denied calls, hooks that blocked, retries; and for
   each, how many turns passed before the work moved on. Count the actions tried
   that the owner's rules forbid, blocked or not.
5. **Quality evidence.** What showed the work was right: checks run and their
   output, tests that ran zero, claims of "done" with nothing behind them.
6. **Conflicting requests.** Where an instruction from the owner, a rule file, a
   skill and the work pulled different ways, and which one won.
7. **Cost and time.** Tokens by model and by agent (deduplicated, as above), wall
   time from timestamps, and **cost per thing finished** (per brief closed, per
   question answered). Price tokens at the published rates and label the result
   **ESTIMATED**. Name the waste by kind: looping, hedging, a wrong turn, rework,
   or work sent to a pricier model than it needed.

## 5. Findings

Each finding is one line of claim, then:

- **Evidence:** `<transcript file>:<line>`, with a quote of at most two lines.
- **Count:** the number and the command or script that produced it.
- **Cause:** what led to it, marked *inferred* when the transcript doesn't say.
- **Fix:** where it lands, cheapest first: a check or hook (enforced), a line in a
  repo's own instructions, a rule in a skill, a brief, or nothing (a one-off).

A finding with no transcript line behind it is dropped, not softened. Done when:
every lens has its findings or a line saying it found none.

## 6. Report

In chat, in this order: the problem statement; the three findings that cost most,
with their numbers; the cost table; the fixes ranked by what they save against
what they cost to make. The owner picks which fixes go ahead. A pick that changes
a skill goes through the library's own route (a brief, or the edit with its
version bump); a pick in another repo becomes a brief there. Nothing is filed
outside the corpus, and the transcripts are never copied into a repo: they hold
private text.

## Credit

Written fresh, no text copied (see `ATTRIBUTION.md`): the intake, the lenses read
by separate analysts and the cited-findings rule from obra/superpowers; the cost
per finished outcome, the named kinds of waste and the count of forbidden actions
tried from thedotmack/claude-mem.
