# State machines: when to model one, and how it stays true

How a repo of the estate verifies the code that holds state, and charts its user flows. The method is in two vendored
skills, `create-formal-verification-skill` and `statechart`. This page holds only what the estate adds. An agent reads
their `SKILL.md` from the plugin; the owner starts them by name (`/personal-skills:statechart`).

## Which code qualifies

Model a subsystem when all three hold:

1. **Two things can interleave.** Two tabs or devices, a request and a timer, a retry and its first try, a background
   job and a delete, a save during a check, a restart in the middle.
2. **A wrong state costs the user something that lasts:** money, their writing, a message sent twice or never, access
   they should not have.
3. **The tests run it in one order.**

A reducer with one actor, a loading flag and a status only one person sets do not qualify. Write a test. A question
about every input (a parser, a rounding rule) goes to generated inputs, not to a model.

## The rules

1. **One skill per subsystem,** in `.claude/skills/verify-<subsystem>/`: `SKILL.md`, one `.tla` file per model, its
   configs, `model.json` and a replay. A second property of the same code goes in the same skill.
2. **Read the code before you write the model,** and give each action the name of its function. A step is what nothing
   can interrupt: the code between two `await`s, one SQL statement or one transaction, one file write, one render.
3. **`<Model>.today.cfg` describes the code as it is.** Each model has one, and at least one config that breaks a rule.
   A finding keeps the first (`"Queue.today.cfg": "NoJobIsLost"`). Without a finding, add a broken variant
   (`Queue.no-lock.cfg`).
4. **Model the fix you would propose too.** In this library's own pilot the first fix for the Stop hook broke another
   rule, and the model said so before any code changed.
5. **Replay each path on the real code** before you call it a bug: a test with the same steps in the same order, beside
   the repo's other tests, or a script in the skill's folder when the code is not a module. Mark a test that shows a bug
   as expected to fail (`test.fails` in Vitest, `{ expectFailure: true }` in `node:test`): the gate stays green now and
   goes red on the day the fix lands (Jest: `test.failing`). A path nobody replayed is a suspicion, and the hand-back
   says so.
6. **A finding is reported, not fixed.** It gets its own brief with the path, the harm and the modelled fix. The brief
   that wrote the model changes no product code, and never weakens the rule. In a public repo, a finding about who gets
   access is told to the owner only: its model, replay and brief are committed together with the fix.
7. **`check-models.mjs` keeps it true.** Never write `confirmed` by hand.

```json
{
  "covers": ["server/src/features/queue/queue.ts"],
  "runs": { "Queue.today.cfg": "holds", "Queue.no-lock.cfg": "NoJobIsLost" }
}
```

`covers` lists the files with a modelled step, no more: each change to one asks for another look. The folder is committed:
a repo that ignores `.claude/skills/` changes that line to `.claude/skills/*` and adds `!.claude/skills/verify-*/`
under it (git never looks inside a folder it ignores, so the second line alone does nothing).

| Command (`node vendor/house-style/bin/check-models.mjs …`) | What it does |
|---|---|
| no argument, in `check:conventions` | Fails when a covered file or the model changed since it was confirmed, and prints the `git diff` to read. No Java, under a second |
| `run [<skill>]` | Runs each config with TLC and compares the result with the recorded one. Java 11 or later; downloads TLC once, by checksum |
| `sync <skill>` | Runs them, then records the covered files' contents. Only after someone read the diff |

It records file contents instead of the commit the vendored skill asks for, because a squash drops the commit. For
TLC in `/statechart` without mise, point `TLA2TOOLS` at the jar in `node_modules/.cache/house-style/`.

## User flows

`docs/user-flows.md` holds the three to five flows the app exists for, one Mermaid chart each, drawn with
`/statechart`: 20 arrows or fewer, in the words on the screen, with the commit it was read from. Say under each chart
what it leaves out. Chart the failures too: offline, refused, expired. The specs stay in a scratch folder. A flow whose
subsystem has a verify skill links to it.
