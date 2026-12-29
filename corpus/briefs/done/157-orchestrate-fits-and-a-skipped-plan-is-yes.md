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

## Outcome (2026-12-29)

v0.107.2, a patch. `orchestrate` measures 4,936 tokens up to "never guess it", its last line (5,239 before), and the size report has no cut
line for it.

**Each rule that a moved or dropped line held, and where it stands now.**

| The rule | It stood in | It stands in |
| --- | --- | --- |
| A repo with its own project router uses that one | the intro and "When NOT to Use" | "When NOT to Use", last point |
| With no codegraph skill in the project, mention once that `corpus-flow` §0b can set it up | Step 0 | Step 0, one sentence with the link; in full in `references/routing-template.md`, "The code-graph layer" |
| That mention doesn't hold up the request | Step 0 | Step 0 ("then continue"), and the same section |
| Never create a personal codegraph skill, because the accuracy is measured for each repo | Step 0 | the same section, whole |
| Use exactly the tool or MCP that the user names, in every mode | Step 0 and the principle "Answer questions" | that principle |
| Never `Agent` or `WebFetch` in place of a named tool | Step 0 | that principle |
| A ticket ID: fetch it with the tracker's tool | Step 2 | `references/context-probes.md`; Step 2 names the kind |
| An MR or PR: view it with the host's CLI, and get the diff | Step 2 | the same page; Step 2 names the kind |
| A free-form intent: one `Explore` agent of medium breadth | Step 2 | the same page; Step 2 names the kind |
| A verb alone: the log and the stat against the base | Step 2 | the same page; Step 2 names the kind |
| `routing.md` names the tracker and the host | Step 2 | Step 0, and the head of the same page |
| Ideas first, then the user's pick, then briefs; a big feature goes through `grill-me` first | Step 3, with two quotations as examples | Step 3, without the quotations |

**"Work on the briefs, skip the plan", with only the two skills to read.** `orchestrate`, Step 3: "The `go` on your Route Plan is the approval
`brief-run` needs, so it doesn't ask twice; a skipped plan (the hard gate) is that approval too." `brief-run`, "1. Start or resume", step 4,
begins with "Show the queue and the cap in one message" and goes on: "Then wait for a yes. Don't ask when you have one: the user said "just
go", named the briefs, answered `go` to `orchestrate`'s Route Plan, or skipped that plan (its hard gate says what counts as a skip)." So the
queue is shown and nobody is asked. A blocked brief stays out by step 3 of the same list, and a drawing waits by the hard gate.

**Acceptance.** `git diff` shows no change to a frontmatter and none under `evals/`. `npm run check:fast` exits 0. The full `npm run check`
runs once for tasks 157 and 158 together, after the second; the outcome of task 158 has its result. No test was written, because the change
is text, and no paid eval ran.

Owner step: update the plugin.
