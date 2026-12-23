# Task 130: A press on a character opens its agent in Claude

**Drawing:** [the approved pictures](../../../design/123-the-session-pane-tabs-pages-and-terrarium/README.md), approved
2026-12-23: `terrarium-card.webp`. A picture shows the pane after all ten briefs, and this brief builds its own part.
Where a number here and the drawing differ, the drawing wins.

**Depends on:** 121 (the action that opens an agent in Claude) and 126 (the tall scene and its tab).

**Builder:** Opus, on the owner's word of 2026-12-23 for this batch.

**Before you start:** run `brief-board guide`. Read `mods/session-panel/CLAUDE.md`, `docs/architecture.md` ("The
terrarium"), `DESIGN.md` and [the live trial](../../wiki/session-panel-press-2026-12.md), part 3 and the recipe.

Filed 2026-12-23 on the owner's words: "I would also like when i click on an agent in terarium should open it in claude.
Same for agents tab." The Agents tab is task 121. What follows was tried that day in a private session whose scene was
drawn with block characters. Nothing was tried over pictures.

## Context

Today pointing at a character writes its name at the bottom left of the scene (`caption`, `terrarium.view.tsx`). A press
makes it hop and opens its page in the Agents tab (`pointAt` in `show.ts`, then `showAgent` in
`terrarium.controller.ts`).

The press reaches the mod as a `ui.message` from the scene's `Client`. From there `$.ui.view` answers
`{"deny":"not person-initiated"}`, and so does a Button inside a `Client`. A Button that the pane's own hook lays over the
scene is the person's own input: from it `$.ui.view` worked, for a running agent and for the main conversation.

A plain Button around a Box is a card. The Box's empty cells showed the scene behind them and took the press. The engine
draws a bar at the left of a card under the pointer. Three things went wrong in the trial and are settled below: the
scene gets a `leave` when the card appears under the pointer, it did not notice the pointer going on to empty ground, and
the character walked on under its card.

## Decisions

All settled. None is open.

- **While the pointer is on a character, a card stands over it.** Its first row, one row above the character's head, is
  the name and `↗` on the caption's paper. The rows under it are empty and show the character. The card is as wide as
  that row and five rows high.
- **A press on the card opens that agent in Claude,** with the action of task 121. On the main conversation's character
  it shows the main conversation again, so the terrarium has its own way back that stops nothing.
- **The pane stays on the terrarium.** When Claude refuses, the agent's page opens in the Agents tab, as a press does
  today.
- **The character still hops when it is pressed,** and the scene wakes for five seconds, not sixty.
- **It stands still while it is pointed at,** and goes on when the card goes.
- **The card goes** with the next pointer event that is not on it. A `leave` that comes as the card appears is not such an
  event. Three seconds after the last pointer event it goes by itself, at a beat of the scene, because nothing tells the
  scene when the pointer leaves the pane from the card.
- **The name at the bottom left goes.** The card is where a name shows.
- **The bar at the card's left is the engine's.** It stays.
- **Over pictures:** look at it in a terminal that draws them. If the card's empty rows hide the picture, the card is its
  first row alone, and the press on the name opens the agent. A press on the character itself then hops and opens the
  page in the Agents tab, as today.
- **The block painter** (`blocks/scene.tsx`) names the agent itself today. It gets the same card.
- **A minor release.**

## Files you OWN

- `mods/session-panel/hooks/features/terrarium/`: `terrarium.view.tsx`, `terrarium.controller.ts`, `show.ts`,
  `over.tsx`, `blocks/scene.tsx`, the world's `poke` and what holds a character still, and the tests
- `README.md` (what a click on a character does), `DESIGN.md` (the terrarium's paragraph about the name), `plugin.json`

## Files you must NOT touch

- `hooks/features/agents/` (use its action as it is), `hooks/pane/`, the painting of a frame (`picture/`, except what the
  card's place needs).

## What to do

1. Tests first: a pointer on a character draws a Button over it with its name and `↗`; its press calls the agent's
   action with that id, and with the main conversation's for its character; a `deny` shows the Agents tab on that agent;
   the pointed character keeps its place over ten beats; a pointer event on empty ground takes the card away; a `leave`
   right after the card appeared does not; three seconds without an event take it away; the name at the bottom is gone.
2. The card, the scene's messages, then the documents.
3. Try it in a private session with the recipe of the trial page: one agent that sleeps a minute. Point at it, press,
   read the transcript, press the main conversation's character. Then do the same in a terminal that draws pictures.

## Acceptance

- [ ] The tests of step 1 pass.
- [ ] In the private session one press on a running agent's character shows its transcript in Claude, and one on the main
      conversation's character shows the main conversation. The agent still runs.
- [ ] The card does not blink while the pointer rests on a character, and it is gone three seconds after the pointer left
      the pane.
- [ ] Say what was seen over pictures, and which form of the card stands there.
- [ ] The builder's captures stand beside the drawing. Where they differ, the outcome says where and why.
- [ ] `npm run check` exits 0 in `mods/` and at the root.

## Owner steps

- `/reload-plugins` in the sessions that are open. Then press a character.
