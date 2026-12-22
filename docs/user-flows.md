# User flows

The three flows this library exists for, drawn with `/statechart` from the skills and hooks at `3e71752`
(2026-12-22). TLC walked every order of steps in each, and the rules under a chart held in all of them unless it says
otherwise.

## A piece of work, from idea to finished brief

From [corpus-flow's steps](../skills/corpus-flow/references/workflow-steps.md), sections 1 to 4.

```mermaid
stateDiagram-v2
  s0: An idea
  s1: An open brief
  s2: A todo
  s3: A plan to approve
  s4: A blocked brief
  s5: A parked todo
  s6: Being built
  s7: Superseded
  s8: Done, and final
  [*] --> s0
  s0 --> s1: you ask for a brief
  s0 --> s2: you say #8220;add a todo#8221;
  s1 --> s3: Claude proposes a plan
  s1 --> s4: it has to wait for something
  s2 --> s1: you promote it to a brief
  s2 --> s5: it has to wait for something
  s3 --> s1: you ask for changes
  s3 --> s4: it has to wait for something
  s3 --> s6: you approve it
  s4 --> s1: the wait is over, on your word
  s4 --> s7: you drop it
  s5 --> s2: the wait is over
  s6 --> s4: it has to wait for something
  s6 --> s8: the checks pass, the outcome is noted
  s8 --> s7: later work undoes it
```

Holds: nothing that waits is being built, a finished brief had an approved plan, and a finished brief never goes back
to work. Left out: the log entry, the wiki and brief-board's own statuses.

## A build, from your request to the delivery

From [orchestrate](../skills/orchestrate/SKILL.md) and
[plan-split-dispatch](../skills/plan-split-dispatch/SKILL.md), for one chunk.

```mermaid
stateDiagram-v2
  s0: You asked for a change
  s1: A plan waits for your yes
  s2: Agents build it
  s3: Claude runs the checks itself
  s4: Reviewers read the whole change
  s5: Stopped: your call
  s6: One agent fixes the findings
  s7: Delivered with its review
  [*] --> s0
  s0 --> s1: Claude shows the plan
  s1 --> s0: you adjust it
  s1 --> s2: you say yes
  s2 --> s3: a builder reports done
  s3 --> s2: blocked or a check fails, one more try
  s3 --> s4: the checks pass
  s2 --> s5: the second try fails too
  s4 --> s6: serious findings, at most 5 rounds
  s4 --> s7: no serious finding
  s3 --> s5: the second try fails too
  s6 --> s4: the checks pass again
  s4 --> s5: still findings after round 5
```

Holds: nothing is built before your yes, everything delivered was reviewed, and both loops end (two tries, five fix
rounds). Left out: several chunks at once, waves, and a small run that skips the review and says so.

## Claude tries to end a turn

From [the Stop hook](../hooks/stop-check.mjs), with two packages and a limit of one block so that the chart stays
small.

```mermaid
stateDiagram-v2
  class lg2 breaks
  s0: Claude is working
  s1: Turn over, every check passed
  s2: Claude is sent back to fix a check
  s3: Turn over, you are told what still fails
  s4: Turn over, a failing check goes unsaid
  s5: Sent back more often than the limit
  [*] --> s0
  s0 --> s0: Claude saves a file
  s0 --> s1: every check passes
  s0 --> s2: a check fails
  s1 --> s0: you send a message
  s2 --> s0: you interrupt
  s2 --> s3: it gives up on a check
  s2 --> s2: Claude saves a file or a check fails
  s3 --> s0: you send a message
  s2 --> s1: every check passes
  s2 --> s4: it gives up on a check
  s4 --> s0: you send a message
  s2 --> s5: a check fails
  classDef breaks fill:#ffecee,stroke:#e72e3b,stroke-width:2.5px,color:#cd2834
  class s4 breaks
  class s5 breaks
```

The two red states are bugs in the hook as it is. [verify-stop-gate](../.claude/skills/verify-stop-gate/SKILL.md) has
the full model, a third bug and the steps to each.
