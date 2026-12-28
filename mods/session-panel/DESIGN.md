---
name: session-panel pane
northStar: The Flight Recorder
mode: operate
surfaces: [vscode, terminal, desktop, mobile]
colors:
  write: warning (terminal), yellow (VS Code)
  read: subtle
  failed: error
  running: suggestion
  mcp-connected: success
  diff-added: success
  diff-removed: error
  agent-active: claude
  agent-ended: subtle
  agent-failed: error
  share: suggestion, the write color from 75%, error from 90%, subtle for a cold cache
typography:
  section: { size: body, weight: semibold }
  body: { size: body }
  meta: { size: caption, dimColor: true, tabular: true }
  data: { mono: true }
spacing:
  row: 0
  group: md
---

# session-panel pane

## Overview

The Agents tab comes first and is the default: it answers who is working now. How full the context is and the quota stay under every tab. The terrarium is a tab of its own, `✿`, before Questions. Notes is the last tab, `✎`: a narrow pane cuts the last label first, and Questions matters more. Its label is a glyph because the word does not fit the row of a pane of 40 columns. Files and Network are the flight recorder: what this session changed, and whether anything failed. Network also says which MCP servers are connected, last.

The pane uses as few words as it can. It has no title, no legend and no key hints: the tabs name the views, and a mark explains itself by its color and its place.

It is a tool, so scanning wins over expression. Text carries the content. Chrome appears only where a press does something.

Values in the front matter are the engine's theme names (`$.ui.resolve` elements take them as `color`), not CSS colors. They follow the person's light or dark theme. The one exception is `yellow`, an ANSI color name, which VS Code paints with the theme's terminal yellow, so it follows the theme too.

## Colors

| Role    | Theme name                                        | Where                                                              |
| ------- | ------------------------------------------------- | ------------------------------------------------------------------ |
| write   | `warning`, `yellow`                               | the `W` mark, a remote write, the writes count                     |
| read    | `subtle`                                          | the `R` mark                                                       |
| failed  | `error`                                           | the `✗` and `⊘` marks, a failed row's name, the failed count alone |
| running | `suggestion`                                      | the `…` mark, an MCP server that is connecting                     |
| mcp     | `success`                                         | the `●` of a connected MCP server                                  |
| diff    | `success`, `error`                                | the `+` and `-` before a changed value; the value itself has none  |
| unsure  | `text`                                            | the `?` mark: the rules cannot tell a read from a write            |
| agent   | `warning`, `claude`, `error`, `success`, `subtle` | an agent's group and mark: needs you, working, failed, done, idle  |
| share   | `suggestion`, `warning`, `yellow`, `error`        | the bar of the context or a limit: below 75%, from 75%, from 90%   |
| cold    | `subtle`                                          | the bar of the context while the prompt cache is cold              |

VS Code paints `warning` as plain menu text, so a write and a share from 75% use `yellow` there and `warning` in the terminal (`writeTone` in `hooks/ui/components.tsx`). Color is never the only cue: every colored row also carries its mark (`W`, `R`, `?`, `$`, `→`, `✗`, `⊘`, `…`). Everything else is the default text color or `dimColor`.

## Typography

| Role    | Text props                              | Use                               |
| ------- | --------------------------------------- | --------------------------------- |
| section | `weight="semibold"`                     | a section or group heading        |
| body    | default                                 | row labels                        |
| meta    | `size="caption"`, `dimColor`, `tabular` | counts and ages                   |
| data    | `mono` on each `Text` of the row        | paths, commands, URLs, diff lines |

VS Code (2.1.353, in its default look) paints only `bold`, `dimColor`, `color`, `italic`, the underlines and `wrap`. It ignores `size`, `mono` and `tabular`, and the engine turns `weight="semibold"` into `bold`. So in VS Code, as in the terminal, order, bold and dim carry the hierarchy; the other props stay for the surfaces that paint them. A Pane refuses `mono` on a `Box`, so it goes on each `Text`. With the setting `claudeCode.newLook` the extension draws a pane by other rules. A button is 22 px high there and stands 2 px clear above and below, its text can wrap, and the content starts one pixel nearer to the sides. The painted screens show that look as a third theme, in the dark colours, with the stylesheet of the installed extension; without the extension they are dark and light only.

## Layout

Order, top to bottom: tabs, the view, the context, the quota. In the terminal the pane always has all of its rows, so the tabs and what stands under the view keep their place, and nothing scrolls. A view fits the rows between: a list turns by page, an open file is cut to pages of the room, a page has sections (see Pages), and the terrarium takes the whole room. Every row has the pane's full width. The box around the pane cuts what is too much, without a word, so it is a guard and never the way a view fits. In a pane too low for a view's least rows, the quota goes first. Other surfaces scroll the whole pane, draw every row of a list and have no terrarium. Rows in a group sit with no gap; groups and sections are one `md` step apart (one blank row in the terminal and VS Code).

In the terminal the tabs are one line at every width, two rows high: the labels, and the blank row under them. A label has a space on both sides and touches the next one, so every cell up to the last label presses a tab, and so does the blank row. Where that is wider than the pane the labels stand one space apart, and that space presses the label before it. The free columns after the last label, six at most, press it too and are not filled, because the pencil alone is one column wide. Past the pane's edge the row is cut. The chosen tab is bold, `text` on `subtle` with its spaces; the others are dim. The count on Questions keeps the warning colour, and the one on Notes is dim: only a question means that Claude waits. No digit is drawn, and `1` to `9` still choose a tab by its place.

Elsewhere the tabs are buttons in a row that wraps: at 240 and 320 px it is two lines high, at 420 px one. Questions and Notes stand in a box of their own that doesn't wrap (`lastTogether` of `Choice`), so they go to the second line together. The pencil alone on a line looks like a mistake.

A row stays on one line at every width. Every row `Box` sets `flexWrap="nowrap"`, because VS Code wraps a row by default and would stack mark, label and age on three lines. The mark and the age never shrink. The row leads with what tells rows apart: the file name, then its folder dim after it. VS Code cuts every truncated text at the end, never in the middle, so a full path first would lose the file name. A folder after the name gives way first: it takes only the room the row has left. In VS Code it shows whole or not at all; the terminal cuts it with an ellipsis. A phone wraps a text cut at its end, so on a phone every one-row text cuts in the middle instead (`oneRowCut`). A failure's error text goes on its own line under the row, so a narrow pane still shows it. No manual padding with spaces; a column that must line up, like a call's time, is a `Box` of fixed width.

A docked VS Code pane is 240 to 420 px wide by default: 30% of the chat view, about 30 to 55 cells. A person can drag it down to 200 px, about 25 cells. The pane reads its width down to 20 cells, so a row limit counts the real rows there too. The terminal docks a pane only at 110 columns or more.

### A list turns by page

In the terminal a list shows the whole blocks that fit its room. A block is what belongs together: an agent with its lines, a file with its reason, a call with its lines, a question with its suggestion. When some are left, the last row of the room turns the page:

```
▾ app/data  8 · 38s
R data-8.json                         38s
R data-7.json                         38s
p: ‹ newer                  n: 12 older ›
```

`12 older ›` stands at its right end while there are blocks on later pages, with their number, and `‹ newer` at its left end from the second page on. Questions go from the oldest to the newest, so there it says `3 later ›` and `‹ earlier`. The row is the last one of the room on every page, a short last page too, so the next press needs no move of the pointer.

- A group that goes on repeats its heading on the next page, and a heading never ends a page alone. A folded group is its heading alone, and counts as one in the number.
- A block taller than the room is cut to it, and its last row ends in `…`.
- What a list leaves out, such as `10 older agents not shown`, is a dim row under a list that fits. On a list by pages it stands on the last one, at the right end of the row that turns. It is not counted, and never stands alone on a page.
- A tab, and Activity and Writes in Network, open on their first page when they are chosen. `‹ Back` from a file, a call or an agent leads to the page the press came from.
- The rows are counted, never measured. So everything in a list takes one row, or goes through `cutToRows` first: a failed file's reason is cut to one row, and a question is broken at the width it has.
- Fewer than three rows, five in Network, are no room for a list. In such a low pane it takes the rows of the quota.

### A page has sections

The page of an agent, of the main conversation and of a call is a head and sections. The head never moves: `‹ Back`, the title, the facts and the page's own buttons, right under each other. When all of the page fits the room, every section is open and its heading is plain text, for there is nothing to open. When it does not fit, one section is open and the others are their headings:

```
b: ‹ Back
✓ Check the recipe page
Done · general-purpose · Haiku 5.5
1m 53s · 31.0k tokens · 2 calls

▾ Report
  The folder holds notes.md, plan.md and
  app/. sleep 100 ended after 100 seconds

▸ Calls  2
▸ Prompt
p: ‹ previous                 n: 28 more ›
```

- The first section is open first, and it is what the person came for: the report of an agent that ended, the calls of one at work, the context of the main conversation, what changed on a call's page.
- A press on another heading opens that one in its place, from its first page. A press on the open one leads back to the first.
- The open section takes the rows that are left, and turns by page as a list does. A text counts its rows there (`28 more ›`), the calls and the agents their blocks (`3 older ›`).
- Every row of a page is one row. A text is broken at the pane's width by `cutToRows`, which counts two columns for a wide character, and each of its rows is a block.
- What a call's page is for has no heading while everything is open, and gets one where its writes are one press away.
- In a low room the open section keeps three rows, and the head gives up its last ones for them, down to `‹ Back`.

Files, failures and writes first, then the newest:

```
src/hooks                    3 · now
W trace-views.tsx           ×2 · now
R uses.ts                         1m

docs                          1 · 4m
R b.md                            4m
```

Agents, in groups by state, always in this order: Needs you, Working, Failed, Done, Idle. An empty group is left out. A heading is the group's name in its colour and the count, dim:

```
Needs you 1
● Main conversation
  224 calls
  2 open questions

Working 2
● Build the pane                              1m 12s
  general 1 · Opus 5.5 · context 62%
  Reading the hooks
  ● Review the pane                              24s
    Explore 1 · Sonnet 5.5 · context 82%

Failed 1
✗ Check the links                             2m ago
  The site did not answer.

Done 2
✓ Check the docs                              4m ago
✓ List the fonts                              9m ago
```

An agent at work has three lines at most: its name with a time at the right edge, who it is (dim), what it does. An agent that ended has one row, its name and how long ago it ended, and only a failed or stopped one that said why has that under it. Its type, model and run time are on its page. The main conversation keeps its three lines. Within a group an agent stands indented under the one that started it. When that one is in another group, the second line of an agent at work ends in `by` and its name, and so does the first line of facts on the page of every agent. Working lists the newest start first, the others the newest end first.

The second line of a working or waiting agent ends in how full its context is. 100% is where it is compacted: as far under its model's window as the main conversation's count is under the session's. From 75% that part takes the quota's colours and the rest of the line stays dim. It has the word `context`, because a bare `62%` beside a running time reads as progress. It is the last part, so a narrow pane loses it first. An agent that ended has no share. Nor has one before its first reading, or before the session knows where it compacts. A count that jumps far above the reading before it waits for the next one, as the main conversation's does.

Needs you comes from the state of the session, which does not say which agent asks, so only the main conversation can stand there. Every group stops at 60 agents, and the list ends in a note that says how many older ones are left out, as Files does past 150 files.

Full strength means active, or ended less than three minutes ago. In the terminal only the name of an active agent is bold, so a list of ended ones does not outshine it. The mark differs in every group but one pair: Needs you and Working both have `●`, and the heading tells them apart, so colour is never the only cue.

Other surfaces draw each row as a card under the same headings. A card keeps the line that says who the agent is after it ended.

In the terminal the whole block of an agent is one button: its name, its time and the lines under them. The block stands one column in from its heading, because the engine keeps that column for the bar it draws under the pointer. Pressing it shows the agent's transcript in Claude and its page in the tab. The page follows Claude: it is there while Claude shows that agent, however Claude got there. Where Claude can't show an agent, the page opens alone. `‹ Back` leaves both, and stops nothing. The main conversation's row opens the Questions tab while open questions are what it waits for, and its page otherwise.

An agent's page has its state, type and model on one line, two when the pane is too narrow for them, and its run time, tokens and calls on the next (`228k of 367k tokens` while it works, `228.0k tokens` once it has ended). What a person comes for stands next: the report of an agent that ended, and the calls of one at work, which shows no report. The latest calls, with a failure's error under it, the agents it started and its prompt follow. In the terminal the prompt is a folded section that starts closed, `▸ Prompt`, also where there is room for it, and a long text turns by page. Elsewhere a prompt or a report longer than 8 rows at the pane's width shows its first 8 rows and a button that shows it whole. The last row ends in `…`. One blank row stands for a run of blank lines, open or not. While the agent is still listed and Claude shows something else, a button opens its transcript.

The main conversation's page has two sections of its own above its calls, and none for its agents, because the list is one press back:

```
Context                       62% · 228k of 367k
Before the first message                     31k
Results                                     142k
The rest of the talk                         55k

Largest results
✓ npm test                           16k · 4m ago
✗ claude plugin test .               9k · 31m ago
```

The three rows add up to the tokens in use. Largest results lists five, the largest first, and only what came back since the last compaction. Its mark says how the call ended, `✓` or a failure's own, because the list is about size and the kind of call stands under Calls. Only the mark of a failed one is colored. All of these are estimates, so they show in thousands.

The pane keeps 6,000 characters of a prompt and 2,000 of a report, and says so when it cut one. It keeps 400 agents, and the prompt and report of 100 of them. Past that the ended ones go first, so a working agent keeps its row. A resumed agent keeps its first prompt and its last report, which shows again when it ends, and its run time starts again. An agent with no spawn record takes its start, task and parent from the agent list. A stop that lands before its spawn is recorded keeps its report and its end. A stop that another hook blocks does not end the agent, because it keeps working. What a listed agent is doing now, and its task, are masked like every other text.

The MCP servers are the last section of Activity, `MCP servers` with their number. Writes has none, and without a server there is no section. It starts folded. A server that failed or needs a sign-in stands under the heading then too, because the row that needs a look must not be the hidden one. Open, the order is `failed`, `sign in`, the connected ones with the most used first and `×n` calls, `connecting`, `off`. A name loses its `claude.ai` or plugin prefix unless two servers would then read the same.

Questions lists the decisions Claude waits for: a number, the question in full strength, and what Claude would pick, dim. Both wrap, because a cut question is no question. The tab carries the count in `warning`, so it shows from every view. In the terminal the whole question is one button; elsewhere a dim `Reply` button sits under it. Both start `Question 2: ` in the prompt box. The tool refuses a question over 140 characters or a suggestion over 100, and it is offered to the main conversation only. In the chat its call is one dim line.

The numbers of Questions and of Notes end in one column, so every text of a list starts in the same one. The column is as wide as the widest number on the whole list, not on the page that shows: turning a page moves no text sideways. Up to 9 a number's box has no width of its own.

```
12 Remember to check the price list   ✕
   before Friday
 9 Think about what happens to the    ✕
   drafts of a deleted user
```

Notes lists what Claude does not wait for: an assumption, something to think about, a rough idea, a reminder. A note is its number, dim, and one text that wraps: its kind's words in bold (`Assumed`, `Think about`, `Refine`, `Remember`), then the note, as one sentence. So the list reads down its first words, and a kind needs no mark and no legend. The newest stands first. No blank row stands between two notes, because each begins with a number and a bold word:

```
5 Remember to check the price list    ✕
  before Friday
4 Assumed the export stays CSV only,  ✕
  no Excel
```

In the terminal the note is one button, which starts `Note 5: ` in the prompt box, and the `✕` at the right end of its first row is a second one, two columns wide, which takes the note off without a question. Elsewhere two dim buttons stand under the note, `Reply` and `✕`. The tab carries the number of notes, dim, and notes never put the main conversation under Needs you. The tool refuses a note over 80 characters and a tenth note. In the chat its call is one dim line for each note, `Noted: Assumed the export stays CSV only`. A refused call is drawn as Claude Code draws it.

A file opens inside Files, in place of the list, so the row of tabs never changes. It is one file, the one clicked last, from the list or from a reply. It stays open under another tab. Its page starts with `‹ Back`, as an agent's does, then its name in bold, then what is shown of it and its folder, dim, then `‹ Previous` and `Next ›` when there is more. A file that can't be shown says why in one line.

In the terminal an open file fits the view's room, so nothing under it scrolls:

- One line of the file is one row, and loses its end when it is longer than the pane.
- A page has as many lines as fit under the head: 17 in a pane of 34 rows. The dim line reads `lines 1–17 of 120`, and `17 lines` for a file that fits, which has no row to move in it.
- `‹ Previous` and `Next ›` stand in the head and never move. On the first page `‹ Previous` is dim and is no button.
- Markdown is laid out when it surely fits: its lines are counted broken at the pane's width, with a row more for each heading, list, block of code and line of HTML. A longer one, and one with a table, shows as it is written, by page.
- A picture fits the page's rows and the pane's width, at most twice its size.
- A page of a PDF is as wide as the pane. When it is then higher than the room it comes in two halves, `page 1 of 3 · upper half`, which share a little of the middle, so no line of text is cut in both.

The context and the quota are one row each: a name, a bar, the share used, and what is left. For a limit that is the time to its reset. For the context it is the room, `139k`, or `cold` when the prompt cache has run out. The context is at 100% when it is compacted, not when the model's window is full. It has no row before the first answer. Below 26 columns the bar goes.

## The terrarium

How it is painted is in [docs/architecture.md](docs/architecture.md#the-terrarium). How it looks:

- The look is Claude's own mascot: square bodies, flat colors, one darker strip on the right of everything, block eyes, stubby arms and legs. No soft shading, no dithering, no outline.
- A cell of the terminal has 4 by 8 of the scene's pixels, and nothing is ever drawn between them or scaled. The far edge of the floor is drawn at 0.6 of the size of the near edge.
- The characters come in three sizes, for the back, the middle and the front of the floor. The agent's id picks the hat, so an agent keeps its look.
- The large leaves and mushrooms right in front cover everybody. A veil dims the objects at dusk and at night, and the characters stay bright.

The stumps stand in two rows, one behind the other. One drops in when a worker needs it, and goes when nobody sits there. The ground stays darker than every tint, so a green agent shows on the moss. The terrarium uses its own fixed colors, because it is a picture: the rule against raw colors is for the rest of the pane. A frame is drawn only when a cell changed.

While the pointer is on a character, a card stands over it: `Check the recipe page ↗` on dark paper, one row over its head, and four empty rows that show the character. The card is one button, and the bar at its left is the engine's. The character keeps its place until the card goes: with the next move of the pointer beside it, or by itself three seconds after the pointer's last word, because nothing tells when it leaves the pane. The card is the only place that has a name. A press makes the character hop.

Three more things answer the pointer, and no word in the pane tells about them: the README does.

- **The ball** rolls away from the side it is pressed on. It is a cell or two wide, so one more at each side counts.
- **The grass** calls the nearest character that is idle or done. It walks, or hurries when it is far, is there within four seconds, and stays until the scene rests. A press on the water counts too, and it wades. The wall and the sky do nothing.
- **A character** the pointer comes onto three times in two seconds has happy eyes under a heart for two seconds, whatever its mood. The heart stands over the name on the card, which would cover it at the head. It hides the mark of the mood for that time.

Each uses a drawing the scene had. Each gives the scene five seconds, so nobody is left halfway, and then it rests again. A press on a character is never one of them: it opens its agent.

It is as high as its room in whole tiles of three rows, 12 at least and 18 at most. Above 12 rows the floor and the sky share what is added, and the house, the characters and the near plants keep their size. Block characters keep their 12 rows at the bottom, with more sky over them. In a lower room the top of the scene is cut. Its tab is there only where a scene can show: in the terminal, from 40 columns on.

Network has two lists, Activity and Writes, as tabs under the main ones. A press on a call opens its page in place of the list, and `‹ Back` shows the list the press came from:

```
b: ‹ Back
GET recipes/42
localhost:3000 · /api/v1
16:01:52 → 16:01:54 · 108 B → 123 B
r: Raw

minutes
-  25
+  30
tags[1] added
+  "quick"

Writes between the two
16:01:53  W POST steps
```

The page has one button. `Raw` shows the last answer whole and then reads `Fields`. A call with one answer shows that answer, with one time and one size and no button, because there is nothing to compare. One with none says `No answer kept.` Two equal answers say `No change.` The writes have a heading only when there are some. On other surfaces a call's row ends in a dim `›` button, as an agent's card does.

Writes shows each write under its host, and a write a hook or the person denied with `⊘`. Its summary line colors the writes count only when there is one, and counts denied calls apart from the reads it hides. Pressing a write opens the page of a read whose path holds the write's path, sits under it, or names an action on the same thing: `POST …/merge_requests/5/approve` opens `GET …/merge_requests/5/approvals`. The page then lists only the writes to that path. A write sent in the same command before the read counts between the two answers. An aws call pairs by the resource it names: a bucket, table, queue, parameter, log group, service or metric. A failed call, a secret read and a call run in the background keep no answer. A JSON answer cut at 64 KB is laid out one field per line. The other answer of its pair is laid out the same way, so the two still diff field by field. A call keeps 300 characters of its target and of its endpoint. A cut target ends in `…`, so its row name shows the cut, and a cut endpoint ends in a hash of the whole. A long URL or a command body sent as an argument then cannot push the calls past the CLI's state limit. Whether a call keeps its answer is decided on the whole target, before the cut.

## Elevation & Depth

Flat, with three exceptions: the chosen tab is filled, outside the terminal an agent has a round border, and the terrarium is a scene with depth. No other backgrounds, no shadows. Elsewhere depth is weight and `dimColor` alone.

## Shapes

One glyph set, used the same way everywhere. Marks: `W` write, `R` read, `?` read or write, `$` command, `→` call, `✗` failed, `⊘` denied, `…` running. Status: `●` an active agent or a connected server, `✓` an agent that is done or a result that came back, `○` an idle agent or a server that is off. Moves: `›` opens, `‹` goes back. Terminal only: `▾`/`▸` an open and a folded group. `✿` is the terrarium's tab, `✎` the one of Notes. `✕` takes a note off. `×n` is a repeat count.

## Components

All in `hooks/ui/components.tsx`, but `PagedList` in `hooks/ui/pages.tsx`, `SectionedPage` in `hooks/ui/sections.tsx` and `RowNumber`, the number of a question or a note, in `hooks/ui/numbers.tsx`. Each takes a `Kit` (the resolved elements and the surface) and returns elements; none keeps state. A view builds from these, with two exceptions. The network view's parts draw `Text` directly: the writes summary, the head of a call's page, its changes and its raw lines. The agents view draws its rows and cards, the buttons of an agent's details, and its title, prompt and report. A terminal `Button` cannot truncate its own text. So a terminal network row, a folding heading and an agent card cut their label by hand, with two spaces before their meta. A narrow terminal row or heading first drops the agent's name or the tool from its meta, and never cuts the label below 10 characters.

| Component   | What it draws                                                                                 | Per surface                                                                                                                                                                                               |
| ----------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Choice`    | one value out of a short list: the views, and network's activity and writes                   | tabs: a row of Buttons with a hotkey each, the chosen one full strength (VS Code fills it), the rest dim. The terminal draws network's chrome-less (`a: Activity`), and the views as the row under Layout |
| `Rows`      | a column of rows with no gap                                                                  | same everywhere                                                                                                                                                                                           |
| `Aside`     | a line under a row: a failure's error text, or what a write sent back                         | indented; a dim line for a write's answer, or two rows for an error (`cutToRows`)                                                                                                                         |
| `Section`   | a heading and its rows, with an optional count and age                                        | terminal: the heading is a chrome-less button that folds the section. Elsewhere: plain text, no folding                                                                                                   |
| `UseRow`    | an optional dim lead, then mark, name, an optional dim detail, and meta                       | one line at every width; the folder (`wholeDetail`) gives way first, whole or not at all in VS Code. A failed name is `error`; nothing else colors the name                                               |
| `MeterRow`  | a share of something limited: its name, a bar, the share, what is left                        | the name is a chrome-less button in the terminal when the row opens something. Elsewhere it has no button: VS Code would fill it, and a `›` moves the figures out of line                                 |
| `PagedList` | a list by pages (`hooks/ui/pages.tsx`): its groups, each a heading and blocks with their rows | terminal: the blocks that fit and the row that turns. Elsewhere: every block, and no page                                                                                                                 |
| `Note`      | an empty state or an aside                                                                    | dim body text                                                                                                                                                                                             |

Keys of pressable elements, which tests find them by:

- `tab:<name>` and `net:<name>` for `Choice` tabs, and `tabs` for the terminal's row of tabs.
- `page:newer` and `page:older` for the two ends of the row that turns a list, also in Questions.
- `question:<number>` for an open question.
- `note:<number>` for a note, and `note-off:<number>` for the `✕` that takes it off.
- `agent:<id>` (and `agent:main`) for an agent; `agents:back`, `agent:transcript`, and outside the terminal `agent:prompt` and `agent:report`, in an agent's details; `scene` for the terrarium of block characters, `scene-over` for what hears the pointer over a picture, and `over:<id>` for the card over a character.
- The section key for a folding heading: `folder:<path>`, `group:<host>`, `mcp:open`, and on a page `report:open`, `agent:recent`, `agent:children` and `prompt:open` for an agent, `call:answer` and `call:writes` for a call.
- `fill:open` for the name of the context row in the terminal, and `fill:parts` and `fill:largest` for the two sections on the main conversation's page.
- `file:<path>` for a row of the Files tab, and `preview:back`, `preview:previous` and `preview:next` in an open file.
- `row:<endpoint>` and `write:<id>` for a network row, which elsewhere is the `›` at its end; `call:back` and `call:raw` on a call's page.

Buttons keep their key in the drawn tree; a `Text` or `Box` key is dropped, so tests find those by text.

## Do's and Don'ts

- Do put failures and writes first; a reader looks for them before counts. In Files they then stand on the first page, each with one row for its reason.
- Don't color a row or its age to show it is new: in VS Code a blue name reads as a link, and a blue age column outshines failures. The terrarium says who is active.
- Do lead a network row with its method and the last part of the path (`POST refresh-all-figures`). The rest of the path goes after it as a folder, because two calls to one API differ at the end of the path. When the last part is an id, keep the part before it too (`GET inventory-stock-reports/42`). A path of only a name and an id stays whole (`GET /users/42`).
- Do put the part of a count that needs a look first, then what it is out of: `1 failed of 9 calls`. A cut at a narrow width then keeps it.
- Do put an agent's name in a Files or Network row's meta, before the age, never after the name. A cut would take it with the end of the name. The terminal's network rows show it too, while the pane has room for it.
- Don't let a button outshine the rows. A toggle names what it shows next (`Raw`, then `Fields`), and outside the terminal it is dim.
- Do set `flexWrap="nowrap"` on every row `Box`, and run `node screens/shoot.mjs` after a layout change.
- Do let rows truncate natively; never pad or cut text by hand to fit a width. There are two exceptions: a terminal `Button` (see Components) and a text with a row limit. That text is an error under a row, an agent's title, prompt or report, a question or a note. It goes through `cutToRows`, which breaks it at words into rows of the pane's width and ends a cut with `…`. It is drawn as one wrapping `Text`, so a row wider than the pane wraps instead of losing words. Only the prompt and the report on a page of the terminal are drawn row by row.
- Do draw a short choice as tabs: the views and network's parts. The chosen Button is full strength, which VS Code fills, and the rest are dim. VS Code never shrinks a Button, so a tab row wraps by design at 240 px. A long or growing list is rows to press, not a `Select`.
- Don't make a row a Button unless pressing it does something. In VS Code a Button is a filled box, so a row of the Files tab is one in the terminal only.
- Don't use a raw color outside the terrarium; use a theme name from the table above, or `yellow` for a write in VS Code.
- Don't add a legend, a hint or a title. If a mark needs explaining, change the mark.
- Don't set `$.theme`: the pane lives inside the person's look.
- Do keep one line per row on a phone too. A phone wraps a text cut at its end, so a cut `Text` takes its `wrap` from `oneRowCut`, which cuts in the middle there.
- Don't set `maxLines` on any `Text`. The CLI refuses the prop, skips the whole render, and the pane draws nothing. A test fails when any view draws it.
