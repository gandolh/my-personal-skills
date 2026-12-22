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

## What it found

The hooks keep all four rules since plugin 0.98.1. Before that they broke three, each replayed on the real hooks
([brief 80](../../../corpus/briefs/done/80-the-stop-hook-s-three-lost-checks.md)). The configs with `old` in their name
describe that code and still break the rule, so they show that the model can see it.

- **`NoSaveIsForgotten`.** A green check removed every note there was, also the note of a file saved while it ran. Now
  it removes the notes that were there when it started. One note for each file is not enough
  (`SavedNotes.half-fix.cfg`): the same file saved again during the check would lose its second note.
- **`BlocksAreLimited`.** Giving up on a package deleted its count, so two failing packages could take turns without
  end. Now only a turn's first stop deletes counts. Never deleting them is wrong too (`TurnLoop.half-fix.cfg`): in a
  later turn the hook would give up before it had blocked once.
- **`GivingUpIsTold`.** A stop that gave up on one package and blocked on another printed only the block. Now the
  message waits in the package's stop state until the turn ends.

## Run it

```sh
node house-style/bin/check-models.mjs run verify-stop-gate
node .claude/skills/verify-stop-gate/replay.mjs
```

The first needs Java 11 or later and takes about 5 seconds. The second drives the real hooks in a temporary folder,
prints `kept` or `BROKEN` for each rule and exits 1 when one is broken. To try hooks from another folder, give it the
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
- Left out: a package inside another package (`hooks/hooks.test.mjs` has that one), a timeout (240 s), a machine without
  npm, a file outside any package, a turn with no session id, two hooks of one session running at once, Claude Code's own
  limit of eight blocks in a row without a tool call, and `format-saved-file.mjs`.
