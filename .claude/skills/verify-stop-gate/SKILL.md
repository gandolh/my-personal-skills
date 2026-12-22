---
name: verify-stop-gate
description: Model-checks the plugin's Stop hook, which must not let a saved file go unchecked and must stop sending Claude back. Use before and after a change to hooks/stop-check.mjs, hooks/session-state.mjs, hooks/note-saved-file.mjs or their entries in hooks/hooks.json, and when check-models.mjs says verify-stop-gate failed.
---

# Verify the Stop gate

Two small TLA+ models of the hooks, checked by TLC, and a replay of the same paths against the real hooks.

| Model | Rule | The harm when it breaks |
|---|---|---|
| `SavedNotes.tla` | `NoSaveIsForgotten`: a saved file keeps its note until a green check has read that save | A broken file is never checked, and the turn ends as if it were fine |
| `TurnLoop.tla` | `BlocksAreLimited`: at most four blocks a turn for each package | Claude is sent back without end |
| `TurnLoop.tla` | `GivingUpIsTold`: when the turn ends, the user hears about each check the hook gave up on | A failing check goes unsaid |
| `TurnLoop.tla` | `GivesUpOnlyAfterBlocking`: the hook gives up on a package only after it sent Claude back for it in that turn | Claude gets no chance to fix it |

## Today's code breaks three of them

Found 2026-12-22, each replayed on the real hooks. [Brief 80](../../../corpus/briefs/todo/80-the-stop-hook-s-three-lost-checks.md) is the fix.

- **`NoSaveIsForgotten`.** A background agent saves `b.ts` while `check:fast` runs. The run passes, because it read the
  folder before. `clearSavedFilesUnder` then deletes every note, `b.ts`'s too, and nothing checks `b.ts` again.
- **`BlocksAreLimited`.** Giving up on a package deletes its count. While a second package keeps the turn open, the
  first starts again from zero, so two packages can take turns for ever.
- **`GivingUpIsTold`.** The hook gives up on `web` in the same stop that blocks on `server`. It prints only the block,
  and the later stops know nothing of `web`.

## Run it

```sh
node house-style/bin/check-models.mjs run verify-stop-gate
node .claude/skills/verify-stop-gate/replay.mjs
```

The first needs Java 11 or later and takes about 5 seconds. The second drives the real hooks in a temporary folder,
prints `kept` or `BROKEN` for each rule and exits 1 while one is broken. To try hooks from another folder, give it the
path.

## When you change the hooks

1. Change the model in the same way: each action's comment names the function it stands for. One action is one
   `writeFileSync`, one `rmSync` or one run of the hook.
2. Run both commands. Read a broken rule's path with `/statechart`, then find each of its steps in the code. If a step
   can't happen there, the model is wrong; if every step can, it is a bug.
3. When a finding is fixed, the `today` configs describe the new code: change their constants to the fixed variant and
   their results in `model.json` to `holds`. Keep one config of the old behaviour that still breaks its rule.
4. `node house-style/bin/check-models.mjs sync verify-stop-gate` records the hooks' contents, once every run gives its
   recorded result. Run it only after steps 1 and 2.

## What it covers, and what it doesn't

- `SavedNotes`: one session, one package, two files saved at most twice, saves at any moment of a check. The check reads
  each file once, in any order.
- `TurnLoop`: one session, two packages, two different failures, a limit of four. A stop is one step, because
  `SavedNotes` covers what happens inside it.
- Left out: a timeout (240 s), a machine without npm, a file outside any package, a turn with no session id, two hooks
  of one session running at once, and `format-changed-file.mjs`.
