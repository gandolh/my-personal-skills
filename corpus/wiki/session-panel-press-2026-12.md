---
summary: What a private terminal session showed on 2026-12-23 about the session-panel mod's tabs and about opening an agent in Claude - a plain press never fails, two gestures of Claude Code lose it (a pointer that moves a cell while held, a second press within half a second), a tab row drawn as a Client takes them all, and $.ui.view works from a Button of the pane's own tree (also one laid over the scene) and is refused from ui.message; with the recipe for such a session
updated: 2026-12-23
---

# The session pane: presses, one line of tabs, an agent opened in Claude

**We learned** that the mod loses no press by itself: Claude Code takes a press with a moving pointer for a selection and a
quick second press for a double-click. **You should** draw the tab row as a `Client`, and open an agent in Claude from a
Button of the pane's own tree. Briefs 121, 125 and 130 build on this page.

The owner said on 2026-12-23 that the tabs are "sometimes hard to click" and break "on two lines", and asked that a click
on an agent, in the terrarium and in the Agents tab, "should open it in claude". An agent tried it in a private session.

Claude Code 2.1.357, tmux 3.2a, 170 x 48, fullscreen, a copy of the mod at commit `7b7a6a2`, the scene in block characters.
Presses were raw SGR mouse bytes. A press counts as taken when the mod's `showTab` ran (a line in the debug log); in 7
states two more presses each were checked on the screen. "Types" marks what I only read there; everything else was tried.

## Q1. Why a tab is sometimes hard to click

**A plain press never failed. Two gestures always lose it, and both belong to Claude Code, not to the mod.**

Plain presses (down, 30 ms, up, two tabs in turn): **390 of 390 taken**.

| State                                                                                       | Taken      |
| ------------------------------------------------------------------------------------------- | ---------- |
| idle, prompt has the keyboard: on `1`, `:`, the space, the first, middle and last letter    | 20/20 each |
| idle, clicked into the prompt before each press                                             | 20/20      |
| idle, pane has the keyboard; the same, clicked into the pane before each press              | 20/20 each |
| idle, first and second line in turn (Network, Questions)                                    | 20/20      |
| idle, folded: prompt has the keyboard; both lines; pane has it                              | 20/20 each |
| Claude works (`sleep 70`): prompt; both lines; pane; folded; pointer comes from the scene   | 20/20 each |
| an agent runs (the 5 s beat)                                                                | 30/30      |
| on the gap after a label; left of the first label; one row above                            | 0/20 each  |

**Gesture 1: the pointer crosses into another cell while the button is down.** Claude Code takes it for a text selection.

| Gesture                                                                   | Taken      |
| ------------------------------------------------------------------------- | ---------- |
| moves 1 column inside the label; 1 row up; 1 row down; 1 column and back  | 0/10 each  |
| motion reported in the same cell; released 1 column over without motion   | 10/10 each |

The letters get a blue background and the chat says `copied 4 chars to clipboard`. A click with a moving hand near a
cell's edge is enough. This is my best explanation of the owner's "sometimes". The gesture is proven; that it is what
happens in the owner's hand is not.

**Gesture 2: a second press within 0.5 s and one cell of the first.** It is a double-click, which selects a word.

| Gap between the two, one cell apart | 0.1-0.3 s | 0.4 s | 0.45 s | 0.5 s | 0.55-0.8 s |
| ----------------------------------- | --------- | ----- | ------ | ----- | ---------- |
| second press taken                  | 0/10 each | 1/10  | 0/10   | 9/10  | 10/10 each |

At 0.2 s and one row apart: 0 or 1 columns over 0/6 each, 2 or 3 columns over 6/6 each. The first press counts even when
it hit nothing: in the gap, then 0.2 s later on the label's last cell, is lost (0/10); four cells further in is taken
(10/10). So a near miss with a quick correction fails. `1: Agents` lies on top of `5: Questions`, so a quick change from
one to the other fails too (0/10, then 0/5 in three more runs).

The guesses:

- (a) "The first click only moves the keyboard": **no**. The first click after the start pressed the tab. A press on a tab
  even leaves the keyboard in the prompt, so a digit typed next lands there. Only a click on an empty part of the pane
  moves it. The README's "Click the pane ... Then `1` to `6`" is wrong for a click on a tab.
- (b) "A redraw between press and release loses it": **no**. In a copy that redraws every 0.3 s, held for 1 s: 3 or 4
  redraws in between, 10/10 taken. With a running agent, 4 presses had a beat in between, all taken.
- (c) "The target is only the label, one row high": **yes**. Gaps and the row above are dead.
- (d) Also found: in the **inline** seat the pane is as tall as its content, so the tab row moves when the tab changes (at
  36 columns it stood on terminal rows 29, 33 and 35). In the dock it never moves.

A switch takes 69 to 150 ms from the press to the new content (10 presses, on a busy machine).

## Q2. One line, easier to hit

**Buttons with padding.** `<Button key plain onPress><Text> Agents </Text></Button>`, no `hotkey`, no wrap, no gap:

```
 Agents  Files  Network  Questions 2  🌱
```

Every column pressed once: `Agents` 0-7, `Files` 8-14, `Network` 15-23, `Questions 2` 24-36, `🌱` 37-40, then nothing.
**41 columns, no dead cell between tabs, the padding counts.**

- The chosen tab with `color="inverseText" backgroundColor="suggestion"` is a filled pill, padding included.
- The pointer inverts the whole label with both spaces, also when it is on a space.
- `🌱` takes 2 columns (4 with padding), `❀` and `✿` take 1 (3 with padding). All three press.
- The two gestures still lose the press: drags 0/10, and `Agents` to `Files` across their shared edge within 0.2 s 0/10.
- At 43 columns all of it fits. At 36 the `🌱` is gone off the edge, with no sign. At 30 (inline) `Questi` stands on the
  first line and `ns 2` on a second one.
- `flexShrink={0}`, or `wrap="truncate-end"` on the Text inside the Button, did not stop that break. A Box around each
  Button with a fixed `width`, `height={1}`, `flexShrink={0}`, `overflow="hidden"` did: one line, cut at the pane's edge.
  What is visible still presses (one press of 30 was lost there, not explained).

**The row as a `Client`** (not asked, and the only version that fixes the lost presses). It hears `down` itself, and "the
transcript neither selects nor scrolls" while it holds the pointer (types). A small surface module, `pane/tab-strip.tsx`,
draws the same row and posts `{ tab }` on `down`; the `ui.message` hook calls `showTab`.

| Gesture                                            | Buttons   | Client     |
| -------------------------------------------------- | --------- | ---------- |
| plain press                                        | 10/10     | 10/10      |
| moves 1 column while held; moves 1 row while held  | 0/10 each | 10/10 each |
| next tab within 0.2 s, across the shared edge      | 0/10      | 10/10      |

- Same row, same columns per tab. A click on it leaves the keyboard in the prompt.
- It has no digits. With `hotkey` Buttons under it (label `.`, the `Client` laid over them with `position="absolute"`) `4`
  switched the tab while the pane had the keyboard, and plain presses worked. The Tab key then walks Buttons nobody sees;
  I did not look at that. `ui.key` with `{ component: "Pane" }` may be cleaner (types).
- Other surfaces need today's Buttons. The hook must check `e.element`, because the scene posts to the same hook.

**`columns: 52` in `$.ui.open`**

- In a normal session: **no effect**. 36, 52 and 60 all answered `{"isPlaced":true}` and the body stayed at 44. Claude Code
  keeps a width the person once dragged (`pluginPanes.dockColumns`, 45 here, in its own config file), and that wins. The
  owner has to drag the border once, or live with 44.
- With an empty config folder: 52, 43, 36 and 30 are given exactly, 90 gives 75 (the 45% cap). At 112 terminal columns 52
  gives 49. Without `columns` the pane takes the whole 45%: 75 of 170, 64 of 145.
- At 52 columns today's row fits on one line too: 49 wide, 51 with a badge. With Preview open it does not.

## Q3. Opening an agent in Claude

| `$.ui.view` called from                                          | Answer                                  |
| ---------------------------------------------------------------- | --------------------------------------- |
| a row's Button: agent runs, just ended, or ended 16 minutes ago  | `{}`, shows its whole transcript        |
| a row's Button, `{}` for the main conversation                   | `{}`, works                             |
| a row's Button after `--continue`, an agent of before            | `{"deny":"no agent under that id"}`     |
| `ui.message` from the scene, main and running agent              | `{"deny":"not person-initiated"}`       |
| a Button **inside** a `Client`, which posts                      | `{"deny":"not person-initiated"}`       |
| a Button laid **over** the scene's `Client`                      | `{}`, works                             |

`openTranscript` drops the `deny` today, so a refused press does nothing visible.

**One press on a character can open the agent.** A Button around a Box is a card: the Box's empty cells show the scene
behind them and still take the press. The scene posts `{ over: { id, name, x, row } }` when the pointer reaches a
character, the hook keeps it and redraws the pane with this over the scene. A press on the running agent's body opened it:

```tsx
<Box position="absolute" top={card.row} left={card.x}>
  <Button key={`over:${card.id}`} plain onPress={openAgent($, card.id)}>
    <Box width={Math.max(9, card.name.length + 4)} height={5} flexDirection="column">
      <Text color={CAPTION_INK} backgroundColor={CAPTION_PAPER}>{` ${card.name} ↗ `}</Text>
```

It draws ` Sort the pears ↗ ` over the character, and the engine adds a bar `┃` at the card's left while pointed at.

- The scene gets a `leave` as the card appears under the pointer. Ignore it, or the card blinks. The scene then has to post
  `null` on its next `move` over empty ground (my trial does not, so the card stays). If the pointer leaves the pane
  straight from the card, nothing tells the scene.
- The character keeps walking under the card. Holding it still while it is pointed at would solve that.
- A Box with `borderStyle="round"` is see-through too, a frame around the character. A Text of spaces hides the scene.

**After the view moved**

- The left side shows the agent's transcript. The pane stays. The prompt says `Message @general-purpose…` and Enter sends
  there: `also say pear` reached the running agent. An ended agent's prompt says the same; I did not send one.
- **Escape stops a running agent** (footer: `esc to stop`). Only the next Escape goes back to the main conversation. Who
  presses Escape to "go back" loses the agent's work.
- Safe ways back: the Main conversation row, or a click on the line `◯ main` under the prompt. `↓` selects that line with
  the hint `enter to view`; I did not press Enter there.
- `e.props.view` is `{"agentId":"…","isScrolledBack":false}` for an agent and `{"isScrolledBack":false}` for the main one,
  and the hook runs again at each change. So the pane can mark the open agent and offer the way back.

## Not tested

- Real pictures: whether a pointer reported in pixels makes a drag inside one cell lose a press, and whether the
  see-through Button shows an `Image` behind it. Also workflow agents, agents of agents, and permission dialogs.
- The trial code was loaded and used, not type-checked, and the mod's tests were not run on it.

## Recipe

`<scratch>` is a folder outside the repo.

```sh
git -C <repo> archive HEAD mods/session-panel | tar -x -C <scratch>
echo '{"mcpServers":{}}' > <scratch>/mcp-empty.json
echo '{"tui":"fullscreen","theme":"dark","remoteControlAtStartup":false}' > <scratch>/settings.json
CLEAN=<a PATH that holds this system's own folders only>
env -i HOME="$HOME" PATH="$CLEAN" LANG=C.UTF-8 SHELL=/bin/bash TERM=xterm-256color COLORTERM=truecolor \
  tmux -L sp-press -f /dev/null new-session -d -x 170 -y 48 -c <scratch>/work "exec claude --model haiku \
  --plugin-dir <scratch>/mods/session-panel --setting-sources project --settings <scratch>/settings.json \
  --strict-mcp-config --mcp-config <scratch>/mcp-empty.json --debug-file <scratch>/logs/debug.log"
```

- `env -i` drops the variable that forces pictures and those of the session above. `--setting-sources project` leaves out
  the person's installed mod, hooks and plugins.
- In the mod, `$.ui.log("PRESSLOG ...", { to: "debug" })`, then grep the debug file. `/reload-plugins` takes new code;
  during a turn it waits in the queue. Leave 0.6 s between test presses, or the second is a double-click.
- For widths only, start with an empty config folder and a dummy key: first make `conf/.claude.json` with
  `{"hasCompletedOnboarding":true}`, then answer its two questions with yes. The whole trial cost 4 prompts on Haiku.
- Claude Code copies what a drag or a double-click selects, so test drags can change the computer's clipboard. `/config`
  can turn the copying off.
- A mod's store file is named after `<mod>@inline`, not after its folder, so every `--plugin-dir` copy of this mod
  shares one file. A trial copy that writes to the store needs another `name` in its `plugin.json`.
