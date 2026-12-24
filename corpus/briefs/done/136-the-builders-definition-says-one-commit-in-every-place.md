# Task 136: The builder's definition says one commit in every place

**Depends on:** 115, which wrote the rule into the definition's "Commits" section.

**Builder:** Sonnet: three sentences in one file, no code.

**Before you start:** run `brief-board guide`.

Filed 2026-12-24 from the hand-back of task 115.

## Context

Task 115 made one commit per brief the library's rule, and three sentences of the builder's definition outside the
section it owned still speak of several commits. A builder reads all of them.

In `agent-sources/brief-builder.md`:

- Line 3, the description: "makes the brief-board end move and the closeout commit".
- Line 44: "a later commit that changes only `corpus/` markdown needs no other run".
- Line 108, a batch of briefs: "each one's code commits, end move and closeout before the next one starts".

Lines 43 and 96 say "with its commit" and "with their commits". They are loose, not wrong.

`skills/house-style/references/adoption.md:5` says "one commit per step". That page is about a repo taking on the
harness, where the reformat has to stand alone, so it stays; task 115's last acceptance line found it with its grep.

## Decisions

All settled. None is open.

- **The description:** "makes the brief-board end move and one commit per brief, closeout included". Nothing else in
  it changes, and no word that says when the agent is used.
- **Line 44:** "a later change to `corpus/` markdown alone needs no other run".
- **Line 108:** "each one's commit, end move and closeout before the next one starts".
- **Lines 43 and 96** take the singular where the sentence allows it: "with its commit" stays, "with their commits"
  becomes "with the commit".
- **`adoption.md` stays,** with four words added so the grep's reader sees why: "one commit per step of the adoption".
- **A patch.** No trigger phrase of a skill changes, so no paid eval runs.

## Files you OWN

- `agent-sources/brief-builder.md` (the five lines), `skills/house-style/references/adoption.md` (line 5)
- the version, in the places the check names

## Files you must NOT touch

- The installed copy of the definition under the home folder: the owner refreshes it with `scripts/install-agents.mjs`.
- Every other section of the definition.

## What to do

1. The five lines, then the one in `adoption.md`.
2. Task 115's grep again: it prints the adoption line and nothing else.

## Acceptance

- `grep -n "closeout commit\|code commits\|one commit per step" agent-sources/ skills/ commands/ -r` prints only the
  adoption line, which now ends in "of the adoption".
- `npm run check` exits 0 at the root.
- **Owner:** update the plugin, then `node scripts/install-agents.mjs`.

## Outcome (2026-12-24)

Built in v0.104.5, the commit ending in `(brief 136)`.

- **The description** of `agent-sources/brief-builder.md` reads "makes the brief-board end move and one commit per brief, closeout included".
- **"How you work"** reads "a later change to `corpus/` markdown alone needs no other run".
- **"A batch of briefs"** reads "each one's commit, end move and closeout before the next one starts".
- **The hand-off note** lists "Steps done, with the commit". "With its commit" in the `progress.md` line stays.
- **`skills/house-style/references/adoption.md`** says "one commit per step of the adoption".

The grep of the acceptance prints one line:

```
skills/house-style/references/adoption.md:5:it first. Work on `main`, one commit per step of the adoption,
```

A patch. No trigger phrase of a skill changed, so no paid eval ran. `npm run check` exits 0 at the root.

Owner step after the release: update the plugin, then `node scripts/install-agents.mjs`.
