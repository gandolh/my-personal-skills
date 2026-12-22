# Task 107: The gate reads everything it says it read

**Depends on:** none.

**Builder:** Sonnet: four small repairs in three scripts, each with its test.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 from the trial of `code-finder` ([brief 93](../done/93-a-read-only-agent-that-finds-faults-in-code.md)).
The controller read every cited line again: all four are true. Line numbers are from v0.102.0.

## Context

Three of the scripts that decide whether a brief may be pushed can say "fine" about something they never looked at.

1. **`npm audit` reads one lockfile** (`scripts/verify-brief.mjs:478-491`). A repo whose server and page have lockfiles
   of their own gets the root's count. For one app that count covered 1 production package and none of the server's.
2. **A commit held for the auditor goes out with the next one** (`scripts/ship-brief.mjs`, `auditorReasons`). The push
   takes every outgoing commit, the reasons are looked for from the brief's base only. Build A (sign-in) is held, build
   B (unrelated) is checked from A on, "auditor not due", and both are pushed.
3. **A large diff reads as an empty one** (`scripts/check-repo.mjs:28-34` and `checkHygiene`). `execFileSync` stops at
   1 MiB, the catch returns an empty text, and the step prints `ok`. Two real ranges of this repo are over it.
4. **`--untouched hooks` matches nothing** (`globToRegExp`), because a folder needs its closing slash, and the line then
   says "hooks untouched". Braces are read as plain letters and match nothing either.

## Decisions

All settled. None is open.

- **The audit runs once per tracked lockfile,** without those under `node_modules` and `fixtures`, with the counts added
  up and the failing folders named. Still one line, still `--omit=dev`, and a lockfile that gives no report makes the
  line a skip that names it, unless another one already fails.
- **npm's report is read from stdout alone,** so a warning on stderr can't turn a report into a skip.
- **The auditor's reasons cover every outgoing commit.** Those older than the brief's base are named by their short
  hash, so the controller sees what was held. This widens brief 90's "when the range touches", and its page says so.
- **`git()` in `check-repo.mjs` gets the 256 MiB limit** the other scripts have, and `checkHygiene` fails when the diff
  can't be read. A missing ref still gives `ok: false`, which `resolveBase` relies on.
- **A pattern also matches everything below it.** `*` keeps meaning one level. A brace is refused with exit 2 and a line
  that says to pass two patterns.
- **`check-models.mjs` gives each TLC run a temporary folder of its own,** from
  [the todo](../../todos/check-models-gives-each-tlc-run-its-own-tmpdir.md): this release asks for a sync anyway.

## Files you OWN

- `scripts/verify-brief.mjs`, `scripts/ship-brief.mjs`, `scripts/check-repo.mjs` and their tests
- `house-style/bin/check-models.mjs` and its test, the version and changelog files a release needs
- `skills/brief-run/` pages, only the lines that describe these four

## Files you must NOT touch

- `hooks/`, `mods/`, any skill's description, the vendored copies in other repos

## What to do

1. For each of the four, write the test that fails today: a repo with two lockfiles and a stand-in `npm`, a held commit
   under a harmless one, a diff over 1 MiB with a machine path in it, a bare folder name.
2. Repair them, then the temporary folder.
3. Release as the repo's `CLAUDE.md` says.

## Acceptance

- [ ] The four tests fail on v0.102.0 and pass now.
- [ ] A repo with one lockfile, or none, prints what it printed before.
- [ ] Two model runs at once in one scratch folder both finish.
- [ ] `npm run check` exits 0.

## Owner steps

- The plugin update to the new version, then `node scripts/install-agents.mjs`.

## Outcome (2026-12-22)

Built in v0.102.1 and house-style 1.11.2. The new tests failed before the repairs and pass now. Two real TLC runs at once
in one scratch folder both finished, and `npm run check` is clean.

Beyond the wording above:

- A held commit also shows the auditor a test-net loss or a gate-scan hit of its own, named by its short hash.
- A held merge is read against its first parent, because the git here has no `remerge` diff. A merge of the upstream in
  that range would be read again, which asks for the auditor once too often rather than once too few.
- With one lockfile, a warning from npm on stderr used to turn the line into a skip. It reads the report now.

No skill gave the `JAVA_TOOL_OPTIONS` advice, so there was none to drop. `claude plugin eval` was not run.

Owner steps: the plugin update to 0.102.1, then `node scripts/install-agents.mjs`, and the push of the tag
`house-style-v1.11.2`.
