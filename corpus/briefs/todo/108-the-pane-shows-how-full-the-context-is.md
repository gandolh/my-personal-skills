# Task 108: The pane shows how full the context is

**Depends on:** none.

**Builder:** Opus: a new feature that touches four others.

**Drawing:** [the approved pictures](../../../design/108-the-pane-shows-how-full-the-context-is/README.md). Compare the images
of step 4 with them, and say in the outcome where they must differ.

**Before you start:** run `brief-board guide`. Read `mods/session-panel/CLAUDE.md`, `docs/architecture.md` and `DESIGN.md`.

Filed 2026-12-22 from [the context-mode research](../../wiki/context-mode-2026-12.md), idea 1, on the owner's yes. The
facts about the engine were tried live that day on Claude Code 2.1.356, with a throwaway mod.

## Context

A long conversation is compacted without a warning. In 14 days 63 compactions hit the main sessions, all automatic. A
status line can show the token count, but not where the limit is, nor what takes the room.

What the engine tells a mod:

- `$.session.usage()` is free and gives `context.tokens`. **Its `percent` is of the model's whole window** (1,000,000), so
  it says 4% where the conversation is at 11% of what it gets. Don't use it.
- `$.session.usage({ breakdown: "summary" })` gives `autoCompactThreshold`, the count at which it compacts: 367,000 that
  day, of a window of 400,000. The window came from an `experiment`, so it can change: always read it. **The call took
  290 ms** the one time it was timed, so it can't run at every drawing or every measure.
- `promptCache.isWarm` says whether the next message can still use the cache.
- **Not known: whether `context.tokens` doubles after an answer that asked the advisor.** The usage in a transcript does,
  because it adds up two passes: 154,000, then 309,000, then 156,000.
- In a `tool.call` hook, `ran.text` is what Claude gets, not what the command printed: 2,260 characters for an output of
  38,000 that was cut to a preview.
- **`session.compact` never reached the mod** in two tries with `/compact`, though the conversation was compacted. Don't
  build on it. What does arrive is `session.measure`, with the next answer after the compaction.

## Decisions

All settled. None is open.

- **A row above `5h` and `Week`,** in the same shape: `Context`, a bar, the share, and the room left (`139k`). The share is
  `tokens / autoCompactThreshold`, so 100% is the moment it compacts. When automatic compaction is off, it is of
  `rawMaxTokens`. Colours as for the quota, from 75% and from 90%,
  through `writeTone(kit)`: VS Code doesn't know `warning` and draws `Week` at 78% in white today. The shared row mends that
  for the quota too.
- **No reading, no row.** Before the first answer nothing is drawn, not even a note.
- **A cold cache reads `cold`** in place of the room left, and the bar is drawn in `subtle`. The next message then has to
  write the whole conversation into the cache again.
- **Pressing it opens the main conversation's page** in the Agents tab, with `showAgent($, "main")`. There is no new tab.
  In the terminal the label is the chrome-less button. **Elsewhere the row has no button:** VS Code paints a plain one as a
  filled blue button, and a `›` at the end pushes the figures out of line with `5h` and `Week`. There the page opens from
  the Main conversation card in the Agents tab, as today.
- **That page gets two sections** above its latest calls:
  - `Context`, with the share and `228k of 367k`, then three rows: `Before the first message` (every `used` category but
    `messages`), `Results`, `The rest of the talk`.
  - `Largest results`: the five largest since the last compaction, each with its mark, its label, its size and its age.
- **A result's size is recorded** as `size?: number` on `UseRecord`, the length of `ran.text`. It is optional, because
  records from before an update have none. Tokens are the length divided by 2.4, measured in
  [brief 105](../done/105-trial-a-smaller-bash-output-ceiling-for-builders.md). They are an estimate, so they show rounded.
- **A compaction is seen by the fall:** `context.tokens` more than 10% below the reading before it. In 14 days of main
  sessions every fall that size was a compaction, and the smallest one was 24%. Results from before it leave the list.
  Until the next answer the row shows the old share, because nothing tells the mod sooner.
- **A reading over 1.8 times the one before it waits for the next one.** It is used when the next one is as high, and
  dropped when it isn't. So a doubled reading shows neither a false share nor a false compaction.
- **The slow call runs** at the first measure of a session, after a fall, and otherwise at a measure when its figures are
  over ten minutes old. They are kept in the state.
- **The meter row moves to `ui/components.tsx`,** because a feature may not use another one's view. The quota draws with it.
- **No setting.** It is one row.

## Files you OWN

- `mods/session-panel/hooks/features/fill/` (new: controller, service, repository, view, actions, tests)
- `hooks/features.tsx`, `hooks/ui/components.tsx`, `hooks/features/quota/quota.view.tsx`,
  `hooks/features/agents/agent-detail.view.tsx` and `agents.context.ts`, `hooks/features/capture/` (the size only),
  `types/index.d.ts`, each under `mods/session-panel/`
- The mod's `README.md`, `DESIGN.md`, `docs/architecture.md`, `screens/fixture.tsx`, and `plugin.json` (1.3.0)

## Files you must NOT touch

- The terrarium, `common/masking.ts`, the other tabs. Everything outside `mods/` but `corpus/`.

## What to do

1. Move the meter row, with the quota's tests unchanged and green.
2. Record the size. Then the service, tests first: the share against the threshold and not the window, no threshold, no
   reading, cold, a fall of 8% and of 12%, one doubled reading, a record without a size, five of seven results, `/clear`.
3. The row, then the page's two sections, then the docs. `LABEL_WIDTH` becomes 8 for `Context`; below 26 columns
   the bar goes, as now. Dim and coloured parts of a line are `Text` parts beside each other: a dim part inside a dim one
   gets too faint to read.
4. Run `node screens/shoot.mjs` and look at the images at 240, 320 and 420 px, dark and light.
5. Look at it in a private session: compare the tokens with `/context`, then run `/compact` and look again.

## Acceptance

- [ ] The tokens on the page are within 1% of what `/context` says at the same moment. Quote both.
- [ ] After `/compact` and one more answer the share falls, and no result from before it is listed.
- [ ] A test fails when the share is taken from `context.percent`, and one when the slow call runs at every measure.
- [ ] At rest the mod costs what 1.2.0 costs, measured after 80 quiet seconds. Quote both numbers.
- [ ] Every row stays on one line in the images. No text on the pane explains the row.
- [ ] `npm run check` exits 0 in `mods/` and at the root.

## Owner steps

- `/reload-plugins` in the sessions that are open.
