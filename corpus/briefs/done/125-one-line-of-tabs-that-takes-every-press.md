# Task 125: One line of tabs that takes every press

**Drawing:** [the approved pictures](../../../design/123-the-session-pane-tabs-pages-and-terrarium/README.md), approved
2026-12-23: `agents.webp`. The tab row is the first row of every picture. A picture shows the pane after all ten briefs,
and this brief builds its own part. Where a number here and the drawing differ, the drawing wins.

**Depends on:** 124 (after it the tabs are Agents, Files, Network, Questions; task 126 adds the fifth).

**Builder:** Opus, on the owner's word of 2026-12-23 for this batch.

**Before you start:** run `brief-board guide`. Read `mods/session-panel/CLAUDE.md`, `docs/architecture.md`, `DESIGN.md`
and [the live trial](../../wiki/session-panel-press-2026-12.md), parts 1 and 2 and the recipe.

Filed 2026-12-23 on the owner's words: "Could you reorganize the tabs logic, it's sometimes hard to click and i don't like
that it breaks on two lines." Why a press is lost was tried that day in a private session, on Claude Code 2.1.357. Line
numbers are from commit `864fe14`.

## Context

The tabs are plain Buttons with a digit as their key, in a box that wraps (`drawTabs`, `pane/pane.view.tsx:43`; `Choice`,
`ui/components.tsx:124`). The terminal draws them `1: Agents 2: Files 3: Network 4: MCP 5: Questions 5`, which is wider
than the owner's 44 columns, so the row takes two lines.

What the trial found about presses:

- A plain press never failed: 280 of 280, with the keyboard in the prompt or in the pane, idle or at work.
- **Two gestures lose it, and both are Claude Code's.** When the pointer crosses into another cell while the button is
  down, Claude Code takes it for a text selection (0 of 10). A second press within half a second and one cell of the first
  is a double-click (0 of 10), also when the first press hit nothing.
- **The target is the label alone.** The cell between two tabs is dead, and so is the row above.
- A row drawn as a `Client` hears `down` itself, and the transcript neither selects nor scrolls while it holds the pointer.
  It took 10 of 10 presses in each of those gestures.
- A width asked with `$.ui.open` does not win against a width the person once dragged. The row has to fit the pane it
  gets.

## Decisions

All settled. None is open.

- **In the terminal the tab row is a `Client`,** a surface module `hooks/pane/tab-strip.tsx` like the terrarium's
  `over.tsx`. It draws the labels and posts `{ tab }` on `down`. A `ui.message` hook of the pane shows that tab.
- **The terrarium's `ui.message` hook answers only its own elements.** Both post to the same pane, and a tab press must
  not wake the scene.
- **One space on each side of a label, and the labels touch.** A label's spaces are part of its target, so no cell between
  two tabs is dead.
- **The strip is two rows high:** the labels, and the blank row under them, which presses the label above it. The frame
  draws no second blank row there.
- **The chosen tab** is bold, in the theme's `text` on its `subtle`, spaces included. The others are dim. The count on
  Questions keeps its colour and stands inside its label.
- **No digit is drawn.** `1` to `9` still choose a tab by its place while the pane has the keyboard, through a `ui.key`
  hook with `{ component: "Pane" }`. If the key does not arrive there in the live trial, keep the keys with Buttons that
  have a `hotkey` inside a Box of `height={0}` and `overflow="hidden"`: in the trial they were not drawn and their keys
  worked.
- **The row never takes a second line.** When the labels with their spaces are wider than the pane, they stand with one
  space between them. When that is still too wide, the row is cut at the pane's edge. What is visible presses.
- **Where the terminal has no `Client`,** the row is plain Buttons without a `hotkey`, each in a Box of fixed width, one
  row high, that does not shrink. That is one line with no dead cell; the two gestures still lose there.
- **Other surfaces keep `Choice` as it is.** So does the second row of Network (`Activity`, `Writes`).
- **A minor release.**

## Files you OWN

- `mods/session-panel/hooks/pane/`: `pane.view.tsx`, a new `tab-strip.tsx`, the hooks for its message and its keys (in a
  new `pane.controller.ts`, registered from `app.controller.ts`), and tests
- `hooks/features/terrarium/terrarium.controller.ts`: the one check of whose message it is
- `README.md` (the sentence about the digits), `DESIGN.md` (the row `Choice` of its components table and the paragraph
  about the order of the pane), `docs/architecture.md` (one line for the new module), `plugin.json`

## Files you must NOT touch

- `hooks/features.tsx`, `hooks/ui/components.tsx` (`Choice` stays for the other surfaces), every feature's view.

## What to do

1. Tests first: the widths (four labels, with and without a count, fit 44 columns on one line; at 30 columns the labels
   stand one space apart; at 20 the row is cut and stays one line), which label owns which column, the message that
   chooses a tab, a message of the strip that leaves the scene asleep, a digit that chooses the tab at its place, and the
   other surfaces drawing `Choice` as before.
2. The strip, the hooks, then the documents.
3. Try it in a private session with the recipe of the trial page, at 44 columns: 20 plain presses on two tabs in turn; 10
   presses that move one column while held; 10 pairs of presses 0.2 s apart on neighbouring tabs; one press on the blank
   row under a label; the digits with the keyboard in the pane.

## Acceptance

- [x] The tests of step 1 pass.
- [x] In the private session all presses of step 3 are taken. Quote the counts.
- [x] The row is one line at 44 columns with a two-digit count on Questions. Quote it.
- [x] A press on a tab does not start the terrarium's clock.
- [x] Say which way the digits arrive: the `ui.key` hook or the hidden Buttons.
- [x] The builder's captures stand beside the drawing. Where they differ, the outcome says where and why.
- [x] `npm run check` exits 0 in `mods/` and at the root.

## Owner steps

- `/reload-plugins` in the sessions that are open. Then press the tabs fast.

## Outcome (2026-12-23)

Built in session-panel 1.9.0, the commit ending in `(brief 125)`. In the terminal the tabs are one line at every width, and a
press counts when the button goes down.

**The presses,** in private sessions on Claude Code 2.1.357, sent as raw mouse bytes and counted by a line in the debug log:

| Press | At 40 columns, idle | At 40 columns, Claude and an agent at work | At 44 columns |
| --- | --- | --- | --- |
| plain, two tabs in turn | 20/20 | 20/20 | 20/20 |
| the first and last cell of each label, its spaces | 8/8 | 8/8 | 8/8 |
| moves one column while held | 10/10 | 10/10 | 10/10 |
| moves one row while held | 10/10 | not tried | 10/10 |
| pairs 0.2 s apart on neighbouring tabs | 20/20 | 20/20 | 20/20 |
| the blank row under each label | 4/4 | 4/4 | 4/4 |
| a digit, the keyboard in the pane | 4/4 | 4/4 | 4/4 |

Every press after the first lands right after a drawing, because the press before it changed the tab.

- The sessions took one prompt, $0.0127 on Haiku 5.5. The one at 44 columns had a configuration folder of its own, where the
  count of 12 was written into the trial copy.
- **The digits arrive through the `ui.key` hook.** No hidden Buttons were needed. The hook names the keys `1` to `9`, so no
  other key waits for it.
- **The row at 44 columns with a two-digit count:** ` Agents  Files  Network  Questions 12 `, 38 columns. It keeps its spaces
  down to 38 columns with that count and to 35 without one. Below that the labels stand one space apart, 33 and 30 columns
  wide. Below that the row is cut. The flower of task 126 adds three columns: 41 with a two-digit count.
- The space between two labels that stand close presses the label before it, and is not filled with the chosen one.
- Only the left button presses a tab.
- A press on a tab starts no clock of the scene. A test counts the timers that the mod asks for.

**Tests.** 11 new ones. 23 lines were broken one at a time. Two breaks passed at first. One was a rule nothing needed, so it is
gone: the tab's name is always known when the row is drawn. The other was the scene's own check of who posted, and its test
now counts timers in place of pictures. Now a test fails for each. The test kit can't press a key in a pane, so the hook of the
digits is called by hand in its test, and the way from the drawn row to the digit was only tried in the sessions.

**Against the drawing.** The first row of `agents.webp` matches in place, weight and fill at 40, 44, 48 and 60 columns, dark
and light. The flower is of task 126.

**Older tests that changed on purpose:** those that pressed a tab's Button in the terminal, or read it, go through two helpers
in `tests/support.ts`. One filter in `capture.test.tsx` looked for `"name"` anywhere in the drawn tree. The row of tabs now has
a field of that name, so the filter looks for the text a page shows.

**Files outside the list of the brief:** `mods/eslint.config.js` and `mods/knip.json` name each surface module, and now this one.

**The gates** exited 0 in `mods/` and at the root, one after the other. They ran once for this brief and 126 together, with the
changes of 126 in the tree.
