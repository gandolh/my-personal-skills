---
title: The painted screens don't know the extension's new look
created: 2026-12-25
status: promoted
tags: [mods, design]
---

# The painted screens don't know the extension's new look

Promoted on 2026-12-27 to [task 151](../briefs/todo/151-the-painted-screens-show-the-new-look-as-well.md).

Left by [task 147](../briefs/done/147-the-painted-screens-follow-the-newer-vs-code-extension.md). Read in the VS Code extension 2.1.353.

1. **The setting `claudeCode.newLook` draws a pane by other rules.** It is off by default, and the extension sets it for new users and
   offers it to the others. It has a stylesheet of its own (`newLook.css`) and its own functions for a Box's and a Text's style
   (search `webview/index.js` for `"--mod-added-background"`). Buttons are taller and their text can wrap, the chosen tab is grey
   and bold where it is blue today, and dim text has a colour instead of a lower opacity. `mods/session-panel/screens/` paints the
   default look only, so a pass says nothing about the other one. **To decide:** whether the painted screens get the new look as a
   third theme beside dark and light, or in place of the old one. Painted once with the extension's own stylesheet, outside its real
   page, the notes screen held together at 320 and 420 px.
2. **The border of a button is lighter in today's VS Code.** The copy has `editorWidget.border` as `#313131` and `#e5e5e5`. The theme
   files of the installed VS Code no longer set it, and its default is the text's colour at a fifth of its strength.
3. **The space around the pane's content** is 8 px on each side in the extension's `paneBody`, and 12 px left and right in the copy. What
   stands around that box in a docked pane wasn't read.
