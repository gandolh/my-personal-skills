---
title: A builder waits in one longer call
created: 2026-12-29
status: done
tags: [agents, cost]
---

# A builder waits in one longer call

Done 2026-12-29 with the answer no. In a session with a person, started with
`CLAUDE_CODE_AUTO_BACKGROUND_TIMEOUT_MS=285000`, a background agent's `sleep 250; echo done` was moved to the
background after 180 seconds, as without the variable (Claude Code 2.1.358). The variable doesn't move that limit, so
the wait of at most 170 seconds stays. What follows is the todo as it was filed.

From [the transcript review of 2026-12-29](../wiki/transcript-review-2026-12-29.md). Builders made 4,042 calls in a week only to wait, each at most 170 seconds, because Claude Code moves a
background agent's foreground call to the background at 180 seconds. Each wait re-reads the builder's conversation.

Claude Code has a variable for that limit, `CLAUDE_CODE_AUTO_BACKGROUND_TIMEOUT_MS`. A builder's cache lasts 5
minutes, so 285 seconds would be the longest wait that keeps it. That is 40% fewer waits for the same gate.

A trial on 2026-12-29 could not show it. In a session without a person (`claude -p`) an agent's call of 250 seconds
ran whole, with the variable and without it. The 180 seconds are seen only in a session with a person.

To find out, in a session with a person and the variable set in the settings' `env`: send one small agent that runs
`sleep 250; echo done` in the foreground, and read in its transcript whether the call came back whole. If it did, the
rule in the machine's notes becomes one wait of up to 285 seconds, and `agent-sources/brief-builder.md` gets the same
number. If it didn't, this todo is done with that answer.

A wait longer than the cache is never worth it: the conversation is then written again, at the price of twelve
re-reads.
