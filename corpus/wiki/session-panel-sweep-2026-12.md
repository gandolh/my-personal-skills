---
summary: The UI sweep of the session-panel mod of 2026-12-23, from a private terminal session with invented content - 14 findings with their rows as captured, the tab sets that fit one line at 43 columns (Agents, Files, Network, a glyph for the terrarium, Questions), and what each tab needs so that nothing scrolls (a room of 22 rows, lists turned by page)
updated: 2026-12-23
---

# The session pane: a UI sweep, 2026-12-23

**We learned** that the terrarium under the tabs leaves 8 rows of 28 for every list, that the tab row wraps because of
its digits, and that taking the scroll box away is not enough to stop scrolling. **You should** give the terrarium a tab,
keep five tabs on one line, and give every view its room in rows. Briefs 122 to 129 and 132 build on this page.

The owner asked on 2026-12-23 for "some improvements sweeps for ui/ux", a tab row that does not break "on two lines" and
is not "hard to click", and "No scroll should be in the mod". An agent ran a private session and captured every tab.

Read from commit `7b7a6a2`, Claude Code 2.1.357, in a private session with invented content (2 prompts, haiku). Paths are inside `mods/session-panel/hooks/`; `README.md` and `DESIGN.md` are one folder up. The captures are in the run's folder of 2026-12-23, outside the repo. The names in brackets below are theirs; `-43` and `-60` are the pane's columns.

- **Pane width.** It does not follow the terminal: at 110 to 300 terminal columns the pane kept the width the person dragged it to. The owner's kept width gives 44 columns, one more than the 43 asked for. All captures come from a 150-column terminal with the edge dragged to 43 and to 60. The kept width is back at the owner's value.
- **Pane height.** A 35-row terminal gives a 30-row pane: the `✕` row, 28 rows for the mod (`bodyRows`), one spare row.
- **Edits to the captures.** The user name in a path is `someone`, and one built-in MCP server is `example-server-1`. The meter bars are background colour, so text captures leave them out.
- **Not seen.** Pictures and PDFs (tmux draws none), a permission prompt, a failed agent, and how `✿` looks in the owner's font.

## 1. Findings, the most useful first

**1. The terrarium takes the room of every list.** All tabs. Layout change.
With the scene open the body has 8 rows of 28. Eight agents had ended and one shows; 27 files were touched and 3 show:
`Done 8` / `✓ Check the soup recipe  4m ago` / `↓ 16 more` (`agents-many-scene-43`, `files-many-scene-43`).
Fix: give it a tab of its own and drop the scene, its fold button and the `▸ Terrarium` row from under the tabs. The body then has 22 rows in every tab, and the scene is painted only while its tab shows.
Files: `features.tsx:42` and `:125`, `features/terrarium/terrarium.view.tsx:28-97`, `terrarium.service.ts`, `terrarium.repository.ts` (the fold and its store key go).

**2. The tab row wraps, has dead cells, and its digits mislead.** All tabs. Look change.
`1: Agents 2: Files 3: Network 4: MCP` / `5: Questions 2 6: Preview` (`preview-long-text-43`; it wraps at 60 too).
A press between two tabs does nothing. After a press on a tab the keyboard stays with the prompt, so typing `2` writes `2` there (`probe-press-results`); `README.md:98` says a click gives the pane the keys. The digits are the brightest thing in the row, and the chosen tab differs only by not being dim (read from the colour codes, which the text captures drop).
Fix: one line, no digits shown, touching targets two rows high, the chosen label bold and the rest dim. Part 2 has the set and what was tested.
Files: `pane/pane.view.tsx:43`, `ui/components.tsx:124` and `:365`, `features.tsx:42`.

**3. A file is a tab that comes and goes.** Preview. Layout change.
Opening a file adds `6: Preview` and closing it takes it away. Its `✕` stands in the pane's own `✕` column, four rows lower: one closes the file, the other the whole pane (`preview-markdown-43`, rows 1 and 5).
Fix: a file opens inside Files, in place of the list, with `‹ Files` at the top left, as an agent opens inside Agents with `‹ Back`. A file clicked in the chat opens Files on that file.
Files: `features.tsx:48` and `:97-121`, `features/files/files.view.tsx:20`, `features/preview/preview.view.tsx:40`, `preview.service.ts:12` and `:58`.

**4. Only the name in a row can be pressed.** Agents, Files. No visible change.
In `W plan.md  ×2 · 31s` the mark and the age do nothing; `R b.md` is a target of 4 columns. In an agent's block the time, the gap and the second and third lines do nothing (`probe-press-results`). A question is one button for its whole block, and a network row for its whole line.
Fix: make the whole row, or the whole agent block, the button. The owner wants a press on an agent to open it in Claude, so this target matters most.
Files: `ui/components.tsx:143-166` (`UseRow`), `features/agents/agent-cards.tsx:91-112`.

**5. A tab opens where you left it, not on its list.** Agents, Network. Behaviour only.
With an agent open, pressing Files and then `1: Agents` shows `b: ‹ Back` / `● Check the recipe page` again, so the list takes two presses. After a press on a network row, Network opens on Diff from then on, even when there is nothing to compare (`Nothing to diff yet. It takes two answers`, `empty-network-diff-43`).
Fix: pressing a tab always shows its first page.
Files: `pane/pane.actions.ts:5`, `features.tsx`, `features/agents/agents.service.ts` (`showAgent`), `features/network/network.actions.ts:22`.

**6. The report of a finished agent is off the screen.** Agent page. Order change.
The page of a done agent ends in the middle of the prompt, `with Bash, then report in exactly two` / `↓ 8 more`; the report starts after that (`agent-page-done-43`). Scrolled down to it, `‹ Back` is gone (`agent-page-done-scrolled-43`).
Fix: after the facts show the report when it ended, or the calls while it works. The prompt comes last, folded to one row, `▸ Prompt`.
Files: `features/agents/agent-detail.view.tsx:64-87` and `:275-330`.

**7. Bug: the folder under a file's name is the name less a letter.** Preview. Correction.
`plan.md` / `6 lines · plan.m` (`preview-markdown-43`); `missing.md` / `missing.m` (`preview-missing-43`). A path without a slash gives `lastIndexOf` -1, and `slice(0, -1)` drops one character.
Fix: no slash, no folder.
Files: `features/preview/preview.view.tsx:55`, with a test for a file in the project root.

**8. Diff is hard to read and hard to leave.** Network. Layout change.
It opens on the newest pair even when nothing changed: `GET /` / `no change · 3 B → 3 B` / `p: newer pair  n: older pair  r: show raw` / `No writes to this between the two calls.` (`network-diff-43`). The keys are `p` for newer and `n` for older. At the newest pair `newer pair` does nothing. `show raw` becomes `show fields`, which moves the button to a second row (`network-diff-raw-43`).
Fix: Diff stops being a view beside Activity and Writes. A press on a call opens its diff as a page with `‹ Back`; `‹ Newer` and `Older ›` show only when there is one; the sentence about no writes goes. A call with one answer shows that answer.
Files: `features/network/network.view.tsx:13-40`, `network.actions.ts:6`, `diff.view.tsx:39-57`, `:82-120`, `:167-192`.

**9. MCP hides the one row that matters.** MCP. Layout change.
Three connected servers are listed, and the broken one is behind a fold: `▸ Not connected  1` (`mcp-43`), then `✗ grocery-prices  failed` (`mcp-open-43`). A server that was used is already a group in Network: `▾ recipes  MCP · 1 · 23s`.
Fix: make it a section at the end of Network, folded to `▸ MCP servers  3`. Servers that failed or need a sign-in stand under that heading even while it is folded.
Files: `features/mcp/mcp.view.tsx:25-84`, `features/network/network.view.tsx`, `features.tsx:46`.

**10. The second line of an ended agent says little.** Agents. Layout change.
`general 8 · Haiku 5.5 · ran 35.6s` repeats under every row (`agents-many-done-43`). Its own page calls it `general-purpose`.
Fix: one row for an agent that ended, name and time. The type, model and run time stay on its page. A working agent keeps the line that says what it does now. 22 rows then hold about 17 ended agents instead of 8.
Files: `features/agents/agent-cards.tsx:133-161`, `DESIGN.md:87-107`.

**11. "Needs you" does not lead to what it needs.** Agents. Behaviour only.
`Needs you 1` / `● Main conversation` / `5 open questions`: a press opens the main conversation's page, which does not show the questions (`agents-many-done-43`, `main-page-many-43`).
Fix: while questions are what it waits for, the press opens Questions.
Files: `features/agents/agents.view.tsx:89-105`, `agent-groups.ts:68-81`.

**12. The same thing has two marks and three kinds of time.** Agents, Files, main page. Correction.
A done agent is `✓` in the list and `○` on its page (`agents-done-43`, `agent-page-done-43`). An age is `33s` in Files and `12s ago` in Agents. A run time shows tenths, `12.9s`, in a pane that is drawn every five seconds, and an agent that just started showed `164ms` (seen, not in a capture).
Fix: one mark for each state, ages without `ago`, run times in whole seconds, and nothing under one second for a running agent.
Files: `features/agents/agent-tree.ts:81`, `agent-texts.ts:23-51`, `common/format.ts:21`.

**13. Text that repeats or says nothing.** Several tabs. Removal.
`No agents yet.` under a list that holds the main conversation (`empty-agents-43`). `▾ Calls  2 calls` (`agent-page-done-43`). `▾ Context  13% · 48k of 367k` above a meter that says `Context 13%` (`main-page-43`). `1 failed of 44 calls` under the main conversation for the rest of the session. `1 write · 5 reads hidden` and `recipes, example.com: reads only` (`network-writes-43`).
Fix: remove the first and the last two, write `Calls 2`, drop the percent from the Context heading, and keep the call counts on the main conversation's page only.
Files: `agents.view.tsx:35` and `:97`, `agent-detail.view.tsx:113` and `:215-230`, `writes.view.tsx:24-41`.

**14. One old failure leads Files all session.** Files. Order change, against a rule in `DESIGN.md:194`.
`✗ missing.md  8m` / `File does not exist. Note: your` / `current working directory is…` stands above files read later, and with the scene open it takes 3 of 8 rows (`files-many-scene-43`).
Fix: order folders by their newest file, keep failures first inside a folder, and cut the reason to one row. The rule in `DESIGN.md` has to change with it.
Files: `features/files/files.view.tsx:28-34`, `:57-63`, `:101-104`; `ui/components.tsx:88`.

## 2. The tab row on one line

Widths count one space on each side of a label and a two-digit badge on Questions (` 12`). A one-digit badge takes 1 less, no badge 3 less.

| Set | Columns | Fits 43 | What it loses |
| --- | --- | --- | --- |
| Today with digits, Preview open | 63 | no | wraps at 60 too |
| All seven: Agents Files Network MCP Preview Terrarium Questions 12 | 63 | no | nothing |
| All seven, short: Agents Files Net MCP View ✿ Ask 12 | 42 | yes | three plain words; Preview still comes and goes |
| Preview in Files: Agents Files Net MCP ✿ Questions 12 | 42 | yes | "Network" becomes "Net" |
| Preview in Files, MCP in Network: Agents Files Network Terrarium Questions 12 | 49 | no | |
| The same with Ask: Agents Files Network Ask 12 Terrarium | 43 | yes, no column left | "Questions" becomes "Ask" |
| **The same with a glyph: Agents Files Network ✿ Questions 12** | **41** | **yes** | the word Terrarium; one more press to the list of MCP servers |

**Recommended: `Agents  Files  Network  ✿  Questions 12`.** Every word stays whole, and no tab comes or goes. Questions is last, so its badge grows into free space and moves nothing. The glyph is the one label that is not plain; its target is 3 columns wide.

Below 43 columns: 41 and 42 still fit it. Under 41, use `Agents Files Net Ask 12` (28 columns): the scene needs 40 columns anyway (`terrarium.view.tsx:20`), so its tab goes. Under 28, one space between labels and none outside gives 23, which fits the narrowest dock the types name (24 with its edge). These steps are counted, not drawn.

What was tried in a scratch copy at 43 columns (`probe-one-line-tabs-clipped-body-43`, `probe-press-results`):

- A plain `Button` without a `hotkey` keeps the spaces in its label, and all of them press it.
- A plain `Button` around a `Box` of height 2 takes a press on both rows and is no wider. The second row is the blank row that is already under the tabs, so the target doubles for free. Drop the `md` gap below it, or there are two blank rows.
- Keys can stay without showing: `Button`s with a `hotkey` inside a `Box` of `height={0} overflow="hidden"` are not drawn, and their keys still worked while the pane had the keyboard. The types do not promise this, so a test should hold it.

## 3. Nothing scrolls

**The room.** `kit.bodyRows` less 2 (tabs and the blank row), less 1 blank, less the meter rows (2 or 3, more with a spend limit). That is 22 rows in the owner's 30-row pane with three meters. Today it is 19 with the scene folded and 8 with it open. `drawUnderTabs` has to report how many rows it draws, and `PaneView` should carry the result, say `room`. The two scrollbar columns (`ui/components.tsx:104`) come back to every row.

**The rule.** A list shows the newest whole blocks that fit. When something is left over, the last row of the body is `12 older ›`, one press a page, with `‹ newer` on the same row from the second page on. It always stands on that row, so it can be pressed again without moving the pointer. No block is split.

| Tab | What can grow, and today's bound | When it does not fit |
| --- | --- | --- |
| Agents | Needs you and Working: 60 agents of up to 3 rows (`agents.view.tsx:18`). Failed, Done, Idle: 5 each, then `3 more` opens up to 60 (`:20`) | One list, turned by page. `SHORT_ROWS`, `3 more`, `Show less` and `older agents not shown` go |
| One agent | 8 calls of up to 3 rows (`agent-detail.view.tsx:33`), child agents without a bound (`:271`), prompt 6,000 and report 2,000 characters once opened (`:37-39`) | Head and facts stay. The report or the calls take the rest and turn by page. The prompt opens in their place |
| Main conversation | 3 context rows, 5 results, 8 calls, agents without a bound | Drop its Agents section, which is the list one press back. Calls take the rows that are left |
| Files | 150 files, a heading for each folder, 2 rows for an error (`files.view.tsx:16`). 27 files hid 22 rows | By page. A folder that goes on repeats its heading |
| Network list | Every endpoint of 500 calls (`capture.repository.ts:9`); a write takes 2 rows or 3 | By page |
| Diff | 200 changes of up to 3 rows, raw 80 lines (`diff.view.tsx:15-17`); past 80 it stops without a word | By page, for fields and raw |
| MCP section | Every server, no bound | By page, with the rest of Network |
| Questions | 12 questions (`questions.service.ts:17`) of up to about 9 rows with the gap. Five took 20 rows | By page, the oldest first as now, so `3 more ›` |
| An open file | 300 lines (`read-text.ts:7`), wrapped: 120 lines hid 343 rows | See below |
| Terrarium | 12 rows, fixed | Fits from a 20-row pane up with three meters |

**Which views need the room.** All but Terrarium. Rows are countable: marks, headings and list rows are one row each by the rule in `DESIGN.md`, and `cutToRows` already counts wrapped text (errors, prompt, report). The question text has to go through it too, because the terminal wraps it today (`questions.view.tsx:48`).

**A long text file.** One file line is one row: `Code` takes `wrap="truncate-end"`. Show as many lines as fit, about 19. `‹ Previous` and `Next ›` stay in the heading, where they do not move, with `Lines 1–19 of 120` beside them (`PAGE_LINES` becomes the room). A long line loses its end.

**Markdown.** The number of rows it takes once laid out is not known before it is drawn. Keep the layout when a careful estimate fits the room, else show the source by page like any other text. The code does that already when a link names a line (`read-text.ts:30`).

**Pictures and PDFs** (from the code, not seen). A picture is already fitted, but with a fixed `OTHER_ROWS = 13` (`preview.view.tsx:16`); use the room. A PDF page is fitted to the width and scrolls (`:123`). Fitted whole into 19 rows it is about 27 columns wide and hard to read, so `Next ›` should show the lower half of a page first; `pdftoppm` can crop (`-y`, `-H`).

**Two traps, seen in the scratch copy.**

- Taking `overflowY="scroll"` away is not enough: when the drawing is taller than the pane, Claude Code scrolls the whole pane, tabs and meters included.
- A root `Box` of `height={bodyRows}` with `overflow="hidden"` stops that, but every row then shrinks: lines vanished, and the two meters were drawn over each other as `Week  36%  32d 5h`. It worked with `flexShrink={0}` on the tabs, on the meters and on a box around the body's content; the wheel then did nothing. Keep it as a guard only: it cuts without saying so, so the count has to be right first.
