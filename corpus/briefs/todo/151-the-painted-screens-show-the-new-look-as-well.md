# Task 151: The painted screens show the VS Code extension's new look as a third theme

**Depends on:** none.

**Builder:** Opus: it reads a minified bundle and a stylesheet, and has to tell a fault of the copy from a fault of
the mod.

**Before you start:** run `brief-board guide`.

Filed 2026-12-27 from this repo's open todos, which the owner had read and asked to be built: stored data stays as it
is, and nothing a person sees changes without an approved drawing. The code was read again before filing. Line numbers
are from that day.

## Context

The session pane's look in VS Code is checked with painted screens, dark and light. The extension also has a new look,
which it sets for new users (seen by the builder of brief 147), and a pane is drawn by other rules there. No screen
shows it, so a pass says nothing about it.

`mods/session-panel/screens/vscode-mirror.mjs` is a small copy of how the extension draws a pane, and
`mods/session-panel/screens/shoot.mjs` paints 17 screens with it. Its themes are the two names in line 15. Read in the
extension 2.1.353, not run:

- The setting is `claudeCode.newLook`, off by default. With it the page loads another stylesheet, `newLook.css`, where
  148 rules for a pane's elements stand under `[data-look=new]`. Many of them look at the text of an element's inline
  style (`[style*="font-weight: 700"]`) or at a `data-style` attribute with the same text.
- A button is at least 22 px high there, with a margin of 2 px, and its text can wrap (`white-space: normal`). In the
  default look it can't.
- The functions for a Box's and a Text's style are the default ones with a second step, which renames ten colours and
  gives the added and removed lines their own backgrounds.
- `shoot` measures the layout on the first theme's page alone (`mods/session-panel/screens/shoot.mjs:283-284`). That
  is right for dark and light, which differ in colour only, and wrong for a look with taller buttons.

Two smaller points of the same copy:

- **The border of a button.** The copy sets `--vscode-editorWidget-border` to `#313131` and `#e5e5e5`
  (`mods/session-panel/screens/vscode-mirror.mjs:60` and `:91`). The builder of brief 147 found that the theme files
  of the installed VS Code no longer set it, and that its default is the text's colour at a fifth of its strength.
- **The space around the content.** The extension's box for a pane has 8 px inside. A docked pane also has a frame
  around that box, with a line of 1 px and a margin of 4 px at the sides and below. So the content starts 13 px from
  the side of a docked pane. In the copy it is 13 px too: a line of 1 px and 12 px inside
  (`mods/session-panel/screens/vscode-mirror.mjs:173` and `:175`).

## Decisions

All settled. None is open.

- **The new look is a third theme beside dark and light,** and replaces neither: the default look is still what the
  setting gives.
- **It is painted in VS Code's dark colours.** The third theme is there for the layout, and the layout doesn't depend
  on the colours.
- **Its stylesheet is read from the installed extension at each run and isn't copied into the repo.** 148 rules that
  hang on the text of a style would be out of date with the next release, and the file belongs to somebody else.
  `newestExtension` in `shoot.mjs` finds the folder already.
- **The class names are found in that stylesheet at each run,** because their ending changes with each build. When the
  file or a class isn't found, the run says so in one line, paints dark and light as today, and doesn't call the third
  theme passed.
- **The second step of the two style functions is written in the copy by hand,** like the first, and checked by the
  method at the head of the file: the bundle's own piece and the copy's functions on the same props.
- **The new look is measured by itself,** with the same layout checks. A failure names its theme and counts like any
  other.
- **The mod's drawing doesn't change here.** A screen that fails or looks wrong in the new look becomes a todo with
  its picture, because a change to what a person sees is drawn first.
- **The button's border becomes the text's colour at a fifth of its strength:** `#cccccc33` and `#3b3b3b33`, as the
  copy has for `--vscode-inlineChatInput-border`.
- **The space stays as it is,** because the sides come out the same. A comment beside the rule says how the 12 px come
  about.
- **No version of the mod:** `mods/session-panel/screens/` is a tool for its builders.
- **Neither the extension's setting nor any file of the extension is changed.**

## Files you OWN

- `mods/session-panel/screens/vscode-mirror.mjs`, `mods/session-panel/screens/shoot.mjs`
- `mods/session-panel/screens/review-prompt.md`, where it names the themes
- `mods/session-panel/DESIGN.md` (line 66, the paragraph on what VS Code paints)

## Files you must NOT touch

- `mods/session-panel/hooks/`, `mods/session-panel/screens/fixture.tsx`,
  `mods/session-panel/.claude-plugin/plugin.json`

## What to do

1. Paint every screen with today's copy and keep the pictures outside the repo.
2. Change the button's border and paint again. Only the borders that use it may differ: the buttons and the blocks of
   code.
3. Find the second step in the script of the extension's webview by the text `--mod-added-background`. Write it into
   the copy and compare it with the bundle's piece on the props of all 17 screens.
4. Add the third theme: the stylesheet read at the run, the class names, the `data-look` and `data-style` attributes,
   and a measurement of its own.
5. Look at every new picture at 240, 320 and 420 px. Write a todo with the picture for each screen that breaks.
6. In a scratch copy, point the script's list of extension folders at an empty one, and see the line that says the
   third theme is missing.

## Acceptance

- `node screens/shoot.mjs` in `mods/session-panel/` writes three pictures for each of the 17 screens, and its report
  names the third theme and every layout failure in it.
- After step 4 the dark and light pictures are pixel for pixel those of step 2.
- Three screens of the third theme (notes, the Network tab's activity, the agents) are laid beside the same trees
  painted with the bundle's own style functions, and the outcome names every difference.
- The outcome says for each of the 17 screens whether it holds together in the new look, with a todo for each that
  doesn't.
- No rule of the extension's stylesheet is in the diff.
- `npm run check` in `mods/` exits 0, and `npm run check` at the root exits 0.
