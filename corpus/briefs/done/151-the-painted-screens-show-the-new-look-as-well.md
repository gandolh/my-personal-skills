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

## Outcome (2026-12-28)

`node screens/shoot.mjs` writes three pictures for each of the 17 screens: dark, light and the new look. Read in the extension 2.1.353, the
version of this task, and not run.

**All 17 screens hold together in the new look,** at 240, 320 and 420 px, by the layout checks and by eye: `agents`, `main`,
`agent-working`, `agent-done`, `files`, `network-activity`, `network-writes`, `network-call`, `network-call-raw`, `questions`, `notes`,
`context-cold`, `empty-agents`, `empty-files`, `empty-network`, `empty-questions` and `empty-notes`. So there is no todo for a screen.
The pages are 5 to 95 px longer there: a button takes 26 px of height, with its margins.

**The pictures.**

- The border step changed 176,356 pixels in the 34 dark and light pictures. All are pixels of a border or of its rounded corner. The cards
  of the Agents tab changed as well as the buttons, because a Box with a border and no colour of its own takes the same variable. No
  screen has a block of code.
- After the third theme, the 34 are pixel for pixel those of the border step.
- Notes, the Network tab's activity and the agents were drawn a second time with the bundle's own functions for a style, its style copy, its
  rules for a button and its class names. No pixel differs from the copy.

**The copy against the bundle.** Both steps of both functions give the same as the bundle's piece on 7,122 styles of the 17 screens and on
169,136 invented ones. No screen uses what the second step adds, such as the background of an added line, so only the invented props hold
it. It renames nine colours, not ten.

**What a button and the space look like there, read in the stylesheet:**

- An element has two classes, one with the rules of every look and one with the new look's. Both endings are found at each run.
- The rules read the style's text as the browser writes it, so the page rewrites each style that way before it is measured.
- The space around the content is another one: no margin, a line of 1 px and 11 px in the box, so the content starts 12 px from the side.
  The default look keeps its 13, with a comment beside the rule.
- The frame around a pane sets how light a coloured text must be. Without it every yellow text came out without its colour, which was a
  fault of the copy. The page has the frame's class for that.
- The chosen tab is blue and bold. The todo has it grey, and it does come out grey on a page without the attribute that marks a pane.

**Not in the copy:** a button with `plain`, which the new look draws as a link and the pane has in the terminal only; and what the extension
does when a pane is too low for its content, where buttons lose their margin.

**When it can't be painted.** With an empty folder, without the stylesheet and with a class renamed, the run paints dark and light, says
"The new look was neither painted nor checked" with the reason on a line of its own, and exits 0. With a rule added that makes the dim
buttons too wide, only the new look fails, by name ("notes, new look at 240 px: FAIL overflow"), and the run exits 1.

**Breaks,** each seen to differ from the bundle: a renamed colour less, a tint under a text that has no colour of the theme, no ground for a
coloured fill, `--inverse` left out, the style copy left out, the chosen button not marked, and the frame's class left out.

`docs/architecture.md` names the third theme too, which this task didn't list. No version, and `hooks/` and the fixture are unchanged.

**The full check, for tasks 81 and 151 and the notes of 153.** `npm run check` at the root exits 0. `npm run check` in `mods/` exits 0 at
the third run, on the same files as the first two. Each of those had one failing test that measures time, on a machine with other heavy
programs, and each of the two files passed in the other runs. Neither was changed:

- `ended-agents.test.tsx`: its first test took longer than its 5 seconds.
- `masking.test.ts`: the line of `--secret-string` with escapes grew by more than the eight times it may. Alone, the file passes.

The screens were painted once more with the finished script: the 34 dark and light pictures are those of the border step.
