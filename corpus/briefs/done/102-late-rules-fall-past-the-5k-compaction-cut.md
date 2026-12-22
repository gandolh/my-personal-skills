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

- [x] For each of the three skills, the last numbered rule measures before the 5,000-token cut (`measure.mjs --upto`). Quote the three measurements.
- [x] No numbered rule was deleted or weakened; moved text is linked from the body.
- [x] `npm run check` exits 0.

## Owner steps

- Push, then re-cache the plugin install so the model sees the restructured skills.

## Outcome (2026-12-22)

- Each of the three bodies now fits before the cut as a whole, so nothing in them is lost after a compaction. Estimated
  tokens (`measure.mjs --upto` for the rule, the plain table for the body):

  | Skill | Last rule, before | Last rule, now | Whole body, before | Whole body, now |
  |---|---:|---:|---:|---:|
  | `base-ui` (rule 18) | 4,624 | 3,824 | 7,270 | 4,989 |
  | `code-structure` (rule 12) | 4,430 | 4,185 | 8,166 | under 5,000 |
  | `house-style` (rule 25) | 3,082 | 2,996 | 6,459 | 4,987 |

- **The finding was off:** no numbered rule sat past the cut. What did were the review lists, the list of references,
  the checker's details and the adoption steps.
- The 18, 12 and 25 rule rows are byte for byte what they were. Moved, with their text: `base-ui`'s and
  `code-structure`'s `checking.md` and `review.md`, `in-a-repo.md` (with the upgrade), `pins.md`, `hooks.md`, and the eight
  steps at the top of `house-style`'s `adoption.md`. The headings that other files name ("What review covers", "Adopting
  it") stay in the body with a line that links on.
- Dropped from the bodies because a reference already says it: the two-npm-projects note, the `.gitignore` line, the
  browser line's detail, and which rule belongs to which tool (the table's last column).
- The estimate is 2.7 characters a token, and the margin is thin: the next paragraph added to one of these belongs in a
  reference.
