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

- [x] `grep -rn "findings file\|findings.md" agents agent-sources skills/design-pipeline` finds nothing.
- [x] The critic, sent once at two screenshots of any app, returns its findings with no refused call.
- [x] `npm run check` exits 0.

## Outcome (2026-12-22)

- The builder's report stays under 60 lines, and a list of findings the brief asks for adds up to 60 under its own
  heading. The critic's reply is its findings, in the seven parts it had, under 120 lines. It lost the Write tool and the
  path. `design-pipeline` says the controller saves the reply word for word as `critiques/<app>.md`.
- **The trial.** One critic on Opus, at two screenshots of a made-up job board (today and a build, 1280×800). It came back
  with its findings in the seven parts, about 105 lines, after 15 tool calls and 107,000 tokens, with no refused call. It
  found the four faults put into the build (a reason cut with an ellipsis, a tall header, faint text, lost panels) and
  flagged the one clash with what won the judging. It ran as a general agent with the new file as its instructions, held
  to the tools the file lists, because a running session keeps the agent it loaded at the start.
- **Noticed, not touched:** the critic's text says to point `NODE_PATH` at a folder with the detector's parser packages.
  The detector loads them with `import()`, which ignores `NODE_PATH`, so without those packages beside it the detector
  always runs degraded.
