# Task 121: A press on an agent opens it in Claude

**Depends on:** 120 (both end in `plugin.json`, so one after the other). The terrarium's half of the wish is
[task 130](../todo/130-a-press-on-a-character-opens-its-agent.md).

**Builder:** Opus, on the owner's word of 2026-12-23 for this batch.

**Before you start:** run `brief-board guide`. Read `mods/session-panel/CLAUDE.md`, `docs/architecture.md` and
[the live trial](../../wiki/session-panel-press-2026-12.md), part 3 and the recipe at its end.

Filed 2026-12-23 on the owner's words: "I would also like when i click on an agent in terarium should open it in claude.
Same for agents tab." This brief is the Agents tab. What `$.ui.view` answers was tried that day in a private session, on
Claude Code 2.1.357. Line numbers are from commit `864fe14`.

## Context

Today a press on an agent's name opens its page inside the pane (`openAgent` in `agents.actions.ts`, then `showAgent`).
The page has a button `Transcript` that calls `$.ui.view({ agentId })`, so reading what an agent does takes two presses,
and the second one drops a refusal without a word (`openTranscript`, the `.catch`).

What the trial showed:

- From a row's Button `$.ui.view({ agentId })` answers `{}` and Claude shows that agent's transcript, for a running agent
  and for one that ended. `$.ui.view({})` goes back to the main conversation.
- After a resume, an agent from before answers `{"deny":"no agent under that id"}`.
- The pane is drawn again at each change of the view, and `e.props.view.agentId` names the agent on screen. It is absent
  for the main conversation.
- In an agent's transcript the prompt writes to that agent, and **Escape stops it while it runs**. Only the next Escape
  goes back. So the pane needs a way back that stops nothing.

Only the name can be pressed today: in `terminalRow` (`agent-cards.tsx:124`) the Button holds the mark and the title. The
time at the right edge and the two lines under the name do nothing.

"Needs you" may hold the main conversation with the line `5 open questions` (`mainState`, `agent-groups.ts:67`). A press
opens the main conversation's page, which shows no question.

## Decisions

All settled. None is open.

- **One press does both.** Claude shows the agent's transcript, and the Agents tab shows its page.
- **The page follows Claude's view.** While `e.props.view.agentId` names an agent the pane knows, the Agents tab draws that
  agent's page, however Claude got there: a press in the pane, or Claude's own list under the prompt. `PaneView` gets one
  field for it, `viewedAgent`, empty for the main conversation.
- **While Claude shows the main conversation,** the tab draws what the pane's own state says (`openAgent`), as today: the
  list, the main conversation's page, or the page of an agent that Claude could not open.
- **A press on an agent** calls `$.ui.view({ agentId })` when the agent is listed (`node.isListed`). When the answer is
  `{}`, the pane stores no open agent: the view decides. When it is a `deny`, when the call throws, or when the agent is
  not listed, the page opens from the pane's own state, as today. A press never ends with nothing on screen.
- **`‹ Back` goes back in both.** It clears the pane's open agent, and calls `$.ui.view({})` when Claude's view is on an
  agent. It is the way out that stops nothing.
- **The button `Transcript` shows only while Claude is not showing that agent.** That is the case after a press on a
  character in the terrarium, until task 130.
- **The whole block of an agent presses:** the row with the name and the time, and the lines under it. In the terminal
  that is one plain Button around the block's Box. In the trial such a Button took presses on every row and was no wider.
  If pointing at it moves a letter of the block (the engine marks a card under the pointer), use one plain Button a line
  instead, each with the same `onPress` and its own key.
- **The main conversation's row** opens the Questions tab while what it waits for is open questions, and its page
  otherwise. `MainState` says which.
- **Other surfaces** run the same code. Where `$.ui.view` refuses, the page opens as today.
- **Not here:** a press on a character in the terrarium, the one-row ended agent, the order of the page. Their briefs are
  130 and 127.
- **A minor release.**

## Files you OWN

- `mods/session-panel/hooks/features/agents/`: `agents.actions.ts`, `agents.service.ts`, `agents.view.tsx`,
  `agents.context.ts`, `agent-cards.tsx`, `agent-groups.ts`, `agent-detail.view.tsx` (the head and the `Transcript`
  button only), and their tests
- `hooks/pane/pane.service.ts`: the field `viewedAgent` in `PaneView` and in `readPaneView`, nothing else
- `README.md` (the line about clicking an agent, and one sentence: Escape in an agent's transcript stops it while it runs,
  `‹ Back` goes back), `DESIGN.md` (the paragraph "Pressing an agent opens its details"), `plugin.json`

## Files you must NOT touch

- `hooks/features/terrarium/`, `hooks/pane/pane.view.tsx`, `hooks/features.tsx`, `hooks/ui/components.tsx`.

## What to do

1. Tests first, in the agents tests, with a `$.ui.view` that the test answers:
   - a press on a listed agent calls it with that id and stores no open agent;
   - with `viewedAgent` set to a known agent the tab draws that agent's page, and with an unknown id it draws the list;
   - a `deny` opens the page from the pane's own state; so does an agent that is not listed, with no call at all;
   - `‹ Back` with `viewedAgent` set calls `$.ui.view({})`; without it, it makes no call;
   - the block's Button holds the lines under the name;
   - the main conversation's row with open questions shows the Questions tab, and its page without them;
   - the `Transcript` button is absent while `viewedAgent` is that agent.
2. The code, then the README and DESIGN lines.
3. Try it in a private session, with the recipe of the trial page: start one agent that sleeps a minute and press the
   second line of its block. Then `‹ Back`. Then open the same agent from Claude's own list under the prompt and look at
   the pane. Then resume the session and press the agent of before.

## Acceptance

- [ ] The tests of step 1 pass.
- [ ] In the private session: a press on the second line of a running agent's block shows its transcript in Claude and its
      page in the pane. `‹ Back` shows the main conversation and the list, and the agent still runs.
- [ ] Opened from Claude's own list, the same agent's page shows in the Agents tab without a press in the pane.
- [ ] After a resume, a press on the agent of before opens its page in the pane.
- [ ] Pointing at a block moves no letter of it. Say which of the two Button forms stands.
- [ ] `npm run check` exits 0 in `mods/` and at the root.

## Owner steps

- `/reload-plugins` in the sessions that are open. Then press an agent.

## Outcome (2026-12-23)

Built in session-panel 1.6.0, the commit ending in `(brief 121)`. One press on an agent shows its transcript in Claude and
its page in the Agents tab, and `‹ Back` leaves both.

- **One plain Button around the block stands.** The engine keeps one column at the left of such a button, and a bar stands
  in it under the pointer. The captures with and without the pointer differ in that column alone, so no letter moves. For
  this column the block begins one column further in than its heading, and its text is one column narrower.
- The block needs a width of its own. Without one it is only as wide as its text, and a press beside `Main conversation` did
  nothing.
- The ten new tests ran against the code of before: eight failed. The two that passed are about what must stay as it was: an
  agent that Claude no longer lists opens in the pane alone, and an unknown agent leaves the list. Then 19 lines were broken
  one at a time, and a test failed each time. One break had passed at first (the main conversation's page open while Claude
  shows an agent), so that case joined a test.
- One older test changed on purpose: `the main conversation needs you while it waits, or while questions are open` expects
  the new field `tab` of `MainState`.

**One thing more than the brief asked.** The `Context` row opens the main conversation's page. While Claude shows an agent
the tab draws that agent, so the press changed nothing on the screen. `showAgent` now also takes Claude back when the main
conversation's page is asked for. When Claude is there already, a scrolled chat stays where it was.

**The private session,** Haiku 5.5 on Claude Code 2.1.357, 170 x 48, one agent that slept 75 seconds:

| Done | Seen |
| --- | --- |
| a press on the second line of the running agent's block | its transcript in Claude, its page in the tab, no `Transcript` button |
| `‹ Back` | the main conversation and the list; the agent went on and ended after 1m 19s |
| `/tasks`, then `f` on the agent | its page in the tab, with no press in the pane |
| `Context`, while Claude showed the agent | the main conversation in Claude and its page in the tab |
| the session resumed, a press on the agent of before | its page in the tab, Claude stays with the main conversation |

Claude's list under the prompt is hidden while the pane is on screen, so the agent was opened from `/tasks`. The session was
used for brief 122 as well and cost $0.0137 in all.

**Until task 130** a press on a character in the terrarium opens a page in the pane only, and not while Claude shows another
agent: then the tab stays with the one that Claude shows.
