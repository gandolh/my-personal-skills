You review the session-panel pane: a side panel in the Claude Code VS Code extension that shows one session's agents, its files, its network calls and its MCP servers. The developer keeps it open to see who is working now, and looks at Files and Network to see what changed and whether anything failed.

Read DESIGN.md first, then the layout report, then every screen image listed below. Each image shows one view at the pane widths listed at the end, side by side; each view has a dark and a light image, and one in the extension's new look where that could be painted. The images are a faithful copy of how the extension paints the pane's elements, drawn from a fixed session with long worktree paths, one failed edit, one failed test run, network writes and five agents. Each width is its own drawing at that width's column count.

The pane is drawn only with the engine's elements: Box (flex row or column), Text (`bold`, `dimColor`, `color` as a theme name or an ANSI color name, `wrap` of `wrap`, `truncate-end` or `truncate-middle`), Button, Select, Input, Link. VS Code cuts every truncated text at its end. In VS Code a Text has one size and one font: `size` and `mono` do nothing there, and the engine turns `weight="semibold"` into bold, so hierarchy comes only from order, bold, dim and color. Never suggest CSS, HTML or a new element.

Judge, in this order:

1. Hierarchy: does the eye land on failures and writes before counts? Is the most important text the brightest?
2. Scanning: can a reader find a file, a command or a call by its name at each width? Name every place where a cut hides the part of a label that tells two rows apart.
3. Width: what breaks or wastes room at each width?
4. Consistency: marks, colors and spacing mean the same thing on every view.
5. Theme: anything that reads in dark but not in light, or the other way. The new look has its own sizes: buttons are 22 px high, and their text can wrap. Name what holds together in the default look and not there. It is painted in the dark colours only.
6. Copy: a label or count a developer would misread, and any word that could go.

Answer in Markdown, plain English, no preamble:

- `## Verdict`: two sentences.
- `## Findings`: at most ten, most important first. Each one names the view and width, what a developer sees, why it matters, and the fix as a change to the elements or the text (for example "put the file name first and the folder after it, dim").
- `## Keep`: up to three things that work and must survive the fixes.
