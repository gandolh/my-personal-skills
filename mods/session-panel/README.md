# session-panel

A pane for the current Claude Code session.

| Tab       | Shows                                                                                                          |
| --------- | -------------------------------------------------------------------------------------------------------------- |
| Agents    | Every agent the session started, in groups: Needs you, Working, Failed, Done, Idle.                            |
| Files     | What was read and written, by folder, failures and writes first. Click a file to read it here.                 |
| Network   | Every call to a server, or the writes alone. Click a call to see what changed since the answer before.         |
| ✿         | The terrarium, a small scene where the session's agents live. In the terminal only.                            |
| Questions | The decisions Claude is waiting for, one short question each, with what it would pick. The tab shows how many. |
| ✎         | Notes: short heads-ups from Claude that wait for nothing, such as an assumption it made or a reminder.         |

In the terminal a list that is longer than the pane turns by page. Press `12 older ›` on its last row for the next page and `‹ newer` to go back, or `n` and `p` while the pane has the keyboard. In Questions, which start with the oldest, they read `3 later ›` and `‹ earlier`.

Under the tabs sit a row that says how full the conversation is, and the account's 5-hour and weekly limits.

## Agents

An agent at work has its name, how long it runs, its type and model, and what it does now. One that ended takes a single row, its name and when it ended, and a failed or stopped one says why under it when it told. An agent stands under the one that started it when both are in the same group. Otherwise its page says who started it, such as `by Build the pane`, and so does its row while it works.

Click an agent and Claude shows its transcript, while the tab shows its page: its report once it ended, its calls, and its prompt behind a fold. The page also opens when you pick the agent in Claude Code's own list. An agent that Claude Code no longer has, such as one from before a resume, opens its page alone.

`‹ Back` goes back to the main conversation and to the list. Escape in an agent's transcript stops the agent while it runs.

- **Needs you** holds the main conversation while it waits for a permission or an answer, or while questions are open in the Questions tab. Claude Code tells a mod that the session waits, not which agent asked.
- An agent that just ended stays bright for three minutes, as long as its character stays in the terrarium. Then it is muted.

## How full the conversation is

The `Context` row is at 100% when Claude Code compacts the conversation: it writes a summary and goes on from that. `139k` is the room left until then, in tokens. The row comes with the first answer, turns yellow at 75% and red at 90%.

`cold` in place of the room left means that the prompt cache has run out. The next message then writes the whole conversation into the cache again, which counts against your limits.

In the terminal, press `Context` to open the main conversation's page. Elsewhere, open it from its card in the Agents tab. The page shows what the tokens went to, and the five largest results since the last compaction. The sizes are estimates.

A working agent's row in the Agents tab ends in `context 62%`: how much of its own room it has used, where 100% is when Claude Code compacts it. It takes the colours of the row above from 75%, and its page reads `228k of 367k tokens`. An agent with a lower compaction window of its own isn't told apart, because the agent list doesn't say.

## The terrarium

The terrarium is a pixel-art scene in the style of Claude's mascot, seen from far away: hills behind the glass, the mushroom house at the back, big leaves right in front. A character gets larger as it walks towards you.

Each character is a conversation. The terracotta one is the main conversation, and every agent gets its own.

- A new agent comes out of the mushroom house, and goes back in three minutes after it ended.
- One that works sits at a tree stump and types. Its screen has blue lines for files, green for commands and amber for calls to a server. With more workers than stumps, the main conversation gives up its place and walks around.
- `!` waits for a permission, `?` waits for an answer, a check mark is done and `×` failed.
- An idle one wanders, kicks the ball, visits the others and wades through the pond. After a quiet minute or two the main conversation naps.
- The light follows the clock: a butterfly by day, fireflies from six in the evening.
- Point at a character and it stands still under a card with its name. Click the card and Claude shows that agent's transcript, or the main conversation again, while the terrarium stays open. Where Claude can't show an agent, its page opens in the Agents tab.
- Press the ball and it rolls away from the pointer, and back from the glass.
- Press the grass and the nearest one with nothing to do comes there. With everybody at work nobody comes.
- Move the pointer onto a character three times in two seconds. It is glad under a heart for two seconds, and an agent at work goes on with its work.

It has the tab `✿`, and takes the room there, 12 to 18 rows. It needs the terminal and a pane of at least 40 columns. Anywhere else the tab is not there.

The terrarium rests to save the processor: under another tab, when nobody has worked for a minute, and while the terminal window is not focused. New work wakes it, and so does opening its tab again. What you do in it wakes it for five seconds. It also stands still when the system asks for less motion, and then the ball, the grass and the heart do nothing.

### Real pictures in Rex

The terrarium is a real picture in a terminal that Claude Code knows can draw one, such as kitty and Ghostty. Elsewhere it is drawn with block characters, with less detail and no depth.

Rex can draw pictures, but Claude Code does not know that yet. Set this variable in the shell's start file, such as `~/.bashrc`. In Claude's settings it has no effect:

```sh
if [ "$TERM_PROGRAM" = rex ]; then
  export CLAUDE_CODE_FORCE_TERMINAL_IMAGES=1
fi
```

## Calls and MCP servers

Click a call in Network and its page opens in place of the list: what changed between its last two answers, and the writes made between the two. A call with one answer shows that answer. `Raw` (key `r`) shows the last answer whole, and `‹ Back` (key `b`) goes back to the list.

## Long pages

In the terminal nothing in the pane scrolls. When the page of an agent, of the main conversation or of a call is longer than the pane, one part of it is open and the others are headings, such as `▸ Calls  8`. Click a heading to open that part. `28 more ›` and `‹ previous` on the last row turn it, or `n` and `p` while the pane has the keyboard.

The list of all calls ends in `MCP servers`, which is folded until you press it. A server that failed or needs a sign-in shows under the heading all the time.

## Reading a file

Click a file and it opens in the Files tab, in place of the list or of the file that was there. `‹ Back` (key `b`) shows the list again. The file stays open while you look at another tab.

| Click                             | Where                                                                                                                                              |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| a file's name in a reply          | A path, a link or `code` that names a file on this computer becomes a link. `src/app.ts:42` opens at that line. A path in a code block stays text. |
| a file in the Files tab           | In the terminal                                                                                                                                    |
| `Show in the panel: Image 1`      | The line under a prompt with a pasted picture. The `[Image #1]` link is Claude Code's own and still opens outside                                  |
| Ctrl and a click on any file link | Also on the file names Claude Code itself links, as in `Read(app.ts)`. Linux only, see below                                                       |

- **Pictures:** PNG, JPEG, GIF (the first frame), WebP, BMP and SVG. Everything but a small PNG needs ImageMagick's `convert`.
- **PDFs:** one page at a time, and a tall page in two halves. They need `poppler-utils`.
- **Text:** with line numbers and colours, as many lines as the pane has rows. A long line loses its end. Markdown that fits the pane is laid out, and a longer one shows as it is written.

`‹ Previous` and `Next ›` under the file's name move in it, or `p` and `n` while the pane has the keyboard.

The converted copies are removed at once. A pasted picture is gone after a restart of the computer, because Claude Code keeps it in `/tmp`.

Ctrl and a click never reaches a mod: Claude Code asks the desktop's file manager to show the file, over D-Bus. The mod listens for that message with `dbus-monitor`, and only the session whose window has the focus answers. A file manager that runs opens too. A Ctrl+click on a web link opens the browser, as before.

## Replies that are easier to read

In the terminal, a reply with a heading, code or long lines gets lines of 90 characters, coloured headings and code on its own background. The stored message stays as it is. Short replies are left alone.

## Settings

Change them with `/plugin`, on the mod's own page:

| Setting            | Default | What it does                                                                                       |
| ------------------ | ------- | -------------------------------------------------------------------------------------------------- |
| Readable replies   | on      | The section above                                                                                  |
| Reply width        | 90      | The longest line of text in a reply, in characters. 60 at least                                    |
| Terrarium          | on      | The tab `✿` with the scene                                                                         |
| One list of agents | on      | Hides Claude Code's own list of agents under the prompt while the pane is on screen. Terminal only |

## Use

- `/panel` shows or hides the pane. `/http` opens it on the Network tab.
- Press `ctrl+x tab`, or click an empty part of the pane, to give it the keyboard. Then `1` to `6` switch tabs by their place in the row, and enter on an agent opens it. A click on a tab or a row leaves the keyboard in the prompt.
- In the fullscreen layout (`/tui fullscreen`), at 110 columns or more, the pane sits to the right of the chat, and it opens by itself from 144 columns. In the normal layout it is a box above the prompt and opens with `/panel`.

## Questions

Claude fills this tab itself, through a tool of the mod (`open_questions`), and takes a question off when it is settled. Each question has a number that never changes, so "question 2?" in the chat is enough to ask about it. Pressing a question starts that reply in the prompt box.

The list stays with its conversation: a resume brings it back, and `/clear` starts an empty one. Claude Code does not let a personal mod add to Claude's instructions, so the tool's description carries the rule. If Claude forgets it, a line in your `CLAUDE.md` or its memory helps.

## Notes

Claude leaves a note here when something comes up that you should know or come back to, through a second tool of the mod (`notes`). A note is one short sentence that starts with its kind:

- **Assumed** the export stays CSV only: it chose something in your place.
- **Think about** what happens to the drafts of a deleted user: it blocks nothing now.
- **Refine** the quiet hours: the idea is still rough.
- **Remember** to check the price list before Friday: something you mean to do.

The newest stands first, and the dim number on the tab says how many there are. Nothing here waits for an answer: what does is in Questions.

Press a note to start `Note 5: ` in the prompt box. Press the `✕` at its right end to take it off. Claude is not told, and sees it the next time it uses the tool. Claude takes notes off as well, once they are dealt with. The list holds nine, and none goes by itself.

One note is the mod's own: a reminder to update the `personal-skills` plugin, when the version Claude Code runs is older than the library the mod was loaded from.
Taken off, it comes back only for another version of either one. It goes by itself once both are level.

The notes stay with their conversation, as the questions do. To get one, say "leave me a note". If Claude leaves too many or too few, say so in your `CLAUDE.md`.

## Good to know

- Working includes an agent that waits for work it started itself.
- Claude Code's own list of agents under the prompt is hidden while the pane is on screen, and comes back a few seconds after the pane goes. `/tasks` lists them always.
- A resumed session gets its earlier agents back from the session's files, without their prompts and reports.
- Agents from a workflow script are not tested. The engine doesn't list them, so one may stay orange after it ended.
- After a compaction the `Context` row keeps the old share until Claude's next answer.
- A resumed conversation counts the results of before the resume under "The rest of the talk", because the pane has not seen them.
- The quota is the newest reading any session on the machine had, so a limit that was reset shows its new share after the next answer in any of them. Claude Code gives a mod the 5-hour and weekly limits only, not the per-model ones.
- [What a session touches](docs/what-a-session-touches.md) has the research behind the Files and Network tabs, and two scripts that show what a Bash command really did.
- The characters' hats, scarves and headphones are picked by the agent, so an agent keeps its look.

## What it costs

Next to a session without it: nothing at rest, about 2% of one processor core while Claude works, 45 MB of memory and about 1,000 tokens at the start.

## Change it

[How it is built](docs/architecture.md) shows the folders, the layers and how to add a feature. [DESIGN.md](DESIGN.md) has the rules for how it looks.
