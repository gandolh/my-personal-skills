# Task 102: Late rules fall past the 5,000-token compaction cut

**Depends on:** none.

**Builder:** Opus: it reshapes load-bearing skills and must judge which lines are rules.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 from [the full stocktake](../../wiki/stocktake-2026-12-22.md) (finding F1).

## Context

After auto-compaction, a re-attached skill keeps only its **first 5,000 tokens** (within a
shared 25,000-token budget) — a rule past that point is gone in exactly the long runs where
it matters. Three of the most-used numbered-rule skills have load-bearing rules past their
cut:

| Skill | Cut at line | Total lines | What sits past the cut |
|---|---:|---:|---|
| `base-ui` | ~131 | 226 | rules 14–17 and the copy-ready wrapper pointers |
| `code-structure` | ~111 | 267 | route/validation rules (content continues to ~188) |
| `house-style` | ~139 | 205 | the adoption steps 1–8 (Measure, tsconfig, ESLint, gate, Claude Code layer) at 139–171 |

These three are the heaviest-used skills (base-ui, code-structure, house-style lead the
Skill-call counts and are read by instruction in most builds), and they run inside the long
builds that compact. The later numbered rules then silently vanish mid-run. The fix is the
rubric's item 2: detail needed in one branch, and procedure needed only at setup, move to
`references/`, linked from the line that needs it, so every numbered rule stays above the cut.

## Decisions

All settled. None is open.

- **Every numbered rule stays in the body, above the cut.** What moves to `references/` is
  branch-only detail and one-time procedure, not a rule whose loss changes behaviour.
- **`house-style` adoption steps 1–8** move to a `references/adoption.md`, linked from the
  line that introduces them; the numbered style rules stay in the body.
- **`base-ui` wrapper catalogue / long reference prose** moves to its existing `references/`
  pages (most are already there); keep rules 1–17 above the cut, each as one line that links
  to its reference page.
- **`code-structure`**: move the longest worked examples to `references/`, keep the 12
  numbered rules above the cut.
- **Measure after each** with `node skills/stocktake/scripts/measure.mjs --upto skills/<s>/SKILL.md "<text of the last numbered rule>"` and confirm it lands before line-at-5,000.
- **It is a minor release** (skill bodies restructured).

## Files you OWN

- `skills/base-ui/SKILL.md` and its `references/`
- `skills/code-structure/SKILL.md` and its `references/`
- `skills/house-style/SKILL.md` and its `references/`
- `corpus/`, `README.md`, `docs/history.md` (version/changelog)

## Files you must NOT touch

- Any other skill. `hooks/`, the agents.
- The vendored skills' pins.

## What to do

1. For each of the three skills, run `measure.mjs` to see the cut line, then read the body
   and mark each block past the cut as: a numbered rule (stays), branch-only detail (moves),
   or one-time procedure (moves).
2. Move the "moves" blocks into `references/`, linked from the line that needs them. Keep the
   numbered rules above the cut.
3. Re-run `measure.mjs --upto` for each and record the last-rule line in the outcome note.
4. Bump the version (minor) in the five places `npm run check` names.

## Acceptance

- [ ] For each of the three skills, the last numbered rule measures before the 5,000-token cut (`measure.mjs --upto`). Quote the three measurements.
- [ ] No numbered rule was deleted or weakened; moved text is linked from the body.
- [ ] `npm run check` exits 0.

## Owner steps

- Push, then re-cache the plugin install so the model sees the restructured skills.
