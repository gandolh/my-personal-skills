# Task 104: Trim the five largest always-on descriptions

**Depends on:** coordinate with 103 (both touch `impeccable`'s and `design-pipeline`'s descriptions).

**Builder:** Sonnet: settled, small description edits.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 from [the full stocktake](../../wiki/stocktake-2026-12-22.md) (finding F3).

## Context

Every skill's `description` and `when_to_use` are paid in every session (always-on
~8,256 tokens, climbing: 6,919 in Nov → 7,876 → 8,256). The five largest always-on
descriptions, by `measure.mjs`:

| Skill | Always-on tokens | First-party? |
|---|---:|---|
| `improve` | 371 | yes |
| `grill-me` | 354 | yes |
| `plan-split-dispatch` | 344 | yes |
| `impeccable` | 335 | vendored |
| `design-pipeline` | 315 | yes |

The rubric (item 1) says a description should give what the skill does, its trigger phrases
and its boundary — not retell its steps. Trimming a third of each saves ~370 tokens a
session. Minor on a 1M window, real on a 200k one. `impeccable` is vendored
(pbakaus/impeccable): editing its description is the owner's call and the edited line is
**recorded in `ATTRIBUTION.md`** per `CLAUDE.md`.

## Decisions

All settled. None is open.

- **Trim the four first-party descriptions** (`improve`, `grill-me`, `plan-split-dispatch`,
  `design-pipeline`) to: what it does, trigger phrases, and the "Not for" boundary. Cut any
  sentence that retells the skill's steps (those live in the body).
- **`impeccable`** (vendored): prepare the trimmed description and its `ATTRIBUTION.md` line,
  and put it to the owner; do not commit a vendored change unapproved.
- **Keep every trigger phrase that routes a real request.** The goal is fewer tokens, not a
  vaguer description — a description that would also fit three other skills is worse, not
  better.
- **Coordinate with 103:** `design-pipeline` and `impeccable` are edited by both; land them
  in one release so the descriptions don't churn twice.
- **It is a patch.**

## Files you OWN

- `skills/improve/SKILL.md`, `skills/grill-me/SKILL.md`, `skills/plan-split-dispatch/SKILL.md`, `skills/design-pipeline/SKILL.md` (frontmatter `description`/`when_to_use` only)
- `ATTRIBUTION.md` (to record the `impeccable` edit, if the owner approves it)
- `corpus/`, `README.md`, `docs/history.md`

## Files you must NOT touch

- Any skill body below the frontmatter. `hooks/`, the agents.
- `skills/impeccable/SKILL.md` — only with the owner's go-ahead, then record in `ATTRIBUTION.md`.

## What to do

1. For each first-party skill, rewrite the description to trigger + boundary, dropping step-retelling. Re-run `measure.mjs` and record the before/after always-on tokens.
2. Prepare the `impeccable` trim and its `ATTRIBUTION.md` line for the owner.
3. Confirm `check-skills.mjs` stays clean.

## Acceptance

- [x] The four first-party descriptions are shorter (quote before/after always-on tokens from `measure.mjs`); each still has its trigger phrases and a boundary clause.
- [x] `check-skills.mjs`: 0 failing, no description over 1,024.
- [x] `npm run check` exits 0.

## Owner steps

- Approve (or decline) the `impeccable` description trim; if approved, record the edited line in `ATTRIBUTION.md`.
- Push, then re-cache the plugin install.

## Outcome (2026-12-22)

- Always-on tokens by `measure.mjs`, paid in every session:

  | Skill | Before | Now |
  |---|---:|---:|
  | `improve` | 371 | 226 |
  | `grill-me` | 354 | 202 |
  | `plan-split-dispatch` | 344 | 267 |
  | `design-pipeline` | 315 | 210 |
  | together | 1,384 | 905 |

- Every quoted trigger phrase is still there. `improve` and `grill-me` lost their `when_to_use`, which said the
  description again. Each has its "Not for" with the skill to use instead.
- The listing is 14,563 characters, from 15,856. It is still over the estimated budget of a 200k window (8,000).
- **A minor, not a patch:** three of the four are front-door skills, so `evals/README.md` asks for the paid triggering
  eval before the release. The "before" run is on the commit that added the plain-words cases (brief 89).
- The `impeccable` trim is ready for the owner in
  [the todo](../../todos/design-skill-clauses-wait-for-approval.md), with 103's clause in the same line.
