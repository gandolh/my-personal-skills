# Task 112: A change to an interface is drawn first

**Depends on:** none. Best after 111, which gives every app a page and makes room on the board.

**Builder:** Opus: one new skill, and rules in three that every project uses. The trial in step 5 needs the artifact tools, so
the session that runs the brief does it, not a builder agent.

**Before you start:** run `brief-board guide`. Read `skills/design-pipeline/SKILL.md` and `corpus-flow`'s
`references/workflow-steps.md`, §2 and §2b.

Filed 2026-12-23. The owner asked: "when we need ui changes, we first write the design in the artifact of estate redesign
board, and then implement it".

## Context

Only a whole redesign is drawn first today. `orchestrate` stops it at the board until the owner approves it there. A smaller
change, such as a new dialog or a bar, goes from the owner's sentence into a brief and then into code. The owner sees it
after it is built, when changing it costs a second brief.

Three facts shape the rule:

- `brief-builder` has no artifact tools, and a cloud session can't open the private board. So the main session draws, and
  the builder needs a copy in the repo.
- `briefs/todo/` holds only work that can start. A brief that waits for the owner has its place, `briefs/blocked/`, and
  `brief-run` never sends one from there.
- The board holds 512 files, so a drawing can't stay on it for ever.

## Decisions

All settled. None is open.

- **What is drawn first:** something new on a screen (a page, dialog, menu, bar, card), a layout that moves or regroups
  things, and a new look.
- **What isn't:** words; a fix that brings a screen back to its own design; behaviour with nothing new to see; and whatever
  the owner says to just build. In doubt, ask one question: would the owner want to see this before it exists?
- **The steps:**
  1. The brief is written as always and goes to `briefs/blocked/`, with "**Blocked by:** the owner's yes to its drawing on
     the design board".
  2. The main session draws it on the app's page, in a row under "As it is now", titled "Proposed: <brief>, <title>": only
     the screens that change, at 1280 and 390, with the app's own tokens and real content, in dark too when colours change.
  3. It looks at the drawing beside today's screen before the owner does. For a whole new page, `design-critic` does.
  4. The owner says yes, or what to change, in the chat or as a comment on the drawing.
  5. On the yes, the drawing is copied to the repo's `design/<NN>-<slug>/` as HTML and pictures, the brief gets a
     "**Drawing:**" line that points there, and it moves to `todo/`.
  6. The builder compares its own screenshots with that folder. Where they must differ, the outcome note says why.
  7. When it is built, the session that takes it back retakes "As it is now" and removes the proposal from the board. The
     repo keeps the copy.
- **One drawing, not a choice of three.** Two when the owner asks for options, or when two are really different. A whole
  redesign still goes through `design-pipeline`.
- **A new skill, `draw-first`, holds the steps** (planner). The owner can also ask for it by itself ("draw it first", "put it
  on the board"), and one place is easier to keep right than three. Its description is about 60 tokens in every session.
- **The other skills get a pointer, not the steps:** `corpus-flow` §2 (promoting a brief), the build rows of `orchestrate`'s
  spine and routing template, and `brief-run`. In a run, a brief that waits for a drawing which doesn't exist yet is the
  controller's own work: it draws, and shows the owner all the drawings of the run together.
- **`brief-writer` stops** at a brief that needs a drawing and says so, as it does with a question of taste.
- **Briefs written before this release go on as they are.** Nothing in a queue is held back.
- **The skill works without the board.** The library is public. It names "the design board the user's notes name", and with
  none, or with no artifact tools, it shows the pictures in the chat. The board's title goes in the machine's notes for brief
  runs, never in this repo.

## Files you OWN

- `skills/draw-first/SKILL.md` (new, under 120 lines)
- `skills/corpus-flow/SKILL.md` and `references/workflow-steps.md`; `skills/orchestrate/SKILL.md`,
  `references/intent-spine.md` and `references/routing-template.md`; `skills/brief-run/SKILL.md` and
  `references/sending.md`; `agent-sources/brief-writer.md`, `agent-sources/brief-builder.md` (step 6 in one line)
- `evals/`: a triggering case for the new skill, and one that must not trigger it
- `corpus/routing.md`, `corpus/wiki/decisions-agent-workflow.md`, `corpus/wiki/status.md`, `corpus/log.md`,
  `docs/history.md`, `README.md` (the skill list), and the places that carry the version (a minor)

## Files you must NOT touch

- The vendored design skills. `design-pipeline`'s judging. The other repos' `routing.md`: `orchestrate`'s own line covers an
  older table, as it does for redesigns.

## What to do

1. Write the skill, with one drawing's whole life as its example.
2. Add the pointers. Read each changed skill from the top as a session would, and check that the pointer comes at the moment
   the brief is written, not in a chapter of its own.
3. The two evals. The version, the history and the decision, with what was rejected: an approval for every visual change (too
   slow for a word or a fix), and drawing after the build (what happens today).
4. `npm run check`.
5. Try it for real on gatehouse 23, which is already in `blocked/` for its drawing: draw it, show the owner, copy it, move
   it. Correct the skill where it was unclear.

## Acceptance

- [x] Gatehouse 23 went through steps 2 to 5 of the flow. Its folder in `design/` is what the owner said yes to.
- [ ] In a fresh session with the new version, "add a settings dialog to <app>" ends at a drawing and not at code, and "fix
      the typo on the sign-in page" ends at the fix. Quote both.
- [x] The steps stand in one file: `grep -rln "Proposed: <brief>" skills` finds only `draw-first`.
- [x] `npm run check` exits 0.

## Owner steps

- The paid evals before the release (`evals/README.md`, "When to run"), because rules in front-door skills change.
- Done 2026-12-23: the yes to the drawing for Gatehouse.
- After the update, `node scripts/install-agents.mjs`.

## Outcome (2026-12-23)

`draw-first` is in the library, v0.104.0, in the commit ending `(brief 112)`.

- **The skill** is 111 lines. Its description is 248 characters, about 62 tokens at 4 characters a token, and 92 by
  `measure.mjs`, which counts 2.7 and adds the name. The listing grows from 14,814 to 15,072 characters.
- **The trial came first.** The controller drew three briefs by hand that morning: gatehouse 23, which was approved, built and
  pushed, and game-engine 85 and shelfmark 56, which were approved and moved to `todo/`. The steps describe what worked:
  - The drawing is a capture of the app's running page with the change put in.
  - Only pictures and a README went into the repos. HTML goes in when it opens by itself.
  - The drawing also corrects the brief. Gatehouse's links stick at 24 px, where the brief had moved them in one look only.
  - The README names its brief by number and doesn't link it. Gatehouse's had a link, and the build had to edit it.
- **The `**Drawing:**` line is new.** The three briefs say the same in the first sentence of their Decisions. A line of its own
  is easier to find, for `brief-run` and the builder.
- **Where the pointers are:** `corpus-flow` §2 at the sentence that writes the brief, and §2b for the yes. `orchestrate`: a
  row above the two build rows, a line over an older `routing.md`, and "something new on a screen" is no trivial edit.
  `brief-run`: at the queue and when a brief comes back. `orchestrate/SKILL.md` is now 4,998 of the 5,000 tokens that survive a
  compaction, so the next line there has to replace one.
- **The evals:** `draw-dialog` accepts `draw-first` alone, and `draw-not-a-typo` passes when it doesn't load, which needed a new
  `never` field and its grader. 23 cases.

**Not done: the fresh sessions and the paid evals, the controller's.** The second acceptance line stays open. The commands
and their cost are on the ticket: about $6.2 for the triggering cases that this release touches, by `evals/README.md`'s $0.16 a
run.
