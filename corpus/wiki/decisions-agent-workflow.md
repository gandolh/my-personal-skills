---
summary: Locked calls on how agents work, split from decisions.md on 2026-12-06, all from the skill-plugins research of that day - `security-audit` runs only when typed (gstack's cut-skill evidence), no fact-forcing gate before a builder's first edit (ecc's GateGuard, not confirmed, +40% cost), no rule that demands a cause (i-have-adhd's regression), each trap filed where it is true (repo, skill or machine), state machines verified by one project skill per subsystem with a drift check (2026-12-22), a change to a screen drawn and approved before it is built (2026-12-23), no Route Plan for a person who asks for none (2026-12-27), and that skip as the yes `brief-run` needs (2026-12-29), each with the alternative and the reason.
updated: 2026-12-29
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

## This repo's own instructions are one file
_2026-12-22_ (v0.97.1, brief 78, the owner's answer) - the root `CLAUDE.md` is the only instruction file for work on this
repo. `corpus/CLAUDE.md` and `docs/writing-skills.md` are deleted: in 24 blinded runs they raised no score, and nothing
opened the second one. A new rule goes into `npm run check` first, and into the root file only when no check can hold
it. The plugin stays on here although it failed the same rule, because the runs had hooks off and never started a skill by
name, so they say nothing about either. Rejected: turning the plugin off for this repo (about 7,400 tokens a session saved,
the Stop hook and `/orchestrate` lost). Limits: two tasks, detailed briefs, a full scale; see
[text-ablation-2026-12-22.md](text-ablation-2026-12-22.md).

## State machines are model-checked, one project skill per subsystem
_2026-12-22_ (v0.98.0, brief 79, the owner's ask) - pstack's `create-formal-verification-skill`,
`maintain-formal-verification-skill` and `statechart` are vendored, which reopens the call of 2026-11-20 that the rest
of pstack stays out until something calls for it. What the estate adds is one reference page and one script: house-style 1.11.0's
`check-models.mjs` fails when the code a model describes changes, because a model nobody updates still passes. It
records file contents and not the sync commit the vendored skill asks for, since a squash drops the commit. Each model
keeps a run of today's code and a run that breaks a rule. Rejected: running TLC in `npm run check` (every machine would
need Java, and seconds on each run for code that rarely changes); an edited copy of the vendored skills (a local line
to carry over each pin); models for every reducer (a test says as much). The pilot on this repo's own Stop hook found
three bugs that 32 tests missed; see [state-machines-2026-12-22.md](state-machines-2026-12-22.md).

## `research` starts by itself; the two unused skills stay in the listing
_2026-12-22_ (v0.99.0, the owner's answer to the transcript review) - `research` ran only when typed since v0.89.0. About 10
plain requests for research came in after that, and it ran for none of them. It is model-invocable now, with a small and a
full size so that a passing question doesn't start a run folder. `bootstrap-vps-deploy` and `corpus-docs-site` weren't used
in two months, and the owner keeps them startable from plain words all the same. Rejected: both by name only, which saves
about 500 tokens a session. `security-audit` and `post-mortem` still run by name. See
[transcript-review-2026-12-22.md](transcript-review-2026-12-22.md).

## A backlog of briefs has its own skill, and one task keeps the old one
_2026-12-22_ (v0.101.0, brief 92) - `brief-run` holds what a run over many briefs needs, and `plan-split-dispatch` is about
one task split into chunks. As one skill it was described by its smaller use, and it loaded for none of about 27 runs. The
ledger of a run is `RUN.md` in the run's folder, outside every repo, since a run usually spans several. Rejected: more
trigger phrases on `plan-split-dispatch` (its description leads with chunks, and the rules a run needs sat past its
steps); a ledger in `corpus/log.md` (one repo's log can't hold a run over ten, and the repos are public).

## A change to a screen is drawn before it is built
_2026-12-23_ (v0.104.0, brief 112, the owner's ask) - a new, moved or restyled part of a screen waits in `briefs/blocked/`
for the owner's yes to a drawing on the design board. The `draw-first` skill holds the steps, and the other skills only
point to it. The main session draws, because a builder has no artifact tools, and the approved pictures go into the repo's
`design/<NN>-<slug>/` for the builder to compare with. The drawing is a capture of the app's real page with the change in
it: on gatehouse 23 that showed a covered corner and a touched button that the brief's numbers had missed. Rejected: an
approval for every visual change (too slow for a word or a fix); a drawing after the build (what happened before, and a
change then costs a second brief); the steps in `corpus-flow`, `orchestrate` and `brief-run` each (three copies to keep
right); a choice of three drawings (that is `design-pipeline`, for a whole redesign).

## A person who says "skip the plan" gets no Route Plan
_2026-12-27_ (v0.107.0, brief 152, the owner's call) - `orchestrate` showed its Route Plan and waited for a `go` also when the
person had asked for no plan. Now it leaves out the plan and that wait, says in one sentence where the work goes, and hands it
over in the same turn. Nothing else falls away: the workspace, `corpus/routing.md`, the context and the READ / SKIP / SKILLS rows
stay, a change to a screen is drawn and approved first, research and an audit stop for the person's pick, a question that blocks
the work is asked, and nothing is pushed. Only the person's own words about the plan in this request count, and the next request
has its plan again. Rejected: a plan that wins against the person's words (in three eval runs the agent did
as the person asked, and the work still reached the right skill); a `go` at the end of a first message as a skip (nobody has seen a plan to say it to).

## A skipped plan is the yes that `brief-run` needs
_2026-12-29_ (v0.107.2, brief 157) - `brief-run` waits for a yes to its queue unless it has one, and the `go` on `orchestrate`'s Route
Plan was one. A person who skipped the plan had given no `go`, and neither skill said what follows. Now the skip counts as the yes:
`brief-run` shows the queue and the cap in its one message and starts. A brief in `todo/` was agreed on when it was filed there, and the
person has just said that they want no plan. A blocked brief stays out of the queue, and a drawing still waits for its own yes. The
words that count as a skip stand in `orchestrate`'s hard gate alone. Rejected: asking once more, which brings back the wait that the
person had just turned down.
