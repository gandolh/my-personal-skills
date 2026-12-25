# Task 144: The pencil never stands alone on a line of the tab row

**Drawing:** design/144-the-pencil-never-stands-alone-on-a-line/, approved 2026-12-25. Where a number here and the
drawing differ, the drawing wins.

**Depends on:** none.

**Builder:** Sonnet: one wrapper around two buttons and its test.

**Before you start:** run `brief-board guide`.

Filed 2026-12-24 from this repo's open todos, which the owner had read and asked to be built: stored data stays as it
is, and nothing a person sees changes without an approved drawing. The code was read again before filing. Line numbers
are from that day.

## Context

In VS Code the tabs are buttons that wrap. At a pane of 320 px the first four fit on one line and the pencil of Notes
stands alone under them, which looks like a mistake.

`drawTabRow` (`mods/session-panel/hooks/pane/tab-row.view.tsx:13-26`) hands the tabs to `Choice`
(`mods/session-panel/hooks/ui/components.tsx:124-131`), a row with `flexWrap="wrap"`. Seen by the builder of brief 134
and in the screens that `mods/session-panel/screens/shoot.mjs` paints:

| Pane   | Today                                                |
| ------ | ---------------------------------------------------- |
| 240 px | "Agents Files Network", then "Questions 2, ✎ 5"      |
| 320 px | "Agents Files Network Questions 2", then "✎ 5" alone |
| 420 px | everything on one line                               |

At 320 px the line ends 19 px before the edge, and the pencil needs 38 px and a gap of 7. So one line is impossible
there without a cut word. The todo's idea, to drop the flower as the terminal does, can't help: `hasTerrarium`
(`mods/session-panel/hooks/features/terrarium/terrarium.view.tsx:25-27`) is true in the terminal only, so there is no
flower in this row.

## To draw first

- **At 320 px, dark and light, today beside the proposal:** "Agents Files Network" on the first line, "Questions 2"
  and "✎ 5" together on the second. The row stays two lines high, so nothing under it moves.
- **At 240 px and at 420 px:** as today. Show both, because the drawing says that they don't change.
- **Without counts at 320 px,** where the pencil has more room: show which of the two pictures it is.

## Decisions

All settled. None is open.

- **Questions and Notes wrap as one piece,** a row without wrapping around the last two buttons. No word, no order and
  no colour changes, and the hotkeys stay 1 to 5.
- **`Choice` learns it from its caller,** by an optional field. The two parts of the Network tab
  (`mods/session-panel/hooks/features/network/network.view.tsx:53`) don't pass it and stay as they are.
- **The terminal isn't touched.** Its row is one line at every width.
- **A minor version of the mod,** since a person sees it.

## Files you OWN

- `mods/session-panel/hooks/ui/components.tsx` (`Choice` only), `mods/session-panel/hooks/pane/tab-row.view.tsx`
- `mods/session-panel/hooks/pane/tab-strip.test.tsx`, `mods/session-panel/DESIGN.md` ("Layout")
- `mods/session-panel/.claude-plugin/plugin.json` (the mod's version)

## Files you must NOT touch

- `mods/session-panel/hooks/pane/tab-places.ts`, `mods/session-panel/hooks/features/`

## What to do

1. Read the approved drawing.
2. Make the change. The test "tabs: on the other surfaces they are buttons with a digit each, as before" stays as it
   is; add one that finds the last two buttons in one box that doesn't wrap.
3. Paint the screens before and after with `node screens/shoot.mjs` and lay them side by side at 240, 320 and 420 px.

## Acceptance

- The built page or window is captured beside the pictures in `design/144-the-pencil-never-stands-alone-on-a-line/`,
  and the outcome names every difference.
- The painted screen at 320 px matches the drawing, dark and light. The ones at 240 and 420 px are the same as before,
  pixel for pixel.
- The Network tab's two parts look the same as before.
- `npm run check` in `mods/` exits 0, and `npm run check` at the root exits 0.

## Outcome (2026-12-25)

Built in session-panel 1.18.0, the commit ending in `(brief 144)`. `Choice` has an optional field, `lastTogether`, with
the number of buttons at the end that stand in a box without wrapping. The row of tabs passes 2, for Questions and Notes.
The two parts of the Network tab pass nothing.

**The painted screens,** all 17 in dark and light, before and after, compared pixel by pixel for each width:

| Width | Pictures that are the same | What differs |
| --- | --- | --- |
| 240 px | 34 of 34 | nothing |
| 320 px | 0 of 34 | the two lines of the tab row, and nothing under them |
| 420 px | 34 of 34 | nothing |

At 320 px the first line holds Agents, Files and Network, the second Questions and the pencil. The row is two lines high as
before. Without counts it is the same picture: there too the pencil stood alone, because the line had 29 px left and the
pencil needs 29 and a gap. The Network tab's two parts didn't move at any width.

**Beside the drawing,** dark and light, at three times the size: the same buttons on the same lines. The drawing has 3 open
questions and the painted screen 2. The rows of the picture stand up to two pixels lower than drawn, and so do those of the
screen before the change beside the drawing's `today.webp`, so that comes from how the two were enlarged.

**The test** finds the buttons of the row by the box they stand in: the first three in one that wraps, the last two in one
that doesn't, and the Network tab's two parts in one box. It failed before the change. It failed again with the field not
passed, with 2 as the field's default, and with a wrapping inner box. The test of the digits is unchanged.

`npm run check` exits 0 in `mods/`, and at the root after the last brief of this run. Owner step: `/reload-plugins` in the
sessions that are open.
