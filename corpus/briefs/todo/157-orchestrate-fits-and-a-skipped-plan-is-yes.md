# Task 157: orchestrate fits under the cut, and a skipped plan is brief-run's yes

**Depends on:** none

**Builder:** Opus: it shortens the text that keeps the router from building unasked, and no rule may get lost.

**Before you start:** run `brief-board guide`.

Filed 2026-12-29 from the open todos of this project, after each was read again in the code. Line numbers are from
that day.

## Context

After a compaction Claude keeps the first 5,000 tokens of a skill. `orchestrate` has about 5,240, so its last
principles fall off, "never push without the user's go" among them. This brings it back under the cut, and closes a
gap: a person who skipped the Route Plan is not asked for a yes again by `brief-run`.

From the todo `orchestrate-is-past-its-first-5000-tokens`. The cut falls at line 238 of `skills/orchestrate/SKILL.md`,
and the principles run from line 229 to 247 (measured with `skills/stocktake/scripts/measure.mjs`, which counts 2.7
characters to a token).

The gap: `brief-run` shows its queue and waits for a yes, unless the person said "just go", named the briefs, or
answered `go` to the Route Plan (`skills/brief-run/SKILL.md:58-60`). `orchestrate` says the same about the `go`
(`skills/orchestrate/SKILL.md:146`). Since version 0.107.0 a person can skip the plan, and then there is no `go`.
Neither skill says what `brief-run` does then.

## Decisions

All settled. None is open.

- **Text that only some requests need moves to a reference. What stands twice is said once. No rule changes.**
- **To `skills/orchestrate/references/routing-template.md`:** the paragraph on the code-graph layer (lines 88-92),
  whole. One sentence stays: with no codegraph skill in the project, mention it once, with the link.
- **To a new page `context-probes.md` in the same folder:** the table of the conditional probes (lines 126-133),
  whole. One sentence stays, with the four kinds of input that need it and the link.
- **Said once:** "This is the generic variant" (lines 20-21) goes, because "When NOT to Use" says it at line 56. The
  named-tool override (lines 94-95) goes into the principle at line 239, which gets its words: exactly the tool or MCP
  the user names, never `Agent` or `WebFetch` in its place.
- **The two quotations at the end of line 166 go.** They are examples of a rule that stands in full before them.
- **The hard gate, Steps 3 to 6 and the other principles keep their words,** apart from the clause below.
- **A skipped plan is the yes that `brief-run` needs.** A brief in `todo/` was agreed on when it was filed there, and
  the person has just said that they want no plan. `brief-run` still shows the queue and the cap in its one message,
  and then starts. A blocked brief stays out of the queue, and a drawing still waits for its yes.
- **One clause in each of the two skills says so.** The words that count as a skip stay in the hard gate alone.
- **No paid eval.** The first half moves text and changes no rule. The second touches when `brief-run` asks, but no
  scenario has a skipped plan together with "the briefs", so a run wouldn't measure it. `evals/README.md` asks for one
  only when a change can move the results by a good margin.
- **A patch version,** because this repairs what 0.107.0 left open. Neither `description` changes.

## Files you OWN

- `skills/orchestrate/SKILL.md`, `skills/orchestrate/references/routing-template.md`,
  `skills/orchestrate/references/context-probes.md` (new)
- `skills/brief-run/SKILL.md` (lines 58-60)
- The places that carry the plugin's version, as `npm run check` lists them, and `docs/history.md`
- `corpus/wiki/decisions-agent-workflow.md` (the skip counts as the yes, with what was rejected: asking once more),
  `corpus/wiki/status.md`, `corpus/log.md`

## Files you must NOT touch

- The frontmatter of both skills, `commands/`, `evals/`, `skills/orchestrate/references/intent-spine.md`, every other
  skill

## What to do

1. Write down each rule that a line you will move or drop holds, one line for each.
2. Make the moves, then the two clauses.
3. For each line of step 1, find where the rule stands now.
4. Measure: `node skills/stocktake/scripts/measure.mjs --upto skills/orchestrate/SKILL.md "never guess it"`. The same
   moves on a copy gave 4,913 on 2026-12-29.
5. The version, the history and the pages.

## Acceptance

- The measure of step 4 is at most 4,950, so that a line can still be added, and the size report has no cut line for
  `orchestrate`.
- The outcome has the table of steps 1 and 3, with no rule left without a place.
- `git diff` shows no change to a frontmatter and none under `evals/`.
- A reader who has only the two skills and the request "work on the briefs, skip the plan" can say that the queue is
  shown and nobody is asked. The outcome quotes the two lines.
- `npm run check` exits 0. Deploy step: none.
