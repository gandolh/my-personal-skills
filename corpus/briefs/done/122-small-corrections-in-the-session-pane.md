# Task 122: Small corrections in the session pane

**Depends on:** 121 (it changes the agents' files too, so this one comes after it).

**Builder:** Opus, on the owner's word of 2026-12-23 for this batch.

**Before you start:** run `brief-board guide`. Read `mods/session-panel/CLAUDE.md`, `docs/architecture.md` and `DESIGN.md`.

Filed 2026-12-23 on the owner's words: "Do some improvements sweeps for ui/ux", and for the mod as a whole "keep the mod
simple, easy to use". These are the sweep's faults and repeated words, each checked in the code that day. Nothing here
moves a part of the pane or changes its look, so nothing was drawn. Line numbers are from commit `864fe14`. The findings
are in [the sweep](../../wiki/session-panel-sweep-2026-12.md), numbers 4, 7, 12 and 13, and in
[the live trial](../../wiki/session-panel-press-2026-12.md).

## Decisions

All settled. None is open.

1. **A file in the project root has no folder line.** Today `plan.md` shows `6 lines · plan.m`: a path without a slash
   gives `lastIndexOf` -1, and `slice(0, -1)` drops one letter (`preview.view.tsx:55`). Without a slash the line is
   `6 lines`.
2. **An agent's page has the mark of its row.** A done agent is `✓` in the list and `○` at the top of its page
   (`stateMark`, `agent-tree.ts:86`). `DESIGN.md` gives `✓` to a done agent and `○` to an idle one. The head of the page
   takes the mark and the tone of the agent's group.
3. **A clock that still runs shows whole seconds.** A working agent's time at the right edge comes from `duration`
   (`agent-texts.ts:26`), so it reads `12.9s` in a pane that is drawn every few seconds, and `164ms` right after the
   start. While the agent runs it reads `12s`, and `0s` under one second. A time that has ended keeps its tenths
   (`ran 35.6s`).
4. **`No agents yet.` goes** (`agents.view.tsx:36`). The list always holds the main conversation, so it is never empty.
5. **`Calls  2 calls` becomes `Calls  2`** (`shownText`, `agent-detail.view.tsx:357`). `3 of 8` stays.
6. **The Context heading on the main conversation's page loses its percent** (`metaLead`, `agent-detail.view.tsx:113`).
   The meter under the tabs says it. `48k of 367k` stays.
7. **Writes says only what it shows.** The part `5 reads hidden` of its first line goes (`writesSummary`,
   `writes.view.tsx:62`), and so does the note `recipes, example.com: reads only` (`:39`).
8. **The whole row presses.** In `UseRow` (`ui/components.tsx:143`) only the label is a Button, so in `R b.md  31s` the
   target is four columns wide. With a `press`, the Button holds the whole row: lead, mark, label, detail and meta. If
   pointing at such a row moves a letter of it (the engine marks a card under the pointer), make the mark, the label and
   the meta three Buttons with the same `onPress` and their own keys instead.
9. **The README says what a click does.** Line 100 says "Click the pane ... Then `1` to `6` switch tabs". In the trial a
   press on a tab left the keyboard in the prompt. Only a click on an empty part of the pane moves it. The sentence says
   so.
10. **The README has no moss bed.** Line 43 says the main conversation "naps on the moss bed". The picture draws none, and
    it naps on the grass. The sentence ends at "naps".

A patch release.

## Files you OWN

- `mods/session-panel/hooks/features/preview/preview.view.tsx` (the folder line), `hooks/features/agents/agent-tree.ts`,
  `agent-texts.ts`, `agents.view.tsx`, `agent-detail.view.tsx`, `hooks/features/network/writes.view.tsx`,
  `hooks/ui/components.tsx` (`UseRow` and `pressable` only), and the tests of each
- `README.md` (the two sentences), `plugin.json`

## Files you must NOT touch

- `hooks/pane/`, `hooks/features.tsx`, `hooks/features/terrarium/`, `DESIGN.md`. A change that needs a new rule in
  `DESIGN.md` is not a correction: leave it out and say so.

## What to do

1. A test for each of 1 to 8, written first and seen to fail: a preview of `plan.md` with no folder, a done agent's page
   starting with `✓`, a working agent at 12.9 s reading `12s` and at 164 ms reading `0s`, a list without the note, the
   two headings, the Writes view without the two texts, and a press on a file row's time opening the file.
2. The corrections, then the two README sentences.
3. Look at Files and Network in a private session and point at a row.

## Acceptance

- [ ] The tests of step 1 pass, and each failed before its correction.
- [ ] In the private session a press on a file row's age opens the file, and pointing at a row moves no letter of it. Say
      which of the two Button forms stands.
- [ ] `npm run check` exits 0 in `mods/` and at the root.

## Owner steps

- `/reload-plugins` in the sessions that are open.

## Outcome (2026-12-23)

Built in session-panel 1.6.1, the commit ending in `(brief 122)`. All ten corrections are in.

- **The whole row is one Button** (number 8). As in [121](121-a-press-on-an-agent-opens-it-in-claude.md), the engine keeps one
  column at its left for the bar, so a file's row begins one column further in than its folder. The captures with and without
  the pointer differ in that column alone.
- The tests of 1 to 8 were written first, and each failed before its correction. Then 14 lines were broken one at a time, and
  a test failed each time.
- With no folder and nothing else to say, the line under a file's name is left out. It would be an empty row.
- `‹ Back`, the state word and its colour on an agent's page are as they were: only the mark in the head changed.

**Older tests that changed on purpose,** because they held what this brief removes: the texts `1 read hidden` and
`gitlab.com: reads only` in the Writes test, the `62%` in the Context heading, and `No agents yet` in one test of the agents
and three of the app. Those four now look for the main conversation, or for the agent that has to be gone.

**The private session** (the one of 121): a press on the age of `list.md` opened it, with `2 lines` under its name and no
folder. The ended agent had `✓` in the list and on its page, and the main conversation's page read `Context  33k of 967k` and
`Calls  3`. Network had no call to look at. Its rows were whole Buttons before and did not change.

**The full gates** ran once for the briefs 133, 120, 121 and 122 together, after the last change. In
`mods/` it passed. At the root it failed while both ran at the same time, and passed when it ran again by itself. The test
that failed gives the builder's fence 3 seconds for one long line, and on the busy laptop it took 4.5. Alone it took 0.9. It
is in `hooks/`, which these briefs don't touch.
