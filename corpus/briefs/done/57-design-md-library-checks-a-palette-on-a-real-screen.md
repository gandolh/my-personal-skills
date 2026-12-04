# Task 57: design-md-library checks a palette on a real screen

**Depends on:** none.

**Builder:** sonnet. One method step and one line in the from-scratch section.

**Before you start:** run `brief-board guide`.

## Context

Filed 2026-12-02 by task 53 ([juxtopposed-2026-12.md](../../wiki/juxtopposed-2026-12.md), pattern 1). juxtopposed's
Realtime Colors exists because swatches lie: it puts five roles (text, background, primary, secondary, accent) on a
working landing page, a dashboard and a blog post, and sets its own docs in the palette, so the colours are judged
on real text at body size. Its docs advise 3 to 5 colours with their shades ("Having more than 6 colors on your
product can make it a bit hard to keep consistency throughout the design") and it flips a button's text colour when contrast fails.

[design-md-library](../../../skills/design-md-library/SKILL.md)'s method runs Pick, Read, "Adapt into the project's
own tokens", "Name the one structural move", then "Hand off to build". Nothing in it looks at the adapted tokens on
the product before the hand-off, so a palette that fails on body text or on a raised surface is found by the
builder, after the tokens are written. The design pipeline doesn't need this (its sketches are judged on a content
fixture taken from today's screen), but the library is also used on its own ("what should the palette be").

## Decisions

All settled. None of them is open.

- **A new method step between "Adapt" and "Name the one structural move":** "**Check it on the product.** Put the
  adapted tokens on one real screen of the project, in light and dark: its own copy, not lorem, with a heading, a
  paragraph, a list or table, a form field, the primary and secondary buttons and a disabled control. Look at body
  text on the background and on each surface, the primary button's label, and the accent on both grounds. Fix a
  failing pair in the token, never on the screen. Swatches hide what a colour does next to text." The steps after it
  renumber.
- **How the screen is made:** the project's running page with the new token file in place, when it runs; otherwise
  one scratch HTML page holding that screen's real copy and the tokens, rendered headless in both themes. The scratch
  page is not committed.
- **The pass mark is the building skill's Floor:** Hallmark's contrast gates on a Hallmark run, impeccable's on an
  impeccable one. The step names no ratio of its own, so the two can't disagree.
- **Step 3 names the roles:** every token is named for its role (text, background, the surfaces, primary, secondary,
  accent), in the words the project already uses, as base-ui rule 6 asks ("named for a role"); the palette holds 3
  to 5 hues, each counted once with its shades.
- **The from-scratch section** ("Writing a DESIGN.md for a project with none") gains one line after its step 1: check
  the palette found in the code the same way before writing it down, and list each failing pair with the
  inconsistencies.

## Files you OWN

- `skills/design-md-library/SKILL.md` (the method and the from-scratch section only)
- The plugin version (`.claude-plugin/plugin.json`, both places in `.claude-plugin/marketplace.json`), the version
  line in `README.md` and `docs/history.md`
- `corpus/wiki/status.md`, `corpus/log.md`

## Files you must NOT touch

- `skills/design-md-library/references/` (the vendored DESIGN.md files and the two adopted references).
- Every other skill.

## Steps

1. Add the check step and the role line to the method, as given, and renumber.
2. Add the from-scratch line.
3. Read the method once more as an agent would: each step says what to do and what done looks like, and the
   hand-off still names Hallmark's Floor and impeccable's bans as the winners.
4. Bump the plugin's minor version the way `corpus/CLAUDE.md` says.

## Acceptance

- [ ] The method has the check step between "Adapt" and "Name the one structural move", with the screen's parts, both
      themes, and the fix-in-the-token rule; step 3 names the roles and the 3 to 5 hues.
- [ ] The step names no contrast ratio of its own; it points at the building skill's Floor.
- [ ] `node scripts/check-skills.mjs` exits 0 and `bash corpus/lint.sh` exits 0.

## Owner steps

- Update the plugin.

## Owner decisions

- Asked 2026-12-02 (owner, task 53): refresh the personal skills "for better human taste" from juxtopposed's work,
  each change as its own brief. The step's place, its parts and the Floor as the pass mark are task 53's calls.

## Outcome (2026-12-04)

Built as specified. Method step 3 names the roles and the 3 to 5 hues; new step 4 "Check it on the product" sits before the structural move, with the pass mark as the building skill's Floor and no ratio of its own; the later steps renumber. The from-scratch section gained one line after its step 1. v0.75.0.
