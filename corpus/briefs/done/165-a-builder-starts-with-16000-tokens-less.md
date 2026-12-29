# Task 165: A builder starts with 16,000 tokens less, and its edit scripts check their match

**Depends on:** none

**Builder:** Opus. It changes what every builder knows at its start, and the installer that writes the agent.

**Before you start:** run `brief-board guide`, and read `agent-sources/brief-builder.md`, `scripts/install-agents.mjs`
with its test, and the two sections of [the transcript review of
2026-12-29](../../wiki/transcript-review-2026-12-29.md) on what a builder carries and on edits by script.

Filed 2026-12-29 from that review. Line numbers are from that day.

## Context

A builder's first turn has about 28,300 tokens before it has read a file, and it re-reads them on every later turn.
In the week of 2026-12-22 the 418 builders made 19,271 turns. Two parts of that start are of no use to a builder.

The first is the list of every skill, about 11,200 tokens. Claude Code sends it to an agent whose `tools` line has
`Skill` (`agent-sources/brief-builder.md:4`). A trial on 2026-12-29 put the same small agent at 15,600 tokens with
`Skill` and at 4,400 without. Builders called the Skill tool in 20 of 421 runs, for `unslop`, `code-structure` and
`base-ui`. In 143 runs they read a skill's file by its path, mostly a repo's own skills.

The second is the main session's memory index, about 5,300 tokens of one-line pointers written for the controller.
`omitClaudeMd: true` in an agent's definition leaves it out. The same trial showed what else that line does. The
`CLAUDE.md` of the folder the session started in is left out too. The `CLAUDE.md` of a folder below it still arrives
when the agent reads a file there. A builder reads its repo's `CLAUDE.md` by its own first rule
(`agent-sources/brief-builder.md:26`), so it loses nothing it was told to read.

[The research on a builder's context](../../wiki/builder-context-cost-2026-12.md) said no to `omitClaudeMd` on
2026-12-22, because a builder without the repo's `CLAUDE.md` skipped the check and the commit. It did not know that
the memory index comes by the same road, or that the builder's own rule covers the file.

Beside that, builders change files with a script far more often than with the Edit tool: 4,931 scripts in the week,
most of them a Python `replace`. 1,266 of them never checked that the old text was in the file. A `replace` that
finds nothing changes nothing and says nothing, and the builder goes on as if the edit were made.

## Decisions

All settled. None is open.

- **`Skill` leaves the builder's `tools` line.** A builder reads a skill as a file: `SKILL.md` first, then the
  pages it points to.
- **The installer writes where the skills are.** The builder's text names `${CLAUDE_PLUGIN_ROOT}/skills`, and
  `install-agents.mjs` rewrites it to the `skills` folder beside the script, as it rewrites the guard's path today.
  A repo's own skills stay where the repo's `CLAUDE.md` says.
- **A skill that Claude Code refuses to an agent stays refused.** One whose frontmatter has
  `disable-model-invocation: true` is read only where the machine's notes allow it by name.
- **`omitClaudeMd: true` goes into the builder's frontmatter.** Rule 2 of "Read first" then says to read the repo's
  `CLAUDE.md` with the Read tool, and the `CLAUDE.md` of a folder with rules of its own when the repo's names one.
- **Only the builder changes.** `brief-writer` loads `unslop` for every brief it writes and keeps `Skill`. The other
  agents ran a seventh as often as the builders.
- **One rule for scripts that edit**, under "How you work": the script counts the old text first and stops when the
  count is not the one it expects. One sentence says why.
- **The research page gets a dated line** under its `omitClaudeMd` entry: what the trial of 2026-12-29 showed, and
  this task.
- **No paid eval.** No description changes and no skill starts differently (`evals/README.md`, "When to run"). The
  proof is the first builder after the owner's install: its first turn stands near 12,000 tokens, and its gate
  passes as before. The controller writes that number into this brief's outcome note when it has it.
- **A minor version.**

## Files you OWN

- `agent-sources/brief-builder.md`
- `scripts/install-agents.mjs`, `scripts/install-agents.test.mjs`
- `scripts/check-skills.mjs` and its test, only if its rule on `${CLAUDE_PLUGIN_ROOT}` paths in `agent-sources/`
  (line 161) refuses the new path
- `skills/brief-run/SKILL.md`, only the sentence of section 2 that says where the standing rules are, if it names the
  Skill tool
- `corpus/wiki/builder-context-cost-2026-12.md` (the one dated line), `corpus/wiki/status.md`, `corpus/log.md`
- The places that carry the plugin's version, and `docs/history.md`

## Files you must NOT touch

- `hooks/agent-guard.mjs`, the other files of `agent-sources/`, `mods/`, `evals/`

## What to do

1. The frontmatter: `tools` without `Skill`, and `omitClaudeMd: true`.
2. Rule 2 and rule 4 of "Read first", by the decisions above. Keep the sentence on a skill that wins over a repo
   brief.
3. The second path in `install-agents.mjs`. A test installs into a temporary folder and finds the real `skills`
   folder in the written agent, and no `${CLAUDE_PLUGIN_ROOT}` left in it.
4. The rule on scripts that edit.
5. Run the guard's own tests. A builder that reads a file outside its repo must still pass the hook: find the test
   that covers a read of the machine's notes, and add one for a read of a skill's file if none covers it. If the
   guard refuses such a read, stop and report BLOCKED with its message.
6. The research page's line, the version, the history, the pages.

## Acceptance

- The builder's source has no `Skill` in `tools`, has `omitClaudeMd: true`, and tells a builder to read the repo's
  `CLAUDE.md` with the Read tool.
- `node scripts/install-agents.mjs --dry-run --target <temporary folder>` plans an agent whose text holds the
  library's `skills` folder as a real path.
- A reader who has only the builder's text can say how to read `unslop`, and what to do with a skill that Claude
  Code refuses to agents. The outcome quotes the lines.
- The rule on scripts names the count and what to do when it is wrong.
- `npm run check` exits 0. Deploy step: none. Owner steps: update the plugin, run the installer, and the first
  builder after it gives the number for the outcome note.

## Outcome (2026-12-29)

v0.109.0, a minor. The builder's `tools` line has no `Skill`, and `omitClaudeMd: true` stands under it.

**How a builder reads `unslop`,** rule 4 of "Read first": "Any skill the brief or the prompt names, as a file, because you have no Skill tool:
`${CLAUDE_PLUGIN_ROOT}/skills/<name>/SKILL.md` first, then the pages it points to." The installed copy has the library's real folder in the
place of the variable.

**A skill that Claude Code refuses to agents,** the same rule: "A skill with `disable-model-invocation: true` in its frontmatter is closed to
agents: follow it only when the machine's notes allow it by name, else leave it and say so in your report."

**The repo's `CLAUDE.md`,** rule 2: "The repo's `CLAUDE.md` and `corpus/CLAUDE.md`, with the Read tool: you start without them. When the repo's
names a folder with rules of its own, read that folder's `CLAUDE.md` too."

**The rule on scripts,** under "How you work": "A script that edits a file counts the old text first, and stops without writing when the count
is not the one it expects (`assert text.count(old) == 1`). Then read the file and correct the old text." The sentence after it says why.

**The installer** rewrites `${CLAUDE_PLUGIN_ROOT}/skills` to the `skills` folder beside the script. `--dry-run` prints the files and not their
text, so the path was read in a real install into a scratch folder. No `${CLAUDE_PLUGIN_ROOT}` is left in any of the six agents there.

**The guard** lets a builder read a skill's file outside its repo, with Read and with `sed`, and the machine's notes too. No test covered
either. One does now, on the installed copy in `scripts/install-agents.test.mjs`. It failed first, because the builder's text named no folder.

**Not changed, because nothing asked for it:** `scripts/check-skills.mjs` reads only the frontmatter of an agent, so it does not refuse the
new path. The sentence of `brief-run` on the standing rules does not name the Skill tool. That skill still has 3,386 tokens.

**Acceptance.** The path and the guard are held by that test. The frontmatter and the rules were read, not tested. `npm run check` exits 0, run
once for tasks 163 and 165 together, before this closeout. No trial session and no paid eval ran.

**Open: the first builder after the owner's install.** Its first turn should stand near 12,000 tokens, and its gate should pass as before. The
number is not known yet. Once this brief is in the remote's `main`, `npm run check` holds it final, so a later number goes under the
`omitClaudeMd` entry of [the research page](../../wiki/builder-context-cost-2026-12.md).

Deploy step: none. Owner steps: `claude plugin update personal-skills@personal-skills-marketplace`, a restart of Claude Code, then
`node scripts/install-agents.mjs`.
