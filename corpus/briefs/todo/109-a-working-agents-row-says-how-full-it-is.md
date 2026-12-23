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

- [ ] A test with an agent at 300,000 of 1,000,000 tokens shows `context 82%`, in the warning colour.
- [ ] A row that is too narrow loses the end of the line and never wraps, in the images at 240 px.
- [ ] In a private session with one running agent, the row's share is its tokens over the limit. Quote the numbers.
- [ ] `npm run check` exits 0 in `mods/` and at the root.

## Owner steps

- `/reload-plugins` in the sessions that are open.
