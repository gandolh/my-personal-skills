# Task 69: check-base-ui catches a focus ring that can't show

**Depends on:** nothing. 33 places in four apps break the rule today, and each app's own brief fixes them (educational-platform 24, atrium 44, 3D-sandbox 36, shelfmark 33). They don't wait for this.

**Builder:** Opus: a check that runs in every repo, where a false alarm costs everyone.

**Before you start:** run `brief-board guide`.

## Context

In Lectern no control showed a focus ring under the keyboard, though every one asked for it. The cause is a pair of Tailwind 4 classes that cancel each other, and it was found by eye. This brief teaches house-style's `check-base-ui` to fail on that pair, so it can't come back in any app, and writes the trap into the base-ui skill.

## Why the pair fails (compiled 2026-12-12, Tailwind 4.3.5)

- `outline-none` is `--tw-outline-style: none; outline-style: none`.
- `focus-visible:outline-2` is `outline-style: var(--tw-outline-style); outline-width: 2px`. So the ring is 2 px wide, coloured, and its style is `none`.
- **`outline-hidden` sets the same variable to `none`**, and adds a transparent outline in forced-colours mode only. It doesn't help.
- What works: no `outline-none` at all (a browser draws no outline without `:focus-visible`), or `focus-visible:outline-solid` beside the width. `focus-visible:ring-*` is a shadow and isn't affected.

## Decisions

All settled. None is open.

- **The rule, 18 in the base-ui skill:** a class expression that has `outline-none` or `outline-hidden` and a focus variant of an outline width (`focus-visible:outline`, `focus-visible:outline-2`, `focus:outline-[3px]` and the like) must also have that variant's `outline-solid`, `-dashed`, `-dotted` or `-double`. The message says to delete `outline-none`.
- **A class expression** is one string literal, or all the string literals inside one `cn(…)`, `clsx(…)`, `cva(…)` or `className={…}`. Lectern splits its classes over several strings in one `cn`.
- **What it leaves alone:** `outline-none` with no outline width; `focus-visible:outline-none` with no width; a width on a pseudo-element (`focus-visible:after:outline-2`), since the variable doesn't inherit; `ring-*`; comments and test files, as the other rules do.
- **It is an error**, like rules 1 to 11, in house-style **1.8.0**.
- **No rollout brief.** Each repo takes 1.8.0 with its next house-style sync. The changelog's upgrade note gives the one-line fix.

## Files you OWN

- `house-style/bin/check-base-ui.mjs`, `house-style/test/check-base-ui.test.mjs`
- `house-style/CHANGELOG.md`, `house-style/package.json` and its lockfile
- `skills/base-ui/SKILL.md` (rule 18), `skills/base-ui/references/conversion-traps.md`
- The version in its five places, `docs/history.md`, `corpus/wiki/status.md`, `corpus/log.md`

## Files you must NOT touch

- The other rules' behaviour, the other checks, any app's repo

## Steps

1. Tests first: the pair in one string, the pair split over a `cn`, `outline-hidden`, each of the "leaves alone" cases, and a width with `outline-solid`.
2. The rule, then the skill's row and the trap's paragraph.
3. Run the new check, read-only, over each app that uses Base UI, and put the list in the outcome note. Today's answer should be the places in the four briefs above and one in the retired postern. Anything else is a false alarm to fix or a new finding to report.
4. The changelog, the version, and the local tag `house-style-v1.8.0`.

## Acceptance

- The new tests fail without the rule and pass with it; the library's own checks pass.
- Step 3's list has no false alarm.
- `bash corpus/lint.sh` is clean.

## Outcome (2026-12-14)

491acfa, v0.93.0, house-style 1.8.0 tagged `house-style-v1.8.0`. `check-base-ui` reports rule 18 as an error: a reset
(`outline-none`, `outline-hidden`) and a focus variant of an outline width with no outline style of that variant, in
one string literal or across the strings of one `cn(…)`, `clsx(…)`, `cva(…)` or `className={…}`. The skill has rule 18,
its count is 18 in the description and the README, and `conversion-traps.md` has the paragraph. The CSS was compiled
again with Tailwind 4.3.3: `--tw-outline-style` is registered with `inherits: false` and starts as `solid`, which is why
a width on a pseudo-element is left alone. The house-style README's table has the row too.

Tests: six failing cases (one string, split over a `cn`, `outline-hidden` with a bare `focus-visible:outline`,
`clsx` with `focus:outline-[3px]`, `cva` with the width in a variant, `className={[…].join(" ")}` with
`focus-within:`) and a passing file with every "leaves alone" case plus a width with `outline-solid` and one with
`outline-dashed`, two strings that are not one expression, a comment and a regex. The four new tests failed before
the rule; 272 house-style tests pass with it.

Step 3, the rule run read-only over the 24 repos with a `conventions.json` (each exited 0 and named its web roots):

| Repo | Places | Against its brief |
|---|---|---|
| educational-platform | 26 | the 26 of brief 24, line for line; the three it keeps (`App.tsx:88`, `PracticeTestPage.tsx:113`, `SideDrawer.tsx:22`) have no width and aren't reported |
| atrium | 3 | the 3 of brief 44 |
| shelfmark | 1 | the 1 of brief 33 |
| 3D-sandbox | 5 | the 3 of brief 36, and two new findings: `RadioGroup.tsx:43` and `ToggleToolbar.tsx:47`, the pair split over one `cn`. Commented on the 3D-sandbox-36 ticket |
| postern | 0 | the brief expected 1 |
| the other 19 | 0 | |

No false alarm. Postern's expected place is a line-grep match: `ConversationView.tsx:542` has `focus:outline-none`
beside `focus-visible:outline-offset-(--focus-offset)`, but its ring is `focus-visible:[outline:var(--focus-ring)]`, a
shorthand that sets `2px solid`. Compiled, that rule comes after the reset at the same specificity, so the ring shows.
