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

## Outcome (2026-12-29)

Built, v0.110.0, in the commit that ends in `(brief 167)`.

**The guard.** `writerWriteRule` in `hooks/agent-guard.mjs` takes the place of `corpusWriteRule`. It follows links to
where a file lands. Inside a checkout only `corpus/` passes, as before, marker or not. Outside every checkout a file
passes when a folder above it holds `.brief-writer-out`. A Write or Edit of the marker itself is refused everywhere,
under `corpus/` too. Each refusal opens or ends with the two places that are allowed. The guard can't tell which way a
writer works in, so in drafts it still lets one write under a repo's `corpus/`. The agent's text forbids that.

**The tests.** One new test in `hooks/hooks.test.mjs` failed first, on the Write into the marked folder. The old test of
the writer is unchanged. In a copy, six rules were taken out one at a time, and each made a test fail: the marker's
lookup, the checkout rule, the marker's own name, `corpus/`, the refusal beside the marked folder, and following links.

**The agent's text.** A section at the end, "Drafts: a batch, outside the repos", and one paragraph at the top that
points to it. No line of the first way changed. The agent's description got one sentence, since a caller that doesn't
read of "drafts" there can't ask for it.

| `agent-sources/brief-writer.md` | Before | After |
|---|---|---|
| Lines | 52 | 99 |
| Characters | 3,970 | 7,622 |
| Tokens, at 2.7 characters each | 1,470 | 2,823 |
| Characters of the description | 542 | 741 |

**Said in the agent and not in the decisions above:** a line of `=====` between two blocks of `cards.md`, what
`repaired` and `stays` hold, `repo:slug` for a card when the batch covers several repos, and "(new)" behind the path of
a file that doesn't exist yet, which task 168 asks for.

**A drafts file, written by the text alone,** for an invented repo called almanac:

````markdown
slug: the-count-survives-a-restart
title: The count of the day survives a restart
dep: none
builder: Sonnet: one write moves, and one test.
log: a restart no longer sets the count of the day to 0
draw: no
todo: the-count-is-lost
## Context

The app counts the day's entries in memory, so a restart sets the count to 0.

From the todo `the-count-is-lost`. `src/count.js:14` adds to the count in memory, and `src/count.js:22` writes it to the file only when the server stops cleanly.

## Decisions

- **The count is written after every entry,** to the file that `src/count.js:9` reads at the start, because a crash gives no warning.

## Files you OWN

- `src/count.js`, `test/count.test.js` (new)

## Files you must NOT touch

- `src/page.js`: {{the-page-says-when-it-last-counted}} changes it.

## What to do

1. Write a test that adds two entries, kills the process and starts it again. See it answer 0.
2. Move the write from the stop to the entry.

## Acceptance

- After a kill and a new start the count is 2.
- `test/server.test.js` passes unchanged.
- `npm run check` exits 0. Deploy step: the server, the owner's.
=====
slug: the-page-says-when-it-last-counted
title: The page says when it last counted
dep: {{the-count-survives-a-restart}}
builder: Sonnet: one line on one page, to an approved drawing.
log: the page shows the time of the last entry under the count
draw: yes
## Context

The page shows the count and not how old it is, so an old count looks like today's.

From the todo `the-count-looks-old`. `src/page.js:31` prints the count alone. After {{the-count-survives-a-restart}} the file is written with every entry, so its time is the time of the last one.

## Decisions

- **The time comes from the file's own change time,** because a second stored value could disagree with the first.

## Files you OWN

- `src/page.js`, `test/page.test.js`

## Files you must NOT touch

- `src/count.js`

## What to do

1. Write the test: a file changed at 08:15 gives a page with 08:15 on it.
2. Print the time under the count, as the drawing shows.

## Acceptance

- A screenshot of the page at 390x844 matches the drawing.
- `npm run check` exits 0. Deploy step: the server, the owner's.

## The drawing

- The page with a count of 12 and the last entry at 08:15.
- The page with a count of 0 and no entry yet.
- Each at 1280x800 and 390x844, light and dark, beside the page of today. The entries are an invented garden's: "tomatoes watered", "bean poles up".
````

Its `cards.md`:

```
card: the-count-is-lost
state: promoted
briefs: the-count-survives-a-restart
repaired: none
stays: none
=====
card: the-count-looks-old
state: open
briefs: the-page-says-when-it-last-counted
repaired: the count has its own heading
stays: a chart of the week, which waits for a second week of counts
```

The filing script of `improve` read that drafts file as it is, in a scratch repo. It filed two briefs, put the first
one's number into the second, and sent the second to `blocked/` for its drawing.

**Acceptance.** The four cases are tests, and each fails without its rule. The drafts file is above. The first way was
read against the diff, and its old test passes unchanged. `npm run check` exits 0. No real writer ran in drafts, and no
paid eval.

Deploy step: none. Owner steps: `claude plugin update personal-skills@personal-skills-marketplace`, a restart of Claude
Code, then `node scripts/install-agents.mjs`.
