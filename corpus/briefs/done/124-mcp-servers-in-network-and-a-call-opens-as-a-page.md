# Task 124: MCP servers stand in Network, and a call opens as a page

**Drawing:** [the approved pictures](../../../design/123-the-session-pane-tabs-pages-and-terrarium/README.md), approved
2026-12-23: `network.webp` and `call.webp`. A picture shows the pane after all ten briefs, and this brief builds its own
part. Where a number here and the drawing differ, the drawing wins.

**Depends on:** 123 (both change `TABS` in `hooks/features.tsx`).

**Builder:** Opus, on the owner's word of 2026-12-23 for this batch.

**Before you start:** run `brief-board guide`. Read `mods/session-panel/CLAUDE.md`, `docs/architecture.md`, `DESIGN.md`
and [the sweep](../../wiki/session-panel-sweep-2026-12.md), findings 5, 8 and 9.

Filed 2026-12-23 on the owner's words: "Could you reorganize the tabs logic, it's sometimes hard to click and i don't like
that it breaks on two lines", and for the mod as a whole "keep the mod simple, easy to use". Line numbers are from commit
`864fe14`.

## Context

**MCP is a tab for one list.** It names the connected servers, and puts the ones that failed behind a fold,
`▸ Not connected  1` (`offSection`, `mcp.view.tsx:65`). The row that needs a look is the hidden one. A server that was
used is already a group in Network (`▾ recipes  MCP · 1 · 23s`).

**Diff is a third view beside Activity and Writes** (`NETWORK_VIEWS`, `network.actions.ts:6`). A press on a call's row
chooses it (`openDiff`, `:22`), and from then on the Network tab opens on Diff, also when there is nothing to compare
(`Nothing to diff yet. It takes two answers from one endpoint.`). Its buttons `newer pair` and `older pair` step through
other endpoints, not through this call's answers (`stepPair`, `:41`), `newer pair` does nothing at the newest one, and
`show raw` becomes `show fields`, which is longer and moves to a second row.

## Decisions

All settled. None is open.

**The MCP servers**

- **A section at the end of Activity,** titled `MCP servers` with the number of servers, folded until it is pressed. It is
  not in Writes.
- **A server that failed or needs a sign-in stands under the heading while it is folded,** with its word (`failed`,
  `sign in`) at the right edge.
- **Open, the order is:** failed, sign in, connected (the most used first, with `×n`), connecting, off.
- **No server, no section.** The note `No MCP servers.` goes, and so do `None connected.` and the group
  `Not connected`.
- **With no call yet** the tab shows `No network calls yet.` and then the section.
- **`mcp` leaves `TABS`.** Its folder stays a feature of its own: `hooks/features.tsx` asks it for the section and hands
  that to `drawNetwork` as its last part, so `network/` imports nothing from `mcp/`.

**A call's page**

- **A press on a call's row opens its page in place of the list,** from Activity and from Writes. The first row is
  `‹ Back`, key `b`. It shows the view the press came from.
- **The head:** the call's name, bold. Then its host and folder, dim. Then the two times and sizes, dim
  (`16:01:52 → 16:01:54 · 108 B → 123 B`). A call with one answer has one time and one size.
- **One button, `Raw`,** key `r`, which reads `Fields` while the raw text shows. The buttons `newer pair` and
  `older pair` go, in the terminal and elsewhere, and so does the pair picker (`Select`) of the other surfaces.
- **Under it:** what changed between the last two answers, as today. With one answer, that answer. With none kept, the
  note `No answer kept.`
- **`Writes between the two`** is a heading with its rows, and shows only when there is one. The sentence
  `No writes to this between the two calls.` goes.
- **Diff leaves `NETWORK_VIEWS`,** with its key `d`. The stored network view is `activity` or `writes`, and an endpoint
  that is not empty means its page is open. The atom's `shape` tag changes.
- **`/http` opens Network on its list.**
- **A minor release.**

## Files you OWN

- `mods/session-panel/hooks/features.tsx` (`TABS`, `drawTab`)
- `hooks/features/network/` (all of it, with its tests), `hooks/features/mcp/` (all of it, with its tests),
  `types/index.d.ts` (`NetworkViewName`)
- `README.md` and `DESIGN.md` where they describe the MCP tab, the Diff view and the pair picker, `plugin.json`

## Files you must NOT touch

- `hooks/pane/`, `hooks/ui/components.tsx`, `hooks/features/capture/` (what is recorded stays as it is).

## What to do

1. Tests first, for the servers: the section is absent with no server; folded, it shows a failed server and one that
   needs a sign-in, and no connected one; open, the order above; Writes has no section; the tabs are four (Agents, Files,
   Network, Questions).
2. Tests for the page: a press on a row in Activity draws the page and `‹ Back` draws Activity; the same from Writes; a
   call with two answers shows its changes; with one, the answer; with none, the note; `Raw` and `Fields`; the writes
   between show only when there are some; another tab and back shows the page again.
3. The code, then the documents.
4. Look at it in a private session at 44 columns, with one MCP server that fails to start.

## Acceptance

- [x] The tests of steps 1 and 2 pass.
- [x] In the private session the failed server shows in Network without a press. Quote the two rows.
- [x] A press on a call and `‹ Back` end on the list the press came from.
- [x] The builder's captures stand beside the drawing. Where they differ, the outcome says where and why.
- [x] `npm run check` exits 0 in `mods/` and at the root.

## Owner steps

- `/reload-plugins` in the sessions that are open.

## Outcome (2026-12-23)

Built in session-panel 1.8.0, the commit ending in `(brief 124)`. The pane has four tabs. The MCP servers end the list of
Activity, and a call opens as a page.

- Of the 44 tests in `network.test.tsx` and `mcp.test.tsx`, 20 failed on the code of before: all those about the page and the servers. Then
  25 lines were broken one at a time. Two breaks passed at first: Raw showing the older answer, and `/clear` leaving a page
  open. Both joined a test, and now a test fails for each of the 25.
- **The code of the pair buttons, the pair picker and the counts line is gone.** The counts (`1 changed · 2 added`) are not in
  the drawing. `body-diff.ts` still counts them, because a test of `capture/` reads them.
- **Two equal answers say `No change.`** Without the counts line the page would be empty there.
- **With one answer there is no `Raw`.** That answer already shows whole, so the button would do nothing.
- A page opens on what changed, also when `Raw` was left on for the call before.
- `Cut at 64 KB.` and `Only the first 2,000 differing lines.` stand under the changes, where a narrow pane doesn't cut them.

**Other surfaces.** They reached a comparison through the Diff view and its picker only, because a row there is not a button:
VS Code would fill it. With both gone nobody could open a page. A call's row there now ends in the dim `›` of an agent's card.
`node screens/shoot.mjs` passes for its 15 screens at 240, 320 and 420 px.

**The private session,** Haiku 5.5 on Claude Code 2.1.357, one prompt, two MCP servers of which one has no program to start.
The two rows, with nothing pressed:

```
▸ MCP servers  3
✗ grocery-prices                    failed
```

| Done | Seen |
| --- | --- |
| a press on `MCP servers` | `✗ grocery-prices`, `● recipes ×1`, then a server this account has |
| a press on the age of `GET /api/v1/recipes/42` | its page: two times, two sizes, three changes, one write between |
| `Raw`, then Files and Network again | the last answer whole, `Fields` on the button, the same after the change of tab |
| `‹ Back` | Activity |
| Writes, a press on the `POST`, `‹ Back` | the page of the `GET` that it changed, then Writes |
| 1.7.0 with its Diff and then its MCP tab open, then this version and `/reload-plugins` | Agents, and in Network the list of Activity |

**Against the drawing.** `network.webp` and `call.webp` match row for row, with their colours. Two rows of Network changed for
it. A call's row reaches the right edge, where it stopped two columns short. A write between the two answers has no folder
after its name. What still differs is of later briefs: one row of tabs with no numbers (125) and the flower (126).

**Older tests that changed on purpose,** because they pressed what this brief removes: the tests of the pair buttons and of the
64 pairs in the picker are gone. Those in `network/`, `capture/` and `tests/` that opened the Diff view press the call's row.
Two tests that went through every tab go to Network in place of MCP. The tests in `capture/` check more than before: every
page of the list, in place of the one that Diff opened.

**The full gates,** for 123 and 124 together, after the last change: `npm run check` ended
with 0 in `mods/` (36 test files), and then with 0 at the root.
