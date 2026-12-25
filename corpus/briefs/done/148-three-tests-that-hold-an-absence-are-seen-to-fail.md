# Task 148: Three tests that hold an absence are seen to fail

**Depends on:** none.

**Builder:** Sonnet: three controls in tests that exist.

**Before you start:** run `brief-board guide`.

Filed 2026-12-24 from this repo's open todos, which the owner had read and asked to be built: stored data stays as it
is, and nothing a person sees changes without an approved drawing. The code was read again before filing. Line numbers
are from that day.

## Context

Three tests of the Notes tab check that something does not show. Each would also pass if the thing it looks for could
never show in that test at all. The builder of brief 134 says that none of them was seen to fail.

- "notes: they never put the main conversation under Needs you"
  (`mods/session-panel/hooks/features/notes/notes.test.tsx:334`).
- "notes: the call isn't listed as a network call" (line 371 of the same file).
- "tabs: at 40 columns the row's last column chooses Notes, and at 60 a press past the last label nothing"
  (`mods/session-panel/hooks/pane/tab-strip.test.tsx:98`), and beside it "tab row: a roomy row ends with its last
  label, and past it nothing is pressed" (`mods/session-panel/hooks/pane/tab-places.test.ts:88`).

Read in the code, not run.

## Decisions

All settled. None is open.

- **The first two get a control in the same test,** after the check that is there: one open question, and then "Needs
  you" does show; one call to a tool of another server, and then it is listed. So the test proves that it can see what
  it says is missing.
- **The third needs none.** The same test presses column 42 and gets Notes, and column 43 and stays in Files. It is
  only seen to fail.
- **Each is seen to fail once in a scratch copy,** by the change that it guards against:
  1. notes counted with the questions, where `mainState` gets `countQuestions` (`agents.context.ts` in
     `mods/session-panel/hooks/features/agents/`);
  2. the exception for the mod's own tools taken out of `/^mcp__(?!session-panel__)/`
     (`mods/session-panel/hooks/features/capture/capture.controller.ts`);
  3. a gap after the last label of a roomy row (`roomyParts` in `mods/session-panel/hooks/pane/tab-places.ts`).
- **No version:** only tests change.

## Files you OWN

- `mods/session-panel/hooks/features/notes/notes.test.tsx` (those two tests)

## Files you must NOT touch

- everything that isn't a test, in the checkout

## What to do

1. Add the two controls and see them pass.
2. Make the three changes in a scratch copy, one at a time, and run the test each one should break.
3. If one still passes, mend that test, and say in the outcome why it couldn't fail.

## Acceptance

- The outcome note has, for each of the three changes, the name of the test that failed and its message.
- `git diff --stat` shows test files only.
- `npm run check` in `mods/` exits 0, and `npm run check` at the root exits 0.

## Outcome (2026-12-25)

The first two tests of `notes.test.tsx` have their controls: an open question, and then "Needs you" shows; a call to an
invented server, and then its row is listed and "No network calls yet." is gone. The second test needs an answer for that
call, so it has `answerTools(on)` at its start. All 39 tests of the file pass.

**Each change was made in a scratch copy, one at a time, and broke its test:**

1. Notes counted with the questions in `agents.context.ts`:
   ```
   (fail) notes: they never put the main conversation under Needs you
     Expected: not /Needs you/
     Received: "Needs you 1● Main conversation  2 open questionsNo quota reading yet."
   ```
2. `/^mcp__/` without the exception in `capture.controller.ts`:
   ```
   (fail) notes: the call isn't listed as a network call
     expect(received).toBeDefined()
     Received: undefined
   ```
   That is the line that was there before, "No network calls yet.". One more test of the file fails with it, because a
   recorded call needs a clock.
3. A gap of one column after the last label in `roomyParts` of `tab-places.ts`:
   ```
   (fail) tabs: at 40 columns the row's last column chooses Notes, and at 60 a press past the last label nothing
     Expected: "Files"
     Received: "✎ 1"
   (fail) tab row: a roomy row ends with its last label, and past it nothing is pressed
     Expected: ["notes", "", ""]
     Received: ["notes", "notes", ""]
   ```

None passed under its change, so no test had to be mended.

Only the test file changed, and no version. `npm run check` exits 0 in `mods/` and at the root.
