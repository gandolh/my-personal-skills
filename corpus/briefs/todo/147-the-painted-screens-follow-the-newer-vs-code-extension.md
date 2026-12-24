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
