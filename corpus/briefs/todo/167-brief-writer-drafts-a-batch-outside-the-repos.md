# Task 167: `brief-writer` drafts a batch of briefs, outside the repos

**Depends on:** none

**Builder:** Opus. It changes an agent's rules and the guard that fences it, and the guard refuses with reasons that
other agents read.

**Before you start:** run `brief-board guide`, and read `agent-sources/brief-writer.md`, the `writer` rules in
`hooks/agent-guard.mjs` with their tests, and the section on a brief writer for batches in
[agents-2026-12.md](../../wiki/agents-2026-12.md).

Filed 2026-12-29 from that research. Line numbers are from that day.

## Context

`brief-writer` writes one brief, in one repo, under a number its caller gives, and its Write tool works only under
that repo's `corpus/`. In the week of 2026-12-22 it ran 10 times.

On three days of that week a backlog of open cards became briefs, 26 batches in all. The controller sent
general-purpose agents for them, because a batch asks for what `brief-writer` can't do. It covers several repos.
Builders work in those checkouts at the same time, so nothing may be written there. And no writer can take a number
while five others write beside it. So each writer wrote drafts without numbers into a folder outside every repo, and
the controller filed them afterwards.

The rules for those writers were a file the controller wrote for the day, and "read only everywhere" was a sentence
in it. A general-purpose agent has no guard.

## Decisions

All settled. None is open.

- **A second way to work, which the prompt asks for with the word "drafts".** The first way stays as it is.
- **In it the writer changes no repo.** It writes into one folder that the caller made and marked with an empty file
  named `.brief-writer-out`.
- **The guard's `writer` mode learns the marker.** Write and Edit work under the repo's `corpus/`, as today, or
  inside a folder that holds the marker and lies in no git checkout. The second half follows what the capturer's
  marker does (`CAPTURE_MARKER`, `hooks/agent-guard.mjs:1302`). A writer never makes the marker itself: the guard
  refuses a Write of that file name.
- **One drafts file a repo**, named `<repo>.md`. A draft is its header lines, then the brief's sections. A line of
  `=====` stands between two drafts. The header lines, each on one line:

  ```
  slug: kebab-case, at most 8 words, says the outcome
  title: the outcome as a sentence without a full stop
  dep: none | brief NN | {{slug-of-another-draft}} | {{repo:slug}}
  builder: Sonnet: why | Opus: why
  log: one clause for the repo's log, lower case, no full stop
  draw: no | yes
  todo: the slug of the todo card, only when this brief settles the whole card
  ```

  The sections are the template's: Context, Decisions, Files you OWN, Files you must NOT touch, What to do,
  Acceptance, and `## The drawing` when `draw` is yes. A draft has no number. It names another draft as `{{its-slug}}`.
- **One cards file**, `cards.md`, with a block for each todo card the batch touched: `card`, `state` (`promoted`,
  `done` or `open`), `briefs`, `repaired`, `stays`.
- **The seven rules hold in both ways.** In drafts, rule 3 changes its end: a choice of taste leaves that one brief
  out, and the question goes into the report. A change that a person would see gets `draw: yes` and says in
  `## The drawing` what to draw: each screen or state, the sizes, light and dark, and with which invented content.
- **What the caller gives in drafts:** the repos, read only. The source for each brief. The marked folder. What the
  owner decided. The standing rules of the day, if there are any.
- **The report in drafts** has 30 lines at most: a line a draft with its slug, one sentence, `draw` yes or no and a
  size of S, M or L. Then what was left out and why, each question for the owner, and what in the source today's
  code contradicts.
- **About 60 calls for a batch.** The agent says so, and no hook counts them.
- **No paid eval.** No skill's description changes. **A minor version.**

## Files you OWN

- `agent-sources/brief-writer.md`
- `hooks/agent-guard.mjs` and its test file, only the `writer` rules
- `README.md`, if its table says what the writer writes
- The places that carry the plugin's version, `docs/history.md`, `corpus/wiki/status.md`, `corpus/log.md`

## Files you must NOT touch

- The other agents, the guard's other modes, `skills/`, `mods/`, `evals/`

## What to do

1. The guard first, with its tests. A writer's Write inside a marked folder outside a checkout passes. One into a
   marked folder inside a checkout is refused. One of the marker file itself is refused. One under the repo's
   `corpus/` passes as before. Each refusal names what is allowed.
2. The agent's text: the second way, the two file formats and the report. Keep the first way's words as they are.
3. Measure the agent before and after and put both figures into the outcome.
4. The README, the version, the history and the pages.

## Acceptance

- The four cases of step 1 are tests, and each fails when its rule is taken out.
- A reader who has only the agent's text can write a drafts file with two briefs, of which the second depends on the
  first. The outcome holds that file as the builder wrote it by the text alone.
- The first way's rules, fence and report read as before.
- `npm run check` exits 0. Deploy step: none. Owner steps: update the plugin, then run the installer.
