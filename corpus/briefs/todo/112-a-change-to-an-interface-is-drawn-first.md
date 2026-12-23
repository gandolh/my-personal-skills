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

- [ ] Gatehouse 23 went through steps 2 to 5 of the flow. Its folder in `design/` is what the owner said yes to.
- [ ] In a fresh session with the new version, "add a settings dialog to <app>" ends at a drawing and not at code, and "fix
      the typo on the sign-in page" ends at the fix. Quote both.
- [ ] The steps stand in one file: `grep -rln "Proposed: <brief>" skills` finds only `draw-first`.
- [ ] `npm run check` exits 0.

## Owner steps

- The paid evals before the release (`evals/README.md`, "When to run"), because rules in front-door skills change.
- Say yes or no to the drawing for Gatehouse.
- After the update, `node scripts/install-agents.mjs`.
