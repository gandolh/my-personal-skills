# Task 138: The docs-site skill fits under the cut

**Depends on:** none. Task 137 is built.

**Builder:** Sonnet: text moves into a reference page with a pointer left behind, and one test gets a second match.

**Before you start:** run `brief-board guide`.

Filed 2026-12-24 from what task 137 left.

## Context

`node skills/stocktake/scripts/measure.mjs` gives `corpus-docs-site` 6,139 tokens when it is invoked, with the cut at
line 235. What sits after the first 5,000 tokens is the part a session loses when it is compacted. Today that is the
end of "Gotchas", the section on the docs lockfile and `domutils` that task 137 added, the whole "Deliverables
checklist" and "Diagrams and prose quality". The skill was past the cut before task 137 (5,864 tokens); 137's
Acceptance asked for no cut line and could not meet it inside its own files.

Two smaller things from the same hand-back:

- `references/domutils-compat/test/compat.test.js`, the test of `findOneChild`, looks for a name that occurs once in
  its tree. A `findOneChild` that returns the last match passes it.
- "Prerequisites" says Node 20 or newer. The layer needs 22.12 or newer; only its README says so.

## Decisions

All settled. None is open.

- **The skill reads under 5,000 tokens when invoked, with 100 to spare.** About 1,250 tokens move out.
- **What moves is the part of "Gotchas" a builder needs only when the thing happens:** each such item goes whole
  into `references/gotchas.md` under its own heading, and `SKILL.md` keeps one line for it, saying when to read it.
  Nothing is reworded on the way and nothing is dropped.
- **What stays in `SKILL.md`:** the procedure with its phases, the checklist, the section on the docs lockfile and
  `domutils`, and every gotcha that changes what a phase writes. A rule that a phase must follow can't sit behind a
  pointer.
- **Amended 2026-12-24, after the first builder measured it:** the 14 gotchas are 1,250 tokens together, so they
  can't carry the whole move. Three more things move, word for word:
  - the two JSON blocks of Phase 1 (the npm scripts and the tsconfig) become template files in `references/`, beside
    the templates Phase 1 already copies, and Phase 1 names them the same way;
  - "Diagrams and prose quality" becomes a reference page of its own, with one line left that says when to read it;
  - gotcha 12 (theming the reference) moves like the others if the number still needs it.
  "When to use / not" stays where it is: it is the first thing a session reads after the skill loads.
- **`references/migrating-from-starlight.md` follows:** the two lines that say the template and the scripts are in
  `SKILL.md` point at the new files, and its package template asks for Node 22.12 or newer like "Prerequisites".
- **The checklist and the `domutils` section end up before the cut.** `measure.mjs` shows no cut line for the skill.
- **The description doesn't change by a character.** A patch version. No paid eval: the skill isn't a front-door one.
- **The `findOneChild` test gets a tree with two matches and expects the first.** The four files a repo copies
  (`package.json`, `index.js`, `index.d.ts`, `README.md`) don't change, so the package stays 1.0.0 and no repo copies
  again.
- **"Prerequisites" says Node 22.12 or newer.** Every repo of the estate is past it.

## Files you OWN

- `skills/corpus-docs-site/SKILL.md`, and in `skills/corpus-docs-site/references/`: `gotchas.md` (new), the two
  template files and the page for diagrams and prose (new), `migrating-from-starlight.md` (the three lines above)
- `skills/corpus-docs-site/references/domutils-compat/test/compat.test.js`: the one test
- the version, in the places the check names

## Files you must NOT touch

- The other four files of `references/domutils-compat/`, every other skill, `house-style/`, `mods/`

## What to do

1. `measure.mjs` before. List each item of "Gotchas" with its tokens and say for each: stays, or moves, and why.
2. Move them. Read the result top to bottom once as a builder who scaffolds a new site, and say what you would have
   missed.
3. The test: break `findOneChild` so it returns the last match and see the new test fail; the old one passed.
4. `measure.mjs` after.

## Acceptance

- `measure.mjs` shows no cut line for `corpus-docs-site`, and at most 4,900 tokens on invoke.
- Every line that left `SKILL.md` is in a file under `references/`, word for word, and each has its pointer.
- The description is unchanged, and so are the four copied files of `domutils-compat` (their checksums).
- A `findOneChild` that returns the last match fails a test.
- `npm run check` exits 0.
- Owner step after the release: update the plugin.

## Outcome (2026-12-24)

v0.106.1, a patch. `corpus-docs-site` reads 4,875 tokens when it is invoked, before 6,139, and `measure.mjs` shows no
cut line for it. The description is the same. No paid eval ran.

**What moved.** Eleven of the 14 gotchas are in `references/gotchas.md`, each under a heading that says when it is read
and with its old number, which its line in `SKILL.md` still has. The two JSON blocks of Phase 1 are the template files
`references/package-scripts.json` and `references/tsconfig.json`, in the table Phase 1 copies from. The last section is
`references/diagrams-and-prose.md`. Number 12, the theme of the generated reference, had to go too: with it in place the
skill reads 4,974, over the 4,900 of the Acceptance.

**What stayed:** number 1 (the package's name), 9 (Compodoc's coverage gate) and 11 (never edit `docs/wiki/*`), because
a phase follows them and no phase says them in full.

**Word for word.** A script took each line that left `SKILL.md` and looked for the same line in the four new files.
Six lines are in none of them: the old Node line, which this task corrects, the label above the tsconfig block, whose
place the table's row takes, and the four Markdown fences around the two JSON blocks.

**The test.** `findOneChild` is asked for the first of two `p` children. With a `findOneChild` that returns the last
match the old tests all pass and the new one fails. The four files a repo copies have the checksums they had.

**The first try stopped.** All 14 gotchas together are 1,250 tokens, and without any of them the skill still read 4,889,
so the task as first written could not be met. The amendment above came from that.

Owner step: update the plugin.
