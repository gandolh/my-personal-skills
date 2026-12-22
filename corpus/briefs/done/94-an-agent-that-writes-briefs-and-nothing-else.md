# Task 94: An agent that writes briefs and nothing else

**Depends on:** 84 and 85 (the same hook file).

**Builder:** Opus: a new mode in the hook that fences agents.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 from [a read of the session transcripts](../../wiki/transcript-review-2026-12-22.md), which says how each
number was counted. Line numbers are from that day.

## Context

When many briefs are written at once, agents write them. 28 runs since 2026-11-13 did, 24 of them in December, with
the longest prompts of any job (4,900 characters on average) and three separate rule files. The template is in
`corpus-flow`, and each of those files repeats it with small differences.

## Decisions

All settled. None is open.

- **`agent-sources/brief-writer.md`,** on Sonnet, with Read, Write, Edit, Grep, Glob, Bash and Skill. The caller may send
  it on Opus for briefs that carry design choices.
- **A `writer` mode in the guard:** Write and Edit only on files under a `corpus/` folder of a git checkout. Bash follows
  the capturer's rules, so no git command that changes the checkout, and only the board's reading commands.
- **It loads `corpus-flow` for the template.** The agent file holds only what the template doesn't say:
  - open every file it cites and copy the line number from that read;
  - make each technical choice, with its reason. A choice of taste stops the brief: report the question, write nothing;
  - at least one acceptance line that the builder can't meet with a test it wrote itself;
  - name the brief it depends on when both change one file;
  - no machine path, account name, domain or mail address in the text.
- **The caller gives the numbers.** Two writers in one repo would both take the next one.
- **The caller does the index, the log, the board and the commit,** after reading the briefs.

## Files you OWN

- `agent-sources/brief-writer.md`, `hooks/agent-guard.mjs` (the new mode), `hooks/hooks.test.mjs`
- `scripts/install-agents.mjs`, `scripts/install-agents.test.mjs`, `README.md` (the agents table)

## Files you must NOT touch

- `skills/corpus-flow/`, the other modes of the hook

## What to do

1. Write the mode's tests first: a file in `corpus/`, one outside, a path with `..` out of it, a link in `corpus/` that
   leads out, a redirect in Bash, `git add`, `brief-board create`.
2. Add the mode and the agent.
3. Have it write one brief from an open todo of this repo, in a scratch copy.

## Acceptance

- [x] Only the first of those tests passes the hook.
- [x] Every `file:line` in the trial brief shows what the brief says it does. List them in the outcome note.
- [ ] `npm run check` exits 0.

## Owner steps

- After the plugin update, `node scripts/install-agents.mjs`.

## Outcome (2026-12-22)

- `agent-sources/brief-writer.md` and the guard's `writer` mode. Write and Edit pass only for a file that really lands
  under the `corpus/` folder at the top of a git checkout: a link that leads out, a dangling link and any path with `..`
  are stopped. Bash follows the capturer's rules, and also stops a redirect into a file and the programs that change
  files (`cp`, `mv`, `tee`, `rm`, `sed -i` and the like), because the hook can't tell where those write.
- **The trial.** One run on Sonnet, in a scratch copy, from the todo on wiki pages older than their code (brief 49 and its
  mentions were taken out of the copy first, so the todo read as open). It took 19 tool calls and about 112,000 tokens,
  wrote one file, `106-…md`, and gave a brief with ten settled choices and an acceptance line that needs a real run.
  Every line it cites was opened again and shows what the brief says:
  `query-ingest-lint.md:52` stale claims, `query-ingest-lint.md:42` the §7 heading, `corpus/lint.sh:75` the link
  pattern, `corpus-flow/SKILL.md:42` the two frontmatter keys, `evals/README.md:38` when to run, `bootstrap.md:35` the
  `lint.sh` bullet, `ATTRIBUTION.md:296` Influences.
- The trial changed one line of the agent: it asked for a `corpus/CLAUDE.md`, which this repo doesn't have.
- **Not done:** the trial ran as a general agent with this file as its instructions, since a running session doesn't pick
  up a new user-level agent. So the hook was not in the loop there; the tests run the installed copy's own hook command
  instead (a write in `corpus/` exits 0, one in `src/` exits 2).
