# Task 126: The terrarium is a tab of its own

**Drawing:** [the approved pictures](../../../design/123-the-session-pane-tabs-pages-and-terrarium/README.md), approved
2026-12-23: `terrarium.webp`. A picture shows the pane after all ten briefs, and this brief builds its own part. Where a
number here and the drawing differ, the drawing wins.

**Depends on:** 120 (without its PNG writer a tall scene costs more than today's) and 125 (the tab row).

**Builder:** Opus, on the owner's word of 2026-12-23 for this batch.

**Before you start:** run `brief-board guide`. Read `mods/session-panel/CLAUDE.md`, `docs/architecture.md` ("Cost", "The
terrarium"), `DESIGN.md` and [the research](../../wiki/session-panel-terrarium-2026-12.md), part C.

Filed 2026-12-23 on the owner's words: "btw i think we can do terrarium as a tab itself." The numbers were measured that
day in a copy, without a compiler. Nothing ran in a live session.

## Context

The scene stands under every tab (`drawUnderTabs` in `hooks/features.tsx`), 12 rows high, with a button that folds it to
the row `▸ Terrarium`. In the owner's pane of 30 rows that leaves 8 rows for a list: eight agents had ended and one
showed. Folded, the pane has no scene at all.

It also plays under every tab, so it costs its frames while the person reads Files.

A scene of 24 rows was measured with the changes of task 120: at 125 ms it costs 46% less CPU and 40% fewer bytes than
today's 12 rows, and sends 21% more blits. On today's PNG writer it would cost 27% more CPU.

The height is named in few places: `SCENE_ROWS` and `TANK_HEIGHT` (`world/tank.ts`), used in `show.ts`,
`picture/view.ts` and `terrarium.view.tsx`. Two kept values lack it: the key of `paintPicture` (`picture/picture.ts`)
holds the width and the sky only, and `isNew` in `viewScene` (`show.ts`) has no height. Without both, a new height keeps
the old picture. The block painter (`blocks/`) counts real rows for its ground.

## Decisions

All settled. None is open.

- **`terrarium` is the fourth tab,** before Questions, so the count on Questions grows into free space.
- **Its label is the flower `✿`,** the owner's choice of 2026-12-23 over the word. With one space on each side it takes
  three columns.
- **The scene fills the tab.** Its height is the room under the tabs, rounded down to a multiple of 3 so no tile is cut:
  at least 12 rows, at most 24. In the owner's pane that is 21. In a pane too short for 12 rows the top of the scene is
  cut.
- **The room is a value of the pane:** `kit.bodyRows` less the tab strip's 2 rows, one blank row and the rows of the
  meters. `drawUnderTabs` says how many rows it draws, and `PaneView` carries the result as `room`. Tasks 128, 129 and 132
  use it too.
- **The extra height is shared by the floor and the sky** ("half and half" in the research, about ten lines in
  `picture/view.ts`). At 12 rows the picture is the same as today's, byte for byte. The terminal never enlarges a small
  picture: it would blur.
- **The block painter keeps its 12 rows at the bottom** and gets sky above them.
- **The scene is drawn outside the box that scrolls,** at the pane's full width. `Frame` says so with one field.
- **It plays only while its tab shows.** When another tab is drawn its clock stops. When its tab opens, it starts with a
  new world, so everybody stands in place and nobody walks in from the edge at once.
- **The fold goes:** the button, the row `▸ Terrarium`, the stored size and its key, `restoreScene`, and with them
  `terrarium.service.ts`, `terrarium.repository.ts` and `terrarium.actions.ts` if nothing else is left in them. The stored
  key is deleted at the session's start.
- **Nothing of the scene stands under the tabs.** Only the meters do.
- **No tab where there is no scene:** on other surfaces, in a terminal without `Client`, and in a pane narrower than 40
  columns. `listTabs` gets the view to know that.
- **Not here:** a press on a character (task 130) and new things to do in the scene (task 131).
- **A minor release.**

## Files you OWN

- `mods/session-panel/hooks/features.tsx` (`TABS`, `listTabs`, `drawTab`, `drawUnderTabs`, `startFeatures`),
  `hooks/app.controller.ts` (the two calls that change), `hooks/pane/pane.service.ts` (`room` in `PaneView`),
  `hooks/pane/pane.view.tsx` (the field of `Frame`)
- `hooks/features/terrarium/`: all of it, with its tests
- `README.md` and `DESIGN.md` where they say where the scene stands and how it folds, `docs/architecture.md` ("The
  terrarium"), `plugin.json`

## Files you must NOT touch

- `hooks/pane/tab-strip.tsx`, every other feature's view, `hooks/ui/components.tsx`.

## What to do

1. Tests first: the tabs are five in a terminal of 44 columns and four at 39; the room for 28 body rows and three meters
   is 22, and the scene is 21 rows; at 12 rows the picture's tiles equal today's; a new height paints a new picture (both
   kept values); drawing another tab stops the clock and sends no blit; the tab's first drawing has every character at its
   place; the block painter's ground is its last 12 rows; the stored fold key is gone after the start.
2. The height as a value, then the tab, then what goes.
3. Measure in a live session in a terminal that draws pictures, as "Cost" in `docs/architecture.md` says: the process's
   share of one core while three ended agents wander with the tab open, and with Files open. Compare with the two readings
   task 120 quotes.

## Acceptance

- [ ] The tests of step 1 pass.
- [ ] With Files open the mod costs what a session costs whose scene is at rest. Quote both readings.
- [ ] With the terrarium open and three agents wandering, the share of one core is no higher than today's 12 rows before
      task 120. Quote both. If it is higher, lower the cap from 24 rows to 18 and say so.
- [ ] Nothing in the tab scrolls, and dragging the pane taller repaints the scene at the new height.
- [ ] The builder's captures stand beside the drawing. Where they differ, the outcome says where and why.
- [ ] `npm run check` exits 0 in `mods/` and at the root.

## Owner steps

- `/reload-plugins` in the sessions that are open. Then open the new tab.
