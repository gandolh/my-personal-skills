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

- [ ] The tests of step 1 pass.
- [ ] In the private session, the report of a done agent starts on the first screen of its page. Quote the page.
- [ ] The builder's captures stand beside the drawing. Where they differ, the outcome says where and why.
- [ ] `npm run check` exits 0 in `mods/` and at the root.

## Owner steps

- `/reload-plugins` in the sessions that are open.
