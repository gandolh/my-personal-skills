---
summary: Locked calls on how agents work, split from decisions.md on 2026-12-06, all from the skill-plugins research of that day - `security-audit` runs only when typed (gstack's cut-skill evidence), no fact-forcing gate before a builder's first edit (ecc's GateGuard, not confirmed, +40% cost), no rule that demands a cause (i-have-adhd's regression), and each trap filed where it is true (repo, skill or machine), each with the alternative and the reason.
updated: 2026-12-06
---

# Decisions: agent workflow

Split from [decisions.md](decisions.md) on 2026-12-06. Same format: the date, the call, what
was rejected and why.

## `security-audit` runs by name only
_2026-12-06_ (v0.91.0, the owner's answer in the skill-plugins research) - garrytan/gstack
measures each of its skills against a plain model and cuts the ones that don't beat it.
Two of its cuts match skills here. `/investigate` (root-cause debugging) scored +2.8
points over a plain prompt, with a range of -5.8 to +11.4, at 43% more cost per fix; cut
2026-11-07. `/cso` (a security audit): the plain prompt named more real advisories
(Opus, 8 of 51 with the skill, 12 of 51 without); cut 2026-11-25. So `security-audit`
gained one local line, `disable-model-invocation: true`: a full audit costs a lot, and it
now starts only when the owner types `/security-audit`. `diagnose` stays invocable, by the
owner's choice. Rejected: deleting either skill on gstack's numbers, which measure
gstack's skills, not these. See [skill-plugins-2026-12.md](skill-plugins-2026-12.md).

## No pre-action fact-forcing gates
_2026-12-06_ (no version; the skill-plugins research) - affaan-m/ecc's GateGuard denies an
agent's first edit until it states the file's importers, the data shape and the user's
instruction word for word. Its skill advertises +2.25 points from two tasks. Its own
pre-registered confirmatory run, 96 trials, gave 52% with the gate and 38% without
(McNemar p = 0.21): not confirmed. An earlier exploratory run of 24 pairs showed +29
points (p = 0.065), and the write-up says the confirmatory run had about a quarter of the
pairs a 15-point effect needs. In that design the deciding fact sat only with a simulated
user, so it could come only from asking. The cost held steady: +37% turns, +40% money.
Rejected: a gate before `brief-builder`'s first edit. The gain is neither confirmed nor
refuted; the cost is certain. Reopen on a confirmed run.

## No rule may demand a cause
_2026-12-06_ (no version; the skill-plugins research) - ayghri/i-have-adhd's own eval found
one regression with a mechanism: its "cause, then fix" reply rule lowered the
partial-success case by 0.63, because the model named a cause the evidence didn't show. A
rule in this library that asks for a cause also allows "cause not shown yet". `diagnose`
already asks for the run that showed the cause before any fix. Rejected: adopting the
reply rule as written.

## Traps go where they are true
_2026-12-06_ (v0.91.0, the owner's answer, amended twice the same day) - a trap is a mistake
an agent made that the next one would make too. One about a repo's own code, scripts or
tooling, true on any machine, goes into that repo as a check, or else one line in its
`CLAUDE.md`, and only when the line leaks nothing personal (no paths, usernames, hosts,
domains, emails or setup details). A trap about a skill goes in the skill. A trap about
one machine or setup stays in the agent's memory. A line is removed only when stale,
enforced by a check, contradicted by another line, or the owner agrees. Rejected: all
traps in the agent's memory (an agent on another machine, or a cloud session, never sees
them) and all traps in repo files (several repos are public, and a machine's trap is
wrong on another machine). The step is `corpus-flow` §4.
