---
summary: What the session transcripts of 2026-10-23 to 2026-12-22 say about how the library is used - which skills and agents run, which never do, where generic agents get the same rules retyped, and which parts of the verify gate nobody runs, plus what /insights added. Briefs 89 to 101 come from it.
updated: 2026-12-22
---

# Transcript review, 2026-12-22

The owner asked what in the library could be better, going by how it is used. This page has the numbers; the briefs have
the changes.

## How it was counted

- 1,548 transcript files were read, five of them second copies of an agent's run (corrected the same day: the first count
  had them in, so it said 541, 436 and 37 where this page now says 537, 432 and 36). The older ones are gone (Claude Code deletes them), so the window is 2026-10-23 to
  2026-12-22: 238 main sessions and 1,305 agent runs. "Never" below means "not in this window".
- Only sessions in the estate's repos count. In other work on the same machine, `diagram-design`, `minimalist-ui` and
  `ui-test-plans` were each used once in this window, so a zero here is no reason to delete a skill.
- A skill counts when a session called the Skill tool with its name, or a person typed its command. A skill read through
  another file leaves no trace, so a zero is a question, not a verdict.
- A script counts as run when a Bash call starts it with `node`. Reading the file doesn't count.
- Generic agents were sorted by the words in their prompts, so those counts are close, not exact.

## Brief runs are the main work, and no skill covers them

- About 27 sessions since 2026-11-13 worked through a backlog. They sent 537 `brief-builder` runs.
- The owner starts one with "work on the briefs", "continue the briefs" or "take the todo briefs, max 3 agents", and ends
  it with "wrap it up". `plan-split-dispatch` lists other phrases and last loaded on 2026-11-10.
- So the rules for a run live outside the library: one common file, plus an addendum written again for each of ten runs.
  The addendum grew from 1.8 KB to 8.4 KB.

## Half of the verify gate is never run

- `verify-brief.mjs` ran in one session, on 2026-11-19 (11 runs). `brief-auditor` ran 9 times, the last on the same day.
- Since 2026-11-20 there were 432 builder runs and neither ran once. The controller checked by hand, and pushed with a
  small script copied unchanged into seven run folders.

## Generic agents get the same rules typed again

| Job | Runs since 2026-11-13 | Average prompt | Rules kept in |
|---|---:|---:|---|
| Find faults in code | 58 | 2,400 characters | a rules file of the last sweep |
| Research a question | 36 | 3,700 characters | each prompt |
| Write briefs | 28 | 4,900 characters | three rule files, one per batch |

- A generic agent starts at about 43,800 tokens, `brief-builder` at about 28,700 (medians since 2026-12-07).
- A read-only finder is read only because its prompt says so: it holds Write, Edit and Agent.

## One long build in five costs two thirds

- Of 189 builder runs since 2026-12-07, 38 passed 100 calls, and they read 69% of all the tokens the builders read again.
  A call in a run of over 100 costs about 183,000 tokens, in a run of under 50 about 55,000.
- The rule is to split such a brief before it is sent. Six of the 189 were sent as a part or up to a named step.

## Steps the controller does by hand

- **The image check** ran 39 times on five days since 2026-12-14, from ten hand-made scripts in seven run folders.
- **Memory:** the notes named 50 briefs as not built, and 35 of those were done.

## What /insights added

Claude Code's own report ran on 2026-12-22 and covers 2026-12-07 to 2026-12-22. Its quality counts are a model's reading of
48 sessions, 32 of them in the estate, so they point somewhere; they don't measure.

- **Already in a brief:** a skill for the wrap-up and a run that can be picked up after a cut (92), a note after each step
  (91), a second look before the push (90), read-only agents for audits (93).
- **Added to 92:** stop sending when the usage runs low. The weekly limit cut one run off in the middle of a brief.
- **Already here:** its type check after each edit. The Stop hook runs `check:fast`, and the builder runs it at each step.
- **Not filed:** an auditor that looks for features a change removed. Its examples are from other work, and a search of the
  estate's logs and briefs found one regression from an earlier brief, caught at the time. File it when a second one gets
  through.

## Rules that work against the tools

- `brief-builder` and `design-critic` are told to write a findings file. Claude Code refused 10 of 12 such writes since
  2026-11-24: it wants an agent's findings in its reply.
- The builder's fence stops `docker exec <container> rm -f <file>`, which it takes for `docker rm -f`.

## Skills that were not used

- Not run in the window, offered to the model: `bootstrap-vps-deploy`, `codegraph`, `corpus-docs-site`,
  `design-md-library`, `diagram-design`, `stocktake`, `ui-test-plans`. Together they cost about 1,790 tokens a session.
- Not run in the window, by name only: `architect`, `design-taste-frontend`, `high-end-visual-design`,
  `industrial-brutalist-ui`, `minimalist-ui`, `post-mortem`, `poteto-mode`, `research`, `thermo-nuclear-review`,
  `to-questionnaire`, `wait-what`, `why`. The formal-verification skills and `statechart` are new.
- `diagnose` loaded 4 times, each time inside an agent. In 12 sessions a person described a fault in plain words and it
  didn't load.
- The skill listing was over its budget in these sessions, so Claude Code cut the descriptions of the least used skills,
  `stocktake` among them. A skill that isn't used loses the text that would get it used.
- Most used: `unslop` 112, `base-ui` 42, `grill-me` 32, `code-structure` 31, `corpus-flow` 17.

## What became a brief

| Brief | In one line |
|---|---|
| 89 | The trigger evals ask in the words people type |
| 90 | One command verifies, scans and pushes a built brief |
| 91 | The builder's standing rules move into its agent |
| 92 | `brief-run`, a skill for working through a backlog |
| 93 | `code-finder`, a read-only agent for audits |
| 94 | `brief-writer`, an agent that writes only in `corpus/` |
| 95 | Long findings go in the report, not in a file |
| 96 | A builder can stop what it started |
| 97 | `diagnose` hears a fault described in plain words |
| 98 | `stocktake` counts what is used |
| 99 | A long build stops at a clean point |
| 100 | One script checks a built image |
| 101 | A memory that says "unbuilt" is checked |

Build 89 and 95 first. 90, 91 and 92 follow in that order. The rest fit anywhere their **Depends on** line allows.

## Looked at and left

- **An agent for research.** `research` has never run, so nobody knows what its helpers need. Run it once first.
- **More rules in the skills.** [The text ablation](text-ablation-2026-12-22.md) found that more text raised no score.
  These briefs move rules, fence tools and add checks; none is there to add prose.
- **`research` starting by itself, and unused skills by name only.** Asked, and answered the same day: `research` starts by
  itself since v0.99.0, and the unused skills stay startable from plain words
  ([the decision](decisions-agent-workflow.md)).
- **Shorter descriptions for every skill.** In seven sessions checked, only `stocktake`'s was cut.
- **Blocked `pgrep -f` and `kill`.** 163 blocks in the window, now one or two a day. Builders learned the rule.
