---
summary: How the Notes tab research of 2026-12-24 was read - the mod's files at bcbed0d, the engine's type file of Claude Code 2.1.358, a count over three days of transcripts (what it counted and its limits), a private session of a copy with the tab written in, four fetched pages with their commits, and what was not read
updated: 2026-12-24
---

# The Notes tab research: sources

For [the Notes tab](session-panel-notes-2026-12.md). Read on 2026-12-24. Nothing was installed or run from a fetched
source. Pages were fetched as plain files, one request each.

## The private session

For the drawing, a copy of the mod at `bcbed0d` got a throwaway Notes tab: a view with five invented notes, a count that
can be dim, and two invented questions. It ran by the recipe of [the presses page](session-panel-press-2026-12.md), in
tmux at 170 by 35, on Claude Code 2.1.358. No prompt was sent, so no tool was called and nothing was paid.

| Seen | How |
| --- | --- |
| The pane has 40 columns (`bodyColumns`), and a row of a list 38 | a line the copy drew; the same 40 in the owner's own session, from its text |
| `Agents Files Network ✿ Questions 2 Notes`, the count cut off | the screen, with the word as the label |
| `Agents Files Network ✿ Questions 2 ✎ 5`, and `✎` alone with no notes | the screen, with the pencil |
| A press on a note puts `Note 4: ` after the text in the prompt box | a mouse press sent as bytes, then the screen and the debug log (`ui.press session-panel/note:4`) |
| A press on `✕` takes the note off and the count falls. Five in a row leave `No notes.` | the same, 0.9 s apart |
| With the last label's gap run to the edge, a press on the row's two free columns chooses Notes, on the labels' row and on the blank row | a second run of the copy with that change in `placeTabs`, and eight presses with a screen read after each |

Not tried there: the tool, a note of full length, a list of two pages, the other surfaces, a roomy row of six labels.

## The mod, at commit `bcbed0d`

Paths are inside `mods/session-panel/hooks/`.

| Claim | Where |
| --- | --- |
| The tool replaces the list on each call. A number never changes and is never used again | `features/questions/questions.service.ts`, the description and `numbered` |
| Limits of 140, 100 and 12, and the sentences that refuse | the same file, `parseSent` and `parseItem` |
| Offered to the main conversation only, and only where a pane can show | `features/questions/questions.controller.ts`, the `tool.offer` hook |
| The list is kept with the conversation | `features/questions/questions.repository.ts` |
| A press appends `Question 2: ` to the prompt box | `questions.service.ts`, `startReply` |
| The description has 1,053 characters and 202 words | counted by a script from the same file |
| Five tabs, the terrarium's only from 40 columns, a count only on Questions | `features.tsx` |
| The row is roomy when it fits and one space apart otherwise. Past the edge it is cut | `pane/tab-places.ts` and its test |
| One colour for every count on the row | `ui/components.tsx`, `badgeText` |

The widths in part 3 of the page are sums of the labels by those rules. The test of the row confirms today's figures: 41
columns for five roomy tabs with `Questions 12`, and 35 for the same one space apart.

## The engine

The type file that Claude Code 2.1.358 writes into a mod's `.claude-plugin/types/` (not in git).

- `$.tool.register`: "The model reads a description's first 4096 characters".
- `$.state.set`: "`lasts: "transcript"`: keep it with the conversation". It is refused while a drawing hook runs.
- `$.ui.toast`: a small box "for a few seconds", 4000 ms by default. "It leaves the transcript and the model untouched."

That a personal mod's prompt hooks do not reach the model was found when Questions was built, and was not tried again.

## The transcripts

A script read every transcript file of this computer that changed from 2026-12-22 00:00 on: 150 files, the main
conversations only. It ran once, on 2026-12-24.

| Figure | Value |
| --- | --- |
| Sessions that called `open_questions`, and calls | 34 and 196 |
| Calls with items, with an empty list, without a list (a read) | 140, 43, 13 |
| Items a call | median 2, mean 3.6, most 12 |
| Characters of a question | median 94, 90th percentile 111, longest 149 |
| Characters of a suggestion | median 33, 90th percentile 50 |
| Items sent after a session's first call, and those already on the list word for word | 414 and 222 |
| New items a call, and items taken off | median 1 and 1 |
| Calls refused for length, and for more than 12 items | 6 and 3 |
| Replies with a phrase such as "I assumed" or "assuming that", of 2,870 | 3 |
| Replies with a phrase such as "worth revisiting" or "keep in mind" | 4 |

What limits them:

- One run over three days of one person's work, most of it long runs that build briefs. How far the figures move from
  week to week was not measured.
- A question that was reworded counts as new, so 54% is the lower bound of what was sent twice.
- The last two rows search for about a dozen phrases. They show that Claude seldom says it in those words. They do not
  show how often Claude assumes something.
- A token is taken as four characters. No tokenizer ran.

## Fetched pages

| Source | At | Read for |
| --- | --- | --- |
| Claude Code docs, [tools reference](https://code.claude.com/docs/en/tools-reference#task-tool-availability) | as served | `TodoWrite` is "Disabled by default in favor of `TaskCreate`, `TaskGet`, `TaskList`, and `TaskUpdate`". The task tools "are available by default only on Opus 4.7, Sonnet 4.6, Haiku 4.5, and earlier models" |
| Claude Code docs, [Agent SDK TypeScript reference](https://code.claude.com/docs/en/agent-sdk/typescript) | as served | `TodoWriteInput` is `{ todos: Array<…> }`. `TaskUpdate`: "Patches one task by ID. Set `status` to `"deleted"` to remove it." |
| GitHub Docs, [Alerts](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax#alerts) | `github/docs` at `4810584fb4e8` | Five types. "Use alerts only when they are crucial for user success and limit them to one or two per article to prevent overloading the reader." |
| [Conventional Comments](https://conventionalcomments.org/) | as served | `<label> [decorations]: <subject>`. Nine labels. "Notes are always non-blocking and simply highlight something the reader should take note of." |
| [PEP 350, Codetags](https://peps.python.org/pep-0350/#mnemonics) | `python/peps` at `d4e9da7d3c24` | Its list of 17 tags. The PEP was rejected, and it is read only for the list |
| GNOME Human Interface Guidelines, [Notifications](https://developer.gnome.org/hig/patterns/feedback/notifications.html) and [Writing Style](https://developer.gnome.org/hig/guidelines/writing-style.html) | `hig-www` at `97028eac3792` | "Ensure that your app removes notifications that are no longer valid". "The notification should be understandable from the title alone." "User interface text should be short and to the point." |

The GitHub, PEP and GNOME pages were read as their source files in the repositories named. The links go to the pages
those files become.

## Not read

- The descriptions of `TodoWrite` and `TaskCreate` as the model gets them, and why Claude Code changed from one to the
  other. The documentation says that it did.
- Apple's and Material's guidelines on notifications.
- Other coding tools. No search was made for one that shows notes from its model beside the chat, so the page does not
  say that none exists.
- The assumption log of project management (PMI). Its text is not public: **UNVERIFIED**, and left out of the page.
