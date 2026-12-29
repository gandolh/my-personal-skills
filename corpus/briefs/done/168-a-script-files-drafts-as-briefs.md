# Task 168: A script files drafts as briefs

**Depends on:** task 167, which sets the drafts' format.

**Builder:** Sonnet. One script with its tests, to a list of behaviours that is written out below.

**Before you start:** run `brief-board guide`, and read the drafts format in `agent-sources/brief-writer.md` as task
167 left it, and §2 of `skills/corpus-flow/references/workflow-steps.md`.

Filed 2026-12-29 from [agents-2026-12.md](../../wiki/agents-2026-12.md).

## Context

A batch writer leaves drafts in a folder outside the repos: one file a repo, drafts without numbers that name each
other by slug. Somebody then has to turn them into briefs. On the three backlog days of the week of 2026-12-22 a
script of the controller did it. It exists in three copies in three scratch folders, with the machine's paths written
into it and no test.

It does more than copy. It takes the next free number in each repo, and writes "Brief" or "Task" as the repo does.
It fills in the numbers where one draft names another. And it refuses a draft that carries a machine path or cites a
file that isn't there. That belongs in the library, with tests.

## Decisions

All settled. None is open.

- **`node scripts/file-drafts.mjs <folder> --repo <name>=<path> [...] [--reserve <name>=<n>] [--write]`.** The folder
  holds the `<name>.md` drafts files. Each `--repo` says where that repo's checkout is.
- **Without `--write` nothing in a repo changes.** The briefs are written to `<folder>/out/<name>/`, for a look.
- **The number** is one more than the highest in the repo's `todo/`, `blocked/`, `done/` and `superseded/`, or than
  `--reserve` for that repo when that is higher. It has two digits at least.
- **The word** is "Brief" when three of the repo's five newest briefs start with `# Brief`, else "Task".
- **`{{slug}}` and `{{repo:slug}}` become numbers.** One that names no draft stops the run.
- **`draw: yes` puts the brief in `blocked/`,** with `**Blocked by:** the owner's yes to its drawing on the design
  board` under its title. Every other one goes to `todo/`.
- **The brief's head** is the title line, the blocked line if any, `**Depends on:**`, `**Builder:**`, then the body.
  `## Decisions` opens with "All settled. None is open."
- **Lines are wrapped at 118 characters.** A table row, a heading and a fenced block stay as they are.
- **A draft is refused, and the whole run writes nothing,** when its text has a home folder's path, an em or en dash,
  a reference that was not filled in, or a path in backticks that exists in no repo named on the command line. A
  path marked "(new)" may be missing. The script prints every finding and exits 1.
- **With `--write`** it writes the briefs, adds one entry to each repo's `corpus/log.md` that lists them with their
  `log` clauses, and sets `status: promoted` in the todo that a draft's `todo` line names.
- **It writes `numbers.json` into the folder,** so a second run gives a filed draft its number again and files only
  the new ones.
- **It makes no commit and calls no board.** Both are the caller's, as is the index.
- **Names a draft must not carry** (an account, a domain) come from `--deny <word>`, which may be given several
  times. The library knows none.
- **A minor version**, for the new script.

## Files you OWN

- `scripts/file-drafts.mjs`, `scripts/file-drafts.test.mjs` (new)
- `skills/corpus-flow/references/workflow-steps.md`: two lines in §2 that name the script for a batch
- `README.md`, if it lists the scripts
- The places that carry the plugin's version, `docs/history.md`, `corpus/wiki/status.md`, `corpus/log.md`

## Files you must NOT touch

- `agent-sources/`, `hooks/`, `mods/`, `evals/`, every skill's frontmatter

## What to do

1. The parser of a drafts file, as a function with tests: header lines, body, the `=====` line, a draft without a
   slug.
2. The numbering and the word, on temporary repos that the test builds.
3. The references, the wrap, the blocked line.
4. The refusals, one test each.
5. `--write`: the files, the log entry, the todo's status, `numbers.json`, and a second run that changes nothing.
6. The two lines in `corpus-flow`, the version, the history and the pages.

The caller may hand you the script that was used so far. Where it and this brief differ, the brief wins. Carry no
path, repo name or other word of that machine into the library.

## Acceptance

- On two temporary repos, one that says "Brief" and one that says "Task", a run with `--write` files three drafts,
  one of them blocked and one that names another by slug. The numbers, the words and the reference are right, and
  each log has its entry.
- A second run with the same folder changes no file in either repo.
- A draft with a home folder's path stops the run with exit 1, and no file is written in any repo.
- Without `--write` both repos are byte for byte as before.
- `npm run check` exits 0. Deploy step: none. Owner step: update the plugin.

## Outcome (2026-12-29)

Built, v0.111.0, in the commit that ends in `(brief 168)`.

**One home for the shared rules.** The Context above missed that `improve` already had a tested filing script for one
repo's drafts. What the two share is now `skills/improve/scripts/drafts.mjs`: reading a drafts file, the checks of its
header, the next number, the word, the head of a brief, the wrap, the log entry and what counts as a home folder's
path. `scripts/file-drafts.mjs` imports it from there. The module stands inside `skills/` because the README lets
another agent copy that folder alone, and a module under `scripts/` would then be missing. `improve`'s command, its exit
codes and its tests are as before.

**Settled while building:**

- `numbers.json` is written with `--write` only. A draft counts as filed when the repo has a brief of its slug, or when
  `numbers.json` has it. In the second case no new draft takes its number, even when its brief has left the repo.
- In `dep`, a reference becomes "task 13", or "task 13 of kettle" for another repo's draft. In a text it becomes the
  number alone. Two dependencies stand with a comma between them, which the drafts format in
  `agent-sources/brief-writer.md` now says.
- The word follows more than half of the five newest briefs, as in `improve`. With five briefs that is three of them.
- A path is a span in backticks with a slash in it that ends in a file ending or a slash, or that starts with a folder
  of a named repo. Commands, addresses, packages, patterns, absolute paths and fenced blocks are not checked. A path
  that leaves its repo is refused. "(new)" in any draft covers the path in all of them, and a new folder covers what is
  in it.
- A repo may be named for its paths alone, without a drafts file.
- Refused as well: a draft without `## Decisions`, and a `todo` line whose card is missing or has no frontmatter.
- The wrap now leaves a table row inside a list and a fence inside a longer fence alone, for `improve` too, and a
  `=====` on the last line no longer lands in a brief.

**The tests.** 19 in `scripts/file-drafts.test.mjs`. Against an empty command 18 of them failed on their own assertion.
The other one holds what is no path, and it failed when every span with a slash counted as one. The 16 of `improve`
pass unchanged.

**A trial** took the drafts file in [brief 167's outcome](167-brief-writer-drafts-a-batch-outside-the-repos.md) and
one more draft, for two invented repos. The first look was refused, because a test file that the sample cites was
missing. With that file there, the look changed neither repo. `--write` filed tasks 08 and 09 in one repo and brief 04
in the other. The second of them went to `blocked/`, and brief 04 depends on "task 08 of almanac, brief 03". A second
`--write` left both checkouts clean.

**Acceptance.** The first four lines are tests, and the trial showed them again. `npm run check` exits 0.

Deploy step: none. Owner steps: `claude plugin update personal-skills@personal-skills-marketplace`, a restart of Claude
Code, then `node scripts/install-agents.mjs`, because the drafts format in `brief-writer` changed.
