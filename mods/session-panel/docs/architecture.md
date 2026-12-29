# How session-panel is built

One mod with many features. Each feature is a folder that can be read, tested and removed alone, and one file lists them all.

```
hooks/
  register.tsx        the entry point: settings, app, features
  settings.ts         what the person chose in /plugin
  app.controller.ts   session start and end, /panel, the pane's drawing, the slow beat
  features.tsx        the list of features: their hooks, tabs and beats
  features/<name>/    one folder a feature
  pane/               the pane itself: its row of tabs, which one shows, what is folded, when to draw again
  ui/                 the parts every tab is built from, `pages.tsx`, which turns a list by page, and `sections.tsx`, which fits a page in the room
  common/             masking, formatting, grouping, reads of the session
tests/                helpers for every test, and the tests of the app as a whole
types/index.d.ts      every value the mod keeps in the session's state
```

| Feature     | What it does                                                                           |
| ----------- | -------------------------------------------------------------------------------------- |
| `capture`   | Records each tool call: files, commands, network calls, skills. Draws nothing          |
| `agents`    | Records each agent from start to stop. The Agents tab. Hides the list under the prompt |
| `files`     | The Files tab: its list                                                                |
| `network`   | The Network tab: its two lists, the page of a call, and `/http`                        |
| `mcp`       | The MCP servers, which `features.tsx` hands to the Network tab as its last section     |
| `questions` | The tool Claude fills the Questions tab with, and the tab                              |
| `notes`     | The tool Claude adds and takes off single notes with, and the Notes tab, `✎`           |
| `preview`   | A file open in the Files tab, links on files in replies, buttons under pasted pictures |
| `replies`   | Easier-to-read replies                                                                 |
| `terrarium` | The scene, in a tab of its own                                                         |
| `fill`      | How full the main conversation is: the Context row, and the figures of its page        |
| `quota`     | The limits under the tabs, and the reading every session of the computer shares        |

## File names say what a file does

| Ending           | Holds                                                                     |
| ---------------- | ------------------------------------------------------------------------- |
| `.controller.ts` | Hooks. Each one reads the event and calls the service                     |
| `.service.ts`    | What the feature does                                                     |
| `.repository.ts` | The state: the only file that names an atom or a store key                |
| `.context.ts`    | Loads everything a tab draws from, once a drawing                         |
| `.actions.ts`    | What a press does                                                         |
| `.view.tsx`      | Drawing. It reads and never writes                                        |
| `.test.ts(x)`    | Tests, beside the file they test                                          |
| no ending        | Plain functions without `$`, such as `diff-pairs.ts`, the easiest to test |

A small feature needs only some of them.

## The layers

`npm run check` fails when one of these breaks:

- `common`, `ui` and `pane` know no feature.
- Only `features.tsx` knows which features exist.
- A feature may use another one's service and plain helpers, never its views, hooks, presses, context or state.
- No two files import each other, directly or in a circle.

## Add a feature

A tab called Links, for example:

1. Make `hooks/features/links/`, with `links.view.tsx`:

   ```tsx
   export async function drawLinks($: EngineInterface, { kit }: PaneView): Promise<RenderElement[]> {
     return [Note(kit, "No links yet.")];
   }
   ```

2. In `hooks/features.tsx`, add `{ name: "links", label: "Links" }` to `TABS`. The type check then asks for the `case "links"` in `drawTab`. The row of tabs is nearly full at 40 columns, so look at it there.
3. Does it react to something? Export `registerLinks(on)` from `links.controller.ts` and call it in `registerFeatures`.
4. Does it remember something? Declare the value in `types/index.d.ts`, and its atom in `links.repository.ts`. Clear it in `forgetConversation`, which runs on `/clear`.
5. Should a person be able to turn it off? Add the option to `userConfig` in `plugin.json` and to `settings.ts`.
6. Write `links.test.tsx` beside it. `tests/support.ts` has the pane, the surfaces and stand-ins for tool calls and agents.

A feature with no tab starts at step 3. To remove one, delete its folder and follow the errors of `npm run check`.

## Rules the engine sets

They are easy to break, and most of them show only when the mod loads:

- `$` and `on` go to top-level functions by name. A table of functions, or `$` in an object, is refused.
- `on("session.start")` without a matcher may stand once in the whole mod, so `app.controller.ts` has it and calls `startFeatures`.
- The same goes for every event: `fill` has the bare `tool.call`. Two features listen to `session.measure`, each with a matcher: `fill` with `{ changed: "context" }`, `quota` with `{ changed: "rateLimits" }`.
- A matcher is a literal or a constant of its own file.
- A drawing hook never writes state.
- A state value stays under 4 MB. The pane's big parts are cut before they are kept: see the limits in `capture.repository.ts` and `runs.repository.ts`.
- State survives `/reload-plugins`, so new code meets old values. Change the atom's `shape` tag when a value's shape changes. A tab that went is taken for the first one (`onKnownTab` in `features.tsx`), and `keptFromBefore` in `tests/support.ts` gives a test the values of an older version.
- `Text` has no `maxLines` and `Box` has no `maxWidth`: either one makes the whole drawing disappear.
- There is no compiler for a mod's JavaScript. A function call for every pixel takes 30 times longer than in Node: copy whole runs with `set` and `subarray`.

## The row of tabs

`pane/tab-strip.tsx` draws it in the terminal as a program of its own, a `Client`, because a Button loses two kinds of press there: one whose pointer crosses into another cell before the button comes up, which Claude Code takes for a selection, and a second one within half a second, which it takes for a double-click. The strip hears the button go down and posts the tab, and `pane.controller.ts` shows it. That file also has the digits, as a `ui.key` hook: the test kit can't press a key in a pane, so try them in a session after a change. `tab-places.ts` says which column belongs to which label.

The row, the blank row over the meters and the meters are taken off the pane's rows, and what is left is `room` in `PaneView`: the rows a tab's content has. `PagedList` (`ui/pages.tsx`) lays a list out in it: each list hands it groups of blocks with the rows they take, and `page` in `PaneView` says where the person is. `showTab` keeps that page when the tab shows already, so Back leads to it, and `chooseTab` goes to the first one. `SectionedPage` (`ui/sections.tsx`) lays out the page of an agent or of a call: it counts the head and the sections, and where they do not fit it hands the open one to `PagedList`, with the headings under it as `under`. What is open is an `OpenSection` in the state of the feature. It names the page it was opened on, so it counts for nothing when Claude goes to another agent by itself.

`drawFrame` (`pane/pane.view.tsx`) draws the three parts in a box of the pane's rows, `scroll.bodyRows`, in every seat. Nothing in it scrolls. Two things about Claude Code matter there:

- A drawing with more rows than the pane makes Claude Code scroll all of it, tabs and meters too. `overflow="hidden"` on that box stops it, and cuts without a word.
- In a box of a fixed height every part shrinks to make room, and rows are drawn over each other. So each of the three parts has `flexShrink={0}`. The room of the view is a `minHeight`: a view that needs more pushes the meters out at the foot. The terrarium says in `fillsRoom` (`features.tsx`) that it is to lose its top instead.

A pane can hold more than one `Client`, and all of them post to `ui.message`. Each hook there names its own `element`.

## How full the context is

What the engine says, tried on Claude Code 2.1.356 and 2.1.357:

- `$.session.usage()` is free. Its `context.percent` is of the model's whole window, so the pane never shows it.
- The count at which the conversation is compacted is only in `$.session.usage({ breakdown: "summary" })`. That call took 290 ms in a long conversation, so `fill` makes it with the first reading, after a compaction, and otherwise once in ten minutes. The state keeps the figures.
- `session.measure` comes at the end of a turn, and when a limit moves a whole point. One turn can take hours, so `fill` also reads the free figures when the main conversation calls a tool.
- `session.compact` never reached a mod. A fall of the tokens by more than 10% is the sign of a compaction.
- An answer that asked another model may report two passes as one sum. A reading more than 1.8 times the one before it counts only when the next one is as high.

The rules are plain functions in `fill-share.ts`. A result's tokens are its characters divided by 2.4.

## Cost

Measured as the share of one core, against a session without the mod: nothing at rest, about 2% while Claude works. It takes about 45 MB of memory, and about 1,000 tokens at the start of a session: 531 for the `notes` tool and 507 for `open_questions`, as `/context all` counts them on Haiku 5.5 (2026-12-24). What keeps it there:

- `redrawPane` draws only the pane. `$.ui.invalidate("ui.render")` would draw every message again.
- The pane's own beat follows the times it shows: 5 seconds while an agent runs, 10 in the first minute after a call, then a minute.
- The terrarium asks for each next frame, so a scene at rest has no timer. It rests after a quiet minute, without the window's focus, and while another tab shows.
- The two message hooks match on the text first, so a short message never reaches the mod.
- One open file is held in memory, never in the session's state.
- `notes` compares the installed skills with the library once, when the session starts or the mod is loaded again (`skills-note.service.ts`). That reads two small files.

With real pictures, while three ended agents wander, the whole process takes about 2.5% of one core, and 0.4% once the scene rests. In its tab at 18 rows it takes 2.9%, where the 12 rows of before took 2.8% in the same minutes (2026-12-23): a taller scene moves more tiles. With another tab open the process takes 0.5%, what a session costs whose scene is at rest. A faster walking beat (`TICK_MS`) swaps more tiles, and each swap costs the engine as well as the mod. Read in three sessions side by side on 2026-12-23: a beat of 150 ms costs what 200 ms cost before `png.ts` stored each row once, and 125 ms costs 0.15 points more. Measure again before you shorten it: the CPU time of the process, both versions at the same moments, for minutes, because the load of the computer and the walks of the characters move it by half a point.

## The terrarium

One world, two painters. It plays only while its tab shows. `drawTab` calls `closeShow` when the terminal draws another tab: the clock stops, and the world is dropped, so its tab opens with everybody in place and nobody walks in at once. The painted ground is kept, so opening the tab again is quick.

The height is a value, from 12 to 18 rows. `picture/view.ts` gives half of what is over 12 rows to the floor and half to the sky, and at 12 rows it paints what it always did: `height.test.ts` compares the pixels.

- `world/` moves the characters. It has no clock and no chance of its own: each step takes the time that passed and a seed, so a test gets the same story each time. `cast.ts` decides who is there and in what mood.
- `picture/` paints real pictures where the terminal draws them. `show.ts` swaps only the tiles that changed. `over.tsx` lies on top and reports the pointer.
- `blocks/` paints with block characters everywhere else in the terminal. `scene.tsx` runs in the drawing thread with a clock of its own.

A press beside everybody goes through `pressGround` (`world/moves.ts`), and a coming of the pointer through `comeOnto` (`world/world.ts`). Both painters call the same two, each with its own hit tests. They say whether anything began. Then the scene is awake for five seconds and its next beat is the quick one, because the calm beat can be half a second away. Nothing here has a timer of its own.

The card over a character (`card.tsx`) is drawn by the pane's own hook, over the scene. A press inside a `Client`, or one that comes as a message from it, is not the person's own for Claude Code, and `$.ui.view` refuses it. So the scene says only who the pointer is on, and the button over it opens the agent (`terrarium.actions.ts`). Two things to know:

- The scene gets a `leave` as the card comes up under the pointer, so a `leave` never takes a card away.
- A press that reaches the scene itself, before the card is drawn or after it went by itself, can't move Claude's view. It opens the agent's page in the Agents tab.

How a real picture stays cheap, since a mod's JavaScript has no compiler and packing a changed tile is most of a beat:

- `png.ts` stores each row of the art once and lets the PNG repeat it on the terminal's larger pixels. Both checksums are worked out from the art, never from the enlarged picture.
- `tiles.ts` passes over a row of tiles where nothing moved with one comparison.
- What a beat took comes off the wait for the next one, and the world moves by the time that really passed. The session gets 40 ms between two beats at least. Durations come from `performance.now()`, because the clock of a computer can jump.
- The butterfly moves on the half second and the fireflies on the second, so neither asks for a frame of its own on every beat.

A terminal without pictures answers the first swap with `the Image draws its alt here`, and from then on the pane draws the blocks. `lookOf` names everything in a frame that can change: whatever you add to a frame has to be in it, and a test compares the two.

## See every screen

`node screens/shoot.mjs` draws each tab from a fixed session (`screens/fixture.tsx`) as the VS Code extension paints it, dark, light and in its new look, at 240, 320 and 420 px. The images and `report.md` go to `screens/out/`, which is not committed. It needs Chrome (`CHROME` names another binary) and fails when a row breaks onto two lines, a text wraps inside a row, or a label is cut too short. `--review` adds a written review by Claude, which costs tokens.

It paints a copy of the extension's mapping (`screens/vscode-mirror.mjs`) and says when the installed extension is newer. The terminal, the desktop app and phones are not painted.
