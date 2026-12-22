# Task 99: A long build stops at a clean point

**Depends on:** 91 (the same agent file), 96 (the same hook).

**Builder:** Opus: it changes the builder's fence.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 from [a read of the session transcripts](../../wiki/transcript-review-2026-12-22.md), which says how each
number was counted. Line numbers are from that day.

## Context

The rule is to split a brief before it passes about 100 builder calls
(`skills/plan-split-dispatch/references/wave-mode-and-configuration.md`, 3b). It asks the controller to guess the length
before the build. Of 189 builder runs since 2026-12-07:

| Calls in the run | Runs | Tokens read again per call (median) | Share of all tokens read again |
|---|---:|---:|---:|
| under 50 | 111 | 55,000 | 12% |
| 50 to 99 | 40 | 102,000 | 19% |
| 100 to 149 | 19 | 182,000 | 25% |
| 150 or more | 19 | 185,000 | 44% |

One run in five passes 100 calls, and those runs read 69% of the tokens. 14 of the 38 had their context compacted on the
way. Six of the 189 were sent as a part or up to a named step. The builder can't see its own count, so it never stops.

## Decisions

All settled. None is open.

- **The builder's hook counts its calls and tells it,** at 90 and again at 130. It is a note, not a block: the hook exits
  0 and prints `hookSpecificOutput.additionalContext`. A test on 2.1.355 showed that a PreToolUse note reaches the model
  while the command runs as usual.
- **The note says:** how many calls so far; if only the closeout is left, go on; if more than the current step is left,
  finish the step, commit, write the hand-off note and report `part 1 of 2` with the steps that are left.
- **The builder may end a brief as a part by itself.** "A part of a brief" in the agent allows it only when the prompt says
  so. The stop rule already accepts a report that says "part N of M" without a closeout.
- **The count is kept beside the guard's other state,** in a file of its own per agent (`stateFile`, `agent-guard.mjs:543`).
  If it can't be read or written, the hook says nothing and the build goes on.
- **Only the `builder` mode counts.** One environment variable changes the two limits, for tests.
- **Rule 3b stays:** a brief that is clearly long is still split before it is sent.
- **It is a minor release.**

## Files you OWN

- `hooks/agent-guard.mjs`, `hooks/hooks.test.mjs`
- `agent-sources/brief-builder.md` ("A part of a brief", two lines at most)

## Files you must NOT touch

- The rules that block, in every mode. `skills/`

## What to do

1. Write the tests first: no note at call 89, one at 90, none at 91, one at 130; two agents counted apart; a state folder
   that can't be written; the other modes silent; a call that the fence blocks still blocks, with its own message.
2. Add the count, then the note, then the two lines in the agent.
3. Run the hook 200 times with one agent id and print the time for each call.

## Acceptance

- [ ] The tests of step 1 pass, and each fails when its line in the hook is taken out by hand.
- [ ] The count adds under 5 ms to a call. Quote the measurement.
- [ ] A live builder in a scratch repo, with the two limits set to 5 and 8 for the run, gets the note and ends with a part
      report and a clean tree. The session runs this; quote the note and the report's first lines.
- [ ] `npm run check` exits 0.

## Owner steps

- After the plugin update, `node scripts/install-agents.mjs` for the user-level copy.
