# Task 163: A run says when the installed copies are older than the library

**Depends on:** none

**Builder:** Sonnet. One flag, one small script with its test, and two short texts.

**Before you start:** run `brief-board guide`.

Filed 2026-12-29 from [the transcript review of that day](../../wiki/transcript-review-2026-12-29.md). Line numbers
are from that day.

## Context

Claude Code runs a copy of this library, not the checkout. The plugin is copied when a person updates it, and
`scripts/install-agents.mjs` copies six agents and the guard hook into the user's folder when a person runs it. Both
are steps for the owner, and every finished task names them.

On 2026-12-29 the plugin in use was 0.100.2 and the library stood at 0.107.2, seven days and 104 commits later. In
that week no session could load `brief-run` or `draw-first`, because both came after 0.100.2. Main sessions read the
two files by path 27 times instead. The installed agents and guard dated from 2026-12-22, so three fixes of the guard
(tasks 110, 113, 114) and the one-commit rule (115, 136) never ran. `brief-run` tells the controller to run its gate
from `${CLAUDE_PLUGIN_ROOT}` (`skills/brief-run/SKILL.md:90`), which is the old copy too.

Nothing said so when a run started. `install-agents.mjs --dry-run` prints what differs and exits 0, and no script
reads which version of the plugin Claude Code has.

## Decisions

All settled. None is open.

- **`install-agents.mjs` gets `--check`.** It prints the lines of `--dry-run`, writes nothing, and exits 1 when a file
  would be written or updated. A file that the script did not write (`keep` today) counts as different.
- **A new `scripts/check-installed.mjs` compares the plugin.** It reads the record Claude Code keeps of installed
  plugins, `plugins/installed_plugins.json` under `CLAUDE_CONFIG_DIR` or `~/.claude`, finds `personal-skills`, and
  compares its version with `.claude-plugin/plugin.json` beside the script. One line comes out, such as
  `personal-skills: 0.100.2 installed, 0.107.2 in the library`. Exit 1 when the installed one is older, 0 when they
  are level or when no record names the plugin (the line then says that it is not installed from a marketplace), 2
  when the record can't be read.
- **Both run from the checkout, never from the installed copy.** A stale copy can't report on itself. The machine's
  notes (`~/.claude/brief-run.md`) name the library's checkout. With none named, the run skips the check without a
  word.
- **`brief-run` runs both where a run starts** (section 1, step 1) and puts what they say into the message that
  shows the queue, and into the ledger. A level install adds nothing to the message.
- **The run installs nothing.** An install swaps the guard under agents that are at work, so it stays the owner's
  step. The message names the two commands.
- **The README says what follows a release**, in two lines under Install: update the plugin, then run
  `node scripts/install-agents.mjs`.
- **A minor version**, for the new script. No description changes and no rule about when a skill starts, so no paid
  eval.

## Files you OWN

- `scripts/install-agents.mjs`, `scripts/install-agents.test.mjs`
- `scripts/check-installed.mjs`, `scripts/check-installed.test.mjs` (new)
- `skills/brief-run/SKILL.md` (section 1, step 1 and the message of step 4)
- `README.md` (the Install section)
- The places that carry the plugin's version, as `npm run check` lists them, and `docs/history.md`
- `corpus/wiki/status.md`, `corpus/log.md`

## Files you must NOT touch

- `agent-sources/`, `hooks/`, `mods/`, `evals/`, every other skill, the frontmatter of `brief-run`

## What to do

1. `--check` in `install-agents.mjs`, with a test on a target folder that holds one older agent: exit 1, the file's
   line says `update`, and the folder is the same before and after.
2. `check-installed.mjs` with its test. The test writes its own record into a temporary folder and passes that folder
   as `CLAUDE_CONFIG_DIR`. It never reads the real one. Read the real record's shape once, by hand, and say in the
   outcome which keys the script relies on.
3. The clause in `brief-run`. Measure the skill after it:
   `node skills/stocktake/scripts/measure.mjs skills/brief-run/SKILL.md`.
4. The README's two lines, the version, the history and the pages.

## Acceptance

- `node scripts/install-agents.mjs --check --target <folder>` exits 1 and names the file when one differs, exits 0
  when all are the same, and writes nothing in both cases.
- With a record at 0.100.2 and a library at 0.107.2, `check-installed.mjs` prints both versions and exits 1. Level
  versions exit 0. A record without the plugin exits 0 and says so.
- A reader who has only `brief-run` can say where the two checks run from, where their result is shown, and that the
  run installs nothing. The outcome quotes the lines.
- `brief-run` stays under its first 5,000 tokens.
- `npm run check` exits 0. Deploy step: none. Owner steps: update the plugin, then run the installer.

## Outcome (2026-12-29)

v0.108.0, a minor, for the new script.

**`install-agents.mjs --check`** prints the lines of `--dry-run`, word for word, and writes nothing. It exits 0 when every file is the
library's and 1 when one would be written, updated or kept.

**`check-installed.mjs`** prints one line and exits 0, 1 or 2. It relies on these keys of Claude Code's record: `plugins`, in it the key
`personal-skills@<marketplace>`, and in each entry of that key's list `version`. Three cases that the decisions leave open:

- With the plugin installed for more than one scope, the oldest version counts.
- A record file that isn't there exits 2, like one that can't be read. A silent 0 would hide a wrong folder.
- A version that is no `x.y.z` exits 2, because it can't be compared.

**What `brief-run` says now.** Where the two checks run from, section 1, step 1: "Where `brief-run.md` names the library's checkout, run two
checks from that checkout, never from `${CLAUDE_PLUGIN_ROOT}`: that is one of the copies, and it can't tell that it is old." Where the result
is shown, the same step: "Write what they say into the ledger", and step 4: "When a check of step 1 exited with 1 or 2, the message says what
it printed and names the owner's two commands". That nothing is installed, step 4: "The run installs nothing: that would swap the guard under
agents that are at work." The skill has 3,386 tokens (3,069 before), and its frontmatter is unchanged.

**The README** names `claude plugin update` for a new release. The line it replaces named `/plugin marketplace update`, which by Claude
Code's own help refreshes the marketplace and not the plugin. The command itself was not run here.

**The measuring command** of step 3 fails, because `measure.mjs` takes a folder of skills and not a file. `measure.mjs skills` gave the
numbers above.

**Tests.** Both test files failed first: the one for `--check` on the unknown argument, the one for the new script on the missing file. The
test for `--check` holds an older agent, a foreign one and a missing one, and compares the folder's files before and after. The test for the
record writes its own into a temporary folder.

**Acceptance.** The first two points are held by those tests, and `--check` was run by hand on a scratch folder as well: exit 0 when level,
exit 1 with the one changed file named, the same checksums after. `npm run check:fast` exits 0. The full `npm run check` runs once for tasks
163 and 165 together, after the second, and the outcome of task 165 has its result. No paid eval ran.

Deploy step: none. Owner steps: `claude plugin update personal-skills@personal-skills-marketplace`, a restart of Claude Code, then
`node scripts/install-agents.mjs`. The machine's notes (`~/.claude/brief-run.md`) must name the library's checkout, or a run skips both
checks.
