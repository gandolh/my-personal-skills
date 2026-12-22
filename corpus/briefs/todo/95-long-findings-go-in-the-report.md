# Task 95: Long findings go in the report

**Depends on:** none.

**Builder:** Sonnet: a few lines in two agents and one skill.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 from [a read of the session transcripts](../../wiki/transcript-review-2026-12-22.md), which says how each
number was counted. Line numbers are from that day.

## Context

`agent-sources/brief-builder.md` says "Put long findings in `<scratch folder>/findings.md`", and
`agents/design-critic.md` writes "one findings file". Claude Code refuses it: an agent's Write to a file called
`findings.md` or `REPORT.md` comes back as an error that asks for the findings in the reply. Of 12 such writes since
2026-11-24, 10 were refused, among them all four by the critic. Each time the agent tried, failed, and then worked out
something else.

## Decisions

All settled. None is open.

- **Findings come back in the report.** No other file name to get around the refusal.
- **The builder's report** stays under 60 lines, and a list of findings may add up to 60 under its own heading.
- **The critic's report is the findings,** at most 120 lines, in the shape it has now. It loses the Write tool and the
  path the caller gave it.
- **`design-pipeline` saves the critic's reply** where the builder of the fixes can read it. That is the controller's
  step.

## Files you OWN

- `agent-sources/brief-builder.md` ("Your report"), `agents/design-critic.md`
- `skills/design-pipeline/SKILL.md` and `skills/design-pipeline/references/hand-offs.md`, where they name the file

## Files you must NOT touch

- `agents/design-director.md` and `agents/design-sketcher.md`: their files are the work itself and are accepted.

## What to do

1. Change the texts. Read each agent from the top afterwards and look for a leftover mention of the file.

## Acceptance

- [ ] `grep -rn "findings file\|findings.md" agents agent-sources skills/design-pipeline` finds nothing.
- [ ] The critic, sent once at two screenshots of any app, returns its findings with no refused call.
- [ ] `npm run check` exits 0.
