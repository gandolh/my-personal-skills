# Task 147: The painted screens follow the newer VS Code extension

**Depends on:** none.

**Builder:** Opus: it reads a minified bundle and has to tell a real difference from a renamed one.

**Before you start:** run `brief-board guide`.

Filed 2026-12-24 from this repo's open todos, which the owner had read and asked to be built: stored data stays as it
is, and nothing a person sees changes without an approved drawing. The code was read again before filing. Line numbers
are from that day.

## Context

The session pane's look in VS Code is checked with painted screens, made by a small copy of how the extension draws a
pane. The copy was made from version 2.1.332 and a newer one is out (2.1.353 when the todo was written), so a pass
says less than it did.

The version is `MIRRORED_VERSION` in `mods/session-panel/screens/vscode-mirror.mjs:5`. `warnOnVersionDrift`
(`mods/session-panel/screens/shoot.mjs:175-183`) prints a warning at each run that names both versions and the file to
compare. `mods/session-panel/DESIGN.md:66` says what VS Code paints and what it ignores, for 2.1.332. Seen by the
builder of brief 134.

## Decisions

All settled. None is open.

- **Compare, then change only what differs:** the elements and what each becomes, the style properties that are kept,
  the theme's colour names (`THEME_KEYS`) and the limits (`PANE_LIMITS`).
- **The version moves to the one that is installed on the day,** not to a number from this brief.
- **The mod's drawing doesn't change here.** If a screen now fails or looks different, that is a new todo with the
  picture, because a change to what a person sees is drawn first.
- **The method goes into the head of the copy:** how the place in the bundle was found, in three or four lines, so the
  next comparison starts there.
- **No path of a machine is written down.** The script finds the extension by itself.
- **No version of the mod:** `mods/session-panel/screens/` is a tool for its builders.

## Files you OWN

- `mods/session-panel/screens/vscode-mirror.mjs`, `mods/session-panel/DESIGN.md` (that paragraph)

## Files you must NOT touch

- `mods/session-panel/hooks/`, `mods/session-panel/screens/fixture.tsx`

## What to do

1. Paint every screen with today's copy and keep them.
2. Find the pane's drawing in the extension's webview file by strings that a build doesn't rename, such as the names
   of the theme variables. Compare the four things above.
3. Change the copy, paint again and lay old and new side by side.
4. Check two of the painted screens against the real extension, or say in the outcome that nobody could.

## Acceptance

- `node screens/shoot.mjs` ends without the warning about versions.
- The outcome note lists each difference that was found, or says "none" for each of the four things.
- `npm run check` in `mods/` exits 0, and `npm run check` at the root exits 0.

## Outcome (2026-12-25)

The copy follows the extension 2.1.353, the commit ending in `(brief 147)`. No version of the mod.

**How a renamed thing was told from a changed one.** The bundle's own piece, from the theme's names to the functions for a Box's and a
Text's style, was cut out and run beside the copy's functions on the same props, and the results were compared. So a new name in
the bundle can't show up as a difference. The method stands at the head of `vscode-mirror.mjs`.

| What was compared | Differences |
| --- | --- |
| What each element becomes | none on the 17 screens, which hold Boxes, Texts and Buttons only. Off them: Markdown is laid out there and plain in the copy, an Input can have several rows, and a picture (`Svg`) is new. The copy has none of the three |
| The style properties that are kept | none: 3,561 elements of the screens and 15,032 props tried by hand, all the same |
| The theme's colour names | none: the same 18 names with the same variables. One variable behind them differs, see below |
| The limits | none: 10,000 elements, 32 levels, 262,144 characters. New are 500 pictures for a panel |

**The one change in the copy.** `--app-input-border`, the colour of a bar's empty part (`promptBorder`), takes VS Code's
`inlineChatInput.border` first and `input.border` only without it. In the light theme the empty part of a bar is a shade lighter
now. Old and new side by side: the 17 dark pictures are the same pixel for pixel, and so are 5 of the light ones at each width; in
the other 12 only the bars differ. Whether 2.1.332 had this already can't be said, because it isn't installed any more.

**Against the extension.** Nobody looked at the pane in a running VS Code. In its place three screens (notes, the Network tab's
activity, the agents) were painted with the extension's own stylesheet and its own style functions, dark and light. They are the
same as the copy's, pixel for pixel, all six.

**What the copy doesn't show: the extension's new look.** `claudeCode.newLook`, off by default, loads another stylesheet, with
taller buttons and a chosen tab that is grey and bold and not blue. The copy follows the default look, and `DESIGN.md` says so.
[The todo](../../todos/the-painted-screens-dont-know-the-new-look.md) has that and two smaller points.

`node screens/shoot.mjs` ends without the warning about the copy's version, and 17 screens pass. The other warning, that the
screens are drawn with a newer Claude Code than the extension runs, still comes. `npm run check` exits 0 in `mods/` and at the root.
