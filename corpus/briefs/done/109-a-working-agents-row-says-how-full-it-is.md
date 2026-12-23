# Task 109: A working agent's row says how full it is

**Depends on:** 108 (the limit it reads, and the colours).

**Builder:** Sonnet: one number on a row that exists.

**Drawing:** [the approved pictures](../../../design/108-the-pane-shows-how-full-the-context-is/README.md), the two of the
Agents tab.

**Before you start:** run `brief-board guide`. Read `mods/session-panel/CLAUDE.md` and "Agents" in `DESIGN.md`.

Filed 2026-12-22 from [the context-mode research](../../wiki/context-mode-2026-12.md), idea 2, on the owner's yes.

## Context

In 14 days 40 of 393 agent runs were compacted on the way, 53 times in all. A compacted builder goes on from a summary.
The builder's hook now tells it when its run gets long
([brief 99](../done/99-a-long-build-stops-at-a-clean-point.md)), but the owner can't see which agent is close. The tokens
stand only on the agent's own page (`agent-detail.view.tsx:91`).

**The engine's own figure misleads.** The agent list has `tokenCount` and `contextWindowSize`. Tried live on 2026-12-22, an
Opus agent's `contextWindowSize` was 1,000,000. But agents are compacted at a median of 368,000 tokens, and none of 407
runs went past 367,047 in one request. A share of that window would read 37% on an agent that is about to be compacted.

**`tokenCount` is the right number.** Its comment says it holds all the agent's output, which would read about 49% too high
at the end of a long run. Tried over six steps, it holds the latest request and that request's own output only.

## Decisions

All settled. None is open.

- **The limit** is `min(contextWindowSize, rawMaxTokens) - (rawMaxTokens - autoCompactThreshold)`, with the last two as
  task 108 keeps them for the session. That gives 367,000 for a window of 1,000,000, as counted, and 167,000 for one of
  200,000, which no run has tested. An agent with a lower `autoCompactWindow` of its own isn't told apart, because the
  list doesn't say it. None of ours has one.
- **It stands at the end of the row's second line:** `general 1 · Opus 5.5 · context 62%`. The word is there because a bare
  `62%` beside a running time reads as progress.
- **Working and waiting agents only.** An agent that ended keeps its tokens on its page.
- **From 75% the part `context 82%` takes the quota's colours,** through `writeTone(kit)`; the rest of the line stays dim.
- **A doubled count is dropped,** by task 108's rule. `tokenCount` may double after an agent asks the advisor; this wasn't
  tried. The reading before it comes from the agent's `tokenSamples`.
- **No number, no part:** before the agent's first reading, or before the session knows its limit.
- **The agent's page** says `228k of 367k tokens` in place of `228.0k tokens` while it works.

## Files you OWN

- `mods/session-panel/hooks/features/agents/` (`agent-tree.ts`, `agent-cards.tsx`, `agent-detail.view.tsx`,
  `agents.context.ts`, `agent-texts.ts` and their tests)
- A function for the limit in `hooks/features/fill/`, the mod's `README.md` and `DESIGN.md`, `screens/fixture.tsx`, and
  `plugin.json` (1.4.0)

## Files you must NOT touch

- The terrarium: a character doesn't change with its agent's fill. The agents' records in the state.

## What to do

1. The limit, tests first: windows of 1,000,000 and 200,000, no window, no threshold, one doubled count.
2. The part on the row, on both kinds of row (terminal and card), then the page.
3. Update the two examples in `DESIGN.md`. Run `node screens/shoot.mjs` and look at the images.

## Acceptance

- [x] A test with an agent at 300,000 of 1,000,000 tokens shows `context 82%`, in the warning colour.
- [x] A row that is too narrow loses the end of the line and never wraps, in the images at 240 px.
- [x] In a private session with one running agent, the row's share is its tokens over the limit. Quote the numbers.
- [x] `npm run check` exits 0 in `mods/` and at the root.

## Owner steps

- `/reload-plugins` in the sessions that are open.

## Outcome (2026-12-23)

Built in session-panel 1.4.0, the commit ending in `(brief 109)`. Each rule was then broken once, 13 breaks in all. One found
no failing test, because the line it broke did nothing, and the line is gone.

**The private session,** one Haiku 5.5 agent on Claude Code 2.1.357. The list gave its window as 1,000,000, and the session
compacts at 367,000 of a window of 400,000, so the agent's limit is 367,000.

| `tokenCount` then | Of 367,000 | The row |
|---|---|---|
| 7,303 | 1.99% | `general · Haiku 5.5 · context 2%` |
| 16,440 | 4.48% | `context 4%` |
| 26,181 | 7.13% | `context 7%` |

The session cost $0.0081 by `/cost`. The counts are the last entry of `tokenSamples`, read by a throwaway second mod,
because the debug log blanks a field named `tokenCount`.

**What `tokenSamples` holds,** in that run:

- A 0 before the first answer, and then only the latest count while there was one reading (7,387, then 7,303).
- One entry more about every five seconds after that, and a 0 stayed first. The 7,000 reading did not stay.
- The last entry follows `tokenCount` between the five seconds (25,717, then 25,929, in the same place).
- The same count again and again while the agent waits for a command (26,004 six times).

**While it holds one reading,** the row shows that reading as it is: there is nothing to compare it with. So a doubled first
reading would show. With a 0 alone, the row has no share.

**The doubled count** is compared with the last different sample, or the same count sampled twice would confirm itself. The
limit of this: the list keeps 16 samples, about 80 seconds. A doubled count that stands longer than that pushes the reading
before it out, and then shows. The pane keeps no readings of its own, because the agents' records were not to change. The
advisor's doubling itself was again not seen.

**The pictures** have the two shares of the drawing, `context 62%` for the main conversation's row and `context 82%` and
`context 65%` on the agents, dark and light, at all three widths. At 240 px the line loses its end and does not wrap. Nothing
differs from the drawing that was seen. The drawing had no picture of a working agent's page, which now reads
`301k of 367k tokens`.

Settled while building:

- **From 90% the part is in the error colour,** as the quota's is: the colour rule is the quota's own, `shareTone`.
- **An agent that left the list has no share,** because the window comes from the list.

