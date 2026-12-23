# Task 127: An ended agent takes one row, and its page starts with the report

**Drawing:** [the approved pictures](../../../design/123-the-session-pane-tabs-pages-and-terrarium/README.md), approved
2026-12-23: `agents.webp` and `agent-page.webp`. A picture shows the pane after all ten briefs, and this brief builds
its own part. Where a number here and the drawing differ, the drawing wins.

**Depends on:** 121 and 122 (they change the same files of `hooks/features/agents/`), and 126 for the order of the batch.

**Builder:** Opus, on the owner's word of 2026-12-23 for this batch.

**Before you start:** run `brief-board guide`. Read `mods/session-panel/CLAUDE.md`, `docs/architecture.md`, `DESIGN.md`
("Agents") and [the sweep](../../wiki/session-panel-sweep-2026-12.md), findings 6 and 10.

Filed 2026-12-23 on the owner's words: "Do some improvements sweeps for ui/ux", and for the mod as a whole "keep the mod
simple, easy to use". Line numbers are from commit `864fe14`.

## Context

Every agent takes up to three lines in the list (`terminalRow`, `agent-cards.tsx:124`): its name and a time, who it is,
and what it does. For an agent that ended, the second line is `general 8 · Haiku 5.5 · ran 35.6s`, and it repeats under
every row of Done. Eight ended agents take 16 rows.

An agent's page is drawn in this order (`agentDetail`, `agent-detail.view.tsx:64`): the head, the facts, the calls, its
own agents, the prompt, the report. For an agent that is done the report is what the person came for, and it is the last
thing on the page. In the owner's pane the page of a done agent ended in the middle of the prompt, with `↓ 8 more`.

## Decisions

All settled. None is open.

- **An agent in Done or Idle takes one row:** its mark, its name, and how long ago it ended. The type, the model and the
  run time are on its page.
- **A working or waiting agent keeps its three lines.** So does the main conversation.
- **A failed or stopped agent keeps the line that says why,** when it has one: two rows.
- **An agent inside another's tree keeps its indent.** The words `by` and a name, which stood on the second line, move to
  the first line of facts on its page.
- **The page of an agent that ended:** the head, the facts, the report, the calls, its own agents, the prompt.
- **The page of an agent that works or waits:** the head, the facts, the calls, its own agents, the prompt. It has no
  report yet.
- **The prompt is a folded section,** one row `▸ Prompt`, like every other fold of the pane. Open, it shows its first 8
  rows and the button for the rest, as today. Its key `o` goes with its old button.
- **The report shows its first 8 rows** and the button for the rest, as today.
- **Other surfaces** draw the same order. Their cards keep their lines.
- **A minor release.**

## Files you OWN

- `mods/session-panel/hooks/features/agents/`: `agent-cards.tsx`, `agent-detail.view.tsx`, `agents.view.tsx` where a
  card is made, `agents.actions.ts` (`togglePrompt`), `agents.repository.ts` if `isPromptOpen` moves to the pane's folds,
  and the tests
- `DESIGN.md` (the drawing and the paragraphs under "Agents"), `README.md` where it lists what a page shows,
  `plugin.json`

## Files you must NOT touch

- `hooks/pane/`, `hooks/features.tsx`, `hooks/ui/components.tsx`, how many rows a group shows (task 128 changes that).

## What to do

1. Tests first: a done agent's block is one row and holds no type, model or run time; a working one has three lines; a
   failed one with a reason has two; a done agent's page has the report before the calls and the prompt last, folded;
   opening the fold shows the prompt; a working agent's page has no report section; the facts name the starting agent when
   the row used to.
2. The row, the page, then `DESIGN.md`.
3. Look at it in a private session with one agent at work and three that ended.

## Acceptance

- [x] The tests of step 1 pass.
- [x] In the private session, the report of a done agent starts on the first screen of its page. Quote the page.
- [x] The builder's captures stand beside the drawing. Where they differ, the outcome says where and why.
- [x] `npm run check` exits 0 in `mods/` and at the root.

## Owner steps

- `/reload-plugins` in the sessions that are open.

## Outcome (2026-12-24)

Built in session-panel 1.11.0, the commit ending in `(brief 127)`. In the terminal an ended agent is one row, and its page
starts with the report and ends with the prompt, folded.

**In a private session** (Claude Code 2.1.357, one prompt on Haiku 5.5) five agents were started, and one of them started a
sixth. The Agents tab at 40 columns while two still worked:

```
Working 3
 ● Main conversation
   5 calls
 ● Wait for the oven               40s
   general 4 · Haiku 5.5 · context 5%
   Running sleep 110 (first of three)
 ● Sort the shopping list by ais…  40s
   general 3 · Haiku 5.5 · context 5%
   Running sleep 100 (first run)

Done 4
 ✓ List the fonts              38s ago
   ✓ Count the serif fonts     39s ago
 ✓ Check the soup page         39s ago
 ✓ Numără cărțile și țuicile…  40s ago
```

The page of a done agent at 44 columns, 33 rows, in a session filled with invented records. All of it is on the first screen:

```
b: ‹ Back
✓ Check the bread recipe
Done · general-purpose · Haiku 5.5 · by
Check the recipe page
1m 53s · 31.0k tokens · 0 calls

Report
  The page has one line.
  It lists soup, bread and pears, and
  țuica stands last on the șervețel.
  Soup comes first.
  Bread comes second.
  No price is given.
  No shop is named.
  No date is given.…
r: Show all

▾ Calls  0
No calls yet.

▸ Prompt
```

With the last row of the room taken, one more row on this page brings the scroll box back. Task 132 ends that.

**What the brief left open, and what was built:**

- The first line of facts takes a second row when the pane is too narrow for it. Cut to one row, it lost the name after `by` at
  40 and 44 columns, and the model of an agent with a long type, which now stands nowhere else in the terminal.
- `by` and the name are on the page of every agent whose row had them, also of one at work, whose row keeps them.
- The fold of the prompt belongs to the page: another page opens with its prompt folded. As a fold of the pane, one press would
  have left the prompt open on the page of every agent. The stored value of the open page has a new shape, so a session that had
  a page open comes up on the list after the update.
- A stopped agent shows the first line of its report under its name, as a failed one does. One that left no report has one row,
  and the word `Stopped` is on its page.
- A resumed agent shows no report while it works. The old one is kept, and shows again when the agent ends without a new one.

**Against the drawing.** `agents.webp`: the rows, the marks, the weight of the names and the times match at 40, 44, 48 and 60
columns, dark and light. An ended name is no longer bold in the terminal, as drawn. The marks stand one column in from the
heading, where the engine draws its bar under the pointer, and the heading `Done` keeps its green, because the groups and their
colours stay as today. `agent-page.webp`: the order, the head without a blank row and the closed fold match. Three things differ.
The second line of facts still ends in the number of calls, because it says how many failed. It says `31.0k tokens` and the
drawing `31k`: the brief names neither. `Calls` keeps its fold mark until task 132 decides which sections are open.

**Tests.** 13 new ones in `ended-agents.test.tsx`. 18 lines were broken one at a time, and 2 passed at first, so their tests were
written. Now a test fails for each.

**Older tests that changed on purpose:** the ones that read the run time, `stopped` or `by` in the terminal's list read it on the
page. The one of a resumed agent now says that the old report shows again once the agent ended. The one that presses every button
opens the fold first. `agent-rows.test.tsx` named a type that the typings do not have, and gives a whole pane instead, so the
tests pass the type check again.

**Files outside the list of the brief:** `types/index.d.ts` (the stored value), `agents.service.ts` (it saves that value) and
`agent-groups.ts` (one rule for `by`, used by the row and the page).

**The gates** exited 0 in `mods/` and at the root, one after the other. They ran once for this brief and 128 together, with the
changes of 128 in the tree.
