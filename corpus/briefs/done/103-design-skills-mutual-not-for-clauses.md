# Task 103: The design skills name each other in "Not for" clauses

**Depends on:** coordinate with 104 (both touch `impeccable`'s and `design-pipeline`'s descriptions).

**Builder:** Sonnet: small, settled description edits.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 from [the full stocktake](../../wiki/stocktake-2026-12-22.md) (finding F2).

## Context

Several design skills can fire on the same prompt ("redesign this page"): `hallmark`,
`impeccable`, `design-pipeline`, and the taste presets. The rubric (item 5) asks that, of two
skills that could fire on one request, **each** names the other in a "Not for X: use Y for Z"
clause — naming the neighbour's job, not its trigger phrases. Today only `design-pipeline`
has such a clause (it names impeccable/hallmark and the new-build case) and `impeccable` has
only a generic "Not for backend-only or non-UI tasks". `hallmark` names no neighbour.

Two of these skills are **vendored** (`hallmark` → Nutlope/hallmark; `impeccable` →
pbakaus/impeccable). Per `CLAUDE.md`, a vendored file changes only by moving its pin or with
its edited line **recorded in `ATTRIBUTION.md`**. The rubric also says a vendored skill's
fixes are the owner's call. So those two edits are made as recorded local edits, and named as
owner steps.

## Decisions

All settled. None is open.

- **Clauses to add (each names the neighbour and its job):**
  - `hallmark`: "Not for improving an existing UI broadly — use impeccable; not for a judged redesign competition — use design-pipeline." (vendored: record the edited line in `ATTRIBUTION.md`.)
  - `impeccable`: "Not for a new build or a redesign behind the Floor — use hallmark; not for a judged redesign competition — use design-pipeline." (vendored: record in `ATTRIBUTION.md`.)
  - `design-pipeline`: already names impeccable/hallmark; confirm and leave, or tighten to name both jobs.
- **Keep each `description` within 1,024 characters** (`check-skills.mjs`). Trim elsewhere in the description if a clause would push it over — coordinate with brief 104, which trims the same two descriptions.
- **The taste presets and `design-md-library`** are references the design layer points at, not rivals on a redesign prompt; no clause needed unless a trigger test shows one mis-fires.
- **It is a patch** unless 104 lands in the same release.

## Files you OWN

- `skills/design-pipeline/SKILL.md` (frontmatter `description` only)
- `ATTRIBUTION.md` (to record the two vendored description edits, if the owner approves them)
- `corpus/`, `README.md`, `docs/history.md`

## Files you must NOT touch

- Any skill body below the frontmatter. `hooks/`, the agents.
- `skills/hallmark/SKILL.md` and `skills/impeccable/SKILL.md` description — only with the owner's go-ahead, and then record the edited line in `ATTRIBUTION.md`.

## What to do

1. Read the current `description` of each design skill and note which name a neighbour.
2. Edit `design-pipeline`'s description if it needs tightening; add the first-party clause work.
3. For the two vendored skills, prepare the clause edits and the `ATTRIBUTION.md` lines, and put them to the owner (owner step) rather than committing a vendored change unapproved.
4. Re-run `check-skills.mjs` and `measure.mjs`.

## Acceptance

- [x] `design-pipeline` names its neighbours' jobs; the vendored clauses are prepared with their `ATTRIBUTION.md` lines.
- [x] `check-skills.mjs`: no description over 1,024 characters.
- [x] `npm run check` exits 0.

## Owner steps

- Approve (or decline) the `hallmark` and `impeccable` description clauses; if approved, their edited lines are recorded in `ATTRIBUTION.md`.
- Push, then re-cache the plugin install.

## Outcome (2026-12-22)

- `design-pipeline` now sends an existing screen to `impeccable` and a new page to `hallmark`, one job each. Before, it
  named both for a small fix, though `hallmark`'s own description keeps it off an existing design.
- The clauses for `hallmark` and `impeccable` are not in the skills: they are vendored, so the owner decides. The ready
  text and the `ATTRIBUTION.md` lines are in
  [the todo](../../todos/design-skill-clauses-wait-for-approval.md).
