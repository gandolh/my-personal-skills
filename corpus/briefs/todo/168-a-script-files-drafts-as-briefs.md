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
