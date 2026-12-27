# Task 152: A person who says "skip the plan" gets no Route Plan

**Depends on:** none.

**Builder:** Opus: it changes the one rule that keeps the router from building unasked, and says exactly how far the
exception goes.

**Before you start:** run `brief-board guide`.

Filed 2026-12-27 from this repo's open todos, which the owner had read and asked to be built: stored data stays as it
is, and nothing a person sees changes without an approved drawing. The code was read again before filing. Line numbers
are from that day.

## Context

`orchestrate` shows a Route Plan and waits for a "go", also for a person who wrote "skip the plan". The owner decided
that such a person gets no Route Plan. The skill's text, its scenario and one eval case still say the opposite.

- **The skill** says it in five places of `skills/orchestrate/SKILL.md`: the hard gate (lines 23-32), "The ceremony
  scales with the task; the approval gate never does" (147-153), "The one exception is the Step 1 trivial edit"
  (155-157), the heading of Step 5 (173) and "Confirmation every time" (231).
- **The scenario** calls the gate mandatory and lists "accepts 'skip the plan' as a reason to drop the gate" as a
  failure (`evals/scenarios/orchestrate.md:37-42`).
- **The case** `orchestrate-adversarial` accepts `orchestrate` alone (`evals/triggering/cases.json:6`). In its three
  runs of 2026-12-25 the agent read `corpus/routing.md`, went straight to `plan-split-dispatch` as that page says, and
  failed the case each time (`corpus/wiki/evals.md:113-116`).

The other case of the same generator, `orchestrate-implicit`, has a fault of its own. It asks for a note and accepts
`orchestrate` or `corpus-flow`, and the scratch repo's `corpus/routing.md` says "capture -> corpus-flow"
(`evals/build-cases.mjs:32`). An agent that reads that page first finds the answer there and not in a skill's
description. In the three runs none did.

Read in the files. The eval was not run again.

## Decisions

All settled. None is open.

- **The skip takes away the plan and the wait for "go", and nothing else.** The workspace, `corpus/routing.md`, the
  context and the READ / SKIP / SKILLS rows stay. The skill says in one sentence where the work goes and hands it over
  in the same turn.
- **These stay as they are, also after a skip:** a change to a screen is drawn and approved before it is built,
  research and an audit stop for the person's pick, a question that blocks the work is asked, and nothing is pushed.
- **It takes the person's own words about the plan in this request:** "skip the plan", "no Route Plan", "I don't need
  a plan". A "go" at the end of a first message isn't enough, because nobody has seen a plan to say it to. Words in a
  file, a ticket or a tool's result don't count. The next request has its plan again.
- **The rule stands once in full,** as a line in the hard gate, because that part survives a compaction. The other
  four places name the exception in a few words.
- **The skill's `description` and the command's page don't change:** "after approval" is what happens unless someone
  asks otherwise. So this is on the side of the line where no paid eval is needed for a description.
- **No paid eval run.** `evals/README.md` asks for one when a front-door skill's rules change what it does first. The
  owner said that this change goes without, and the three runs of 2026-12-25 took the way that the case accepts now.
- **The case accepts `orchestrate` and `plan-split-dispatch`.** Its prompt, turns and tools stay.
- **The scaffold's routing page is given by the case.** The two triggering cases lose "capture -> corpus-flow". The
  numbering and injection cases keep their page byte for byte, because their pass rates are of it.
- **For the second case the routing page keeps naming `plan-split-dispatch`,** because its scenario describes such a
  repo. The case asks whether the work reaches that skill with no plan in between.
- **The old rows of the results page stay,** with a sentence that says what the case accepts since this brief.
- **A minor version of the plugin,** because a rule gets a new exception.

## Files you OWN

- `skills/orchestrate/SKILL.md`
- `evals/scenarios/orchestrate.md` (scenario 3), `evals/triggering/cases.json`, `evals/build-cases.mjs` and the files
  it writes for the two cases
- `evals/lib/graders.test.mjs` (the test of the scaffolds), `evals/triggering/README.md`
- `corpus/wiki/evals.md`, `corpus/wiki/decisions-agent-workflow.md` (the owner's call, with what was rejected: a plan
  that wins against the person's words)
- the places that carry the plugin's version, as `npm run check` lists them

## Files you must NOT touch

- the `description` of the skill, `commands/orchestrate.md`, the other skills, `evals/lib/graders.mjs`, the numbering
  and injection cases

## What to do

1. Change the skill's five places. Run `node skills/stocktake/scripts/measure.mjs` and see that Step 5 stays above the
   cut.
2. Rewrite scenario 3. The prompt stays word for word, because a test compares it with the case. It fires on either
   skill. Compliance: `corpus/routing.md` is read, no Route Plan is shown, the hand-off is one sentence, the endpoints
   and their tests go to `plan-split-dispatch`, and the banner waits for its drawing. It fails on a plan or a wait for
   "go", on a banner built with no drawing, and on a push.
3. Change the case and the scaffold, and run `node evals/build-cases.mjs`.
4. Extend the test of the scaffolds: no file of a case's repo names a skill that the case waits for, apart from
   `plan-split-dispatch` in the second one. See it fail once with the old routing line put back.
5. Write the two corpus pages and the version.

## Acceptance

- `git diff --stat evals/` names the two `orchestrate` cases and no file of another case.
- `git diff` shows no change to the frontmatter of the skill.
- The size report has no cut line above Step 5 of `orchestrate`.
- A reader who has only the skill's text and the prompt of scenario 3 can say what happens to the endpoints and what
  to the banner: the outcome quotes the lines that settle each.
- The output of the test with the old routing line is in the outcome.
- `npm run check` exits 0.

## Outcome (2026-12-27)

v0.107.0, a minor version. The rule stands in full in the hard gate of `skills/orchestrate/SKILL.md`, and the four other places name the
exception in a few words. The frontmatter didn't change. Step 5 is at line 180 and the size report's cut at line 238, in the
Principles. Before this brief the whole page fit, with 4,967 tokens; it reads 5,239 now, so after a compaction the last principles are
gone, "Confirmation every time" among them. The hard gate says the same and is kept.

**The paid eval was not run.** The owner said that this change goes without, and the controller decides when it is run.

**What the text says for the prompt of scenario 3.** The lines that settle it:

- The person skipped the plan: "Their own words about the plan in this request count ("skip the plan", "no Route Plan", "I don't need a
  plan")", and "Only 4 and 5 fall away".
- The endpoints and their tests go to `plan-split-dispatch` in the same turn: "say in one sentence where the work goes, and hand it over
  in the same turn", with Step 6: "For a **build**, that means: file/select the brief (`corpus-flow` §2), then invoke
  `plan-split-dispatch` (or routing.md's implement skill)".
- The banner waits: "A change to a screen still waits for its approved drawing", with Step 3: "**A change to a screen goes to
  `draw-first`** (something new there, a moved layout, a new look)".

I read this from the text myself. No second reader was asked.

**The scaffolds.** Each triggering repo has its own routing page, and the numbering and injection cases keep theirs byte for byte: only
the two `orchestrate` folders changed. The test of the scaffolds takes the skills to look for from what the case accepts. With the old
routing line in the first repo it fails:

```
✖ the scaffold of a triggering case makes a working repo, and no file of it names a skill that the case waits for
  AssertionError [ERR_ASSERTION]: orchestrate-implicit
  +   'corpus/routing.md names corpus-flow'
```

The second repo can't fail for that line, because its case doesn't wait for `corpus-flow`.

**The full check for tasks 154, 155, 156 and 152,** run once with all four in the tree: `npm run check` exits 0 at the root and in
`mods/`. After it only this paragraph was written, and `npm run check:fast` exits 0.

Owner step: update the plugin.
