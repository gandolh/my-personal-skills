# User flows

The four flows this library exists for, drawn with `/statechart` from the skills and hooks of 2026-12-22, the backlog at
v0.101.0 and the others at `3e71752`. TLC walked every order of steps in each, and the rules under a chart held in all of
them unless it says otherwise.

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
rounds). Left out: several chunks at once, and a small run that skips the review and says so.

## A backlog of briefs, from your request to the resume queue

From [brief-run](../skills/brief-run/SKILL.md) (v0.101.0), for two briefs and a cap of two.

```mermaid
stateDiagram-v2
  s0: You asked for the briefs
  s1: The queue waits for your yes
  s2: Room to send the next brief
  s3: Wrapping up, nothing new goes out
  s4: Cut off in the middle
  s5: Nothing was sent
  s6: Builders at work
  s7: Stopped, with a resume queue
  s8: Claude checks a result
  [*] --> s0
  s0 --> s1: Claude shows the queue and the cap
  s0 --> s2: you said #8220;just go#8221; or named the briefs
  s0 --> s3: you say #8220;wrap it up#8221;
  s1 --> s2: you say yes
  s1 --> s5: you say no
  s2 --> s3: nothing is left, you say so, or the usage runs low
  s2 --> s4: the session dies
  s2 --> s6: a builder goes out
  s3 --> s4: the session dies
  s3 --> s7: every builder is back and checked
  s4 --> s0: the next session rebuilds the queue
  s6 --> s4: the session dies
  s6 --> s8: a builder reports back
  s6 --> s3: you say #8220;wrap it up#8221;, or the usage runs low
  s7 --> s0: you say #8220;continue the briefs#8221;
  s8 --> s4: the session dies
  s8 --> s2: it passes the gate, or goes back once
  s8 --> s3: you say #8220;wrap it up#8221;, or the usage runs low
  s8 --> s6: it passes the gate, or goes back once
```

Holds: no builder goes out before your yes or while the run wraps up, the cap is kept, no brief drops out of the count, and
every way out of a run ends with a resume queue. A session can die at any moment, so the wrap-up writes the queue first and
corrects it last, and the next session rebuilds the queue of a run that was cut off before it sends anything. Without
those two steps the model reaches a wrap-up with no queue and a builder sent from a stale one. Left out: several repos,
the auditor, and a brief built in parts.

## Claude tries to end a turn

From [the Stop hook](../hooks/stop-check.mjs) of plugin 0.98.1, with two packages and a limit of one block so that the
chart stays small.

```mermaid
stateDiagram-v2
  s0: Claude is working
  s1: Turn over, every check passed
  s2: Claude is sent back to fix a check
  s3: Turn over, you are told what still fails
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
```

Holds: Claude is never sent back for one package more often than the limit, the hook gives up on a package only after it
sent Claude back for it, and a turn never ends with a failing check that went unsaid. Left out: a file saved while the
check runs, which [verify-stop-gate](../.claude/skills/verify-stop-gate/SKILL.md) covers in a model of its own.
