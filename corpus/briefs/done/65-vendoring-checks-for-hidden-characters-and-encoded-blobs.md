# Task 65: vendoring checks for hidden characters and encoded blobs

**Depends on:** none.

**Builder:** sonnet. Two check lines in a doc and three patterns in one script, with tests.

**Before you start:** run `brief-board guide`.

## Context

Filed 2026-12-04 by task 60 ([viby-toolkit-2026-12.md](../../wiki/viby-toolkit-2026-12.md), idea 5). viby-toolkit's
skill-safety checker looks in skill text for characters a reader can't see (zero-width and text-direction marks) and
for long encoded runs or a decode piped into a shell, because both can carry an instruction past a human review. The
idea is taken, no text or code: the repository has no licence.

`docs/vendoring.md` Part 1 rule 2 greps a vendored path for fetch-at-runtime patterns (`npx`, `@latest`, CDNs, `curl`,
`wget`, `settings.json`), and Part 2 rule 4 has the reader read the diff of a new pin for text addressed to the agent.
A reader can't see a zero-width character, and neither grep looks for one. `scripts/vendor-modern-web-guidance.mjs`
refuses guide lines that match its `FLAGGED` patterns, and its test checks no vendored guide matches them.

Task 60 swept `skills/`, `agents/` and `house-style/` on 2026-12-04 with the patterns below. One hit:
`skills/diagram-design/scripts/drawio_extract.py` line 176 strips a byte-order mark (U+FEFF) from decoded text, a
literal the code needs. No encoded run of 200 characters or more, and no decode-then-run line.

## Decisions

All settled. None of them is open.

- **The characters:** U+200B, U+200C, U+200E, U+200F, U+202A to U+202E, U+2060 to U+2064, U+2066 to U+2069 and
  U+FEFF. U+200D (the zero-width joiner) is left out: emoji sequences use it.
- **The encoded patterns:** a run of 200 or more base64 characters (`[A-Za-z0-9+/]{200,}`), and a decode that runs
  its output (`base64 -d` or `--decode` piped into `sh` or `bash`; `eval(` or `exec(` around `atob(` or
  `Buffer.from(`).
- **Part 1 rule 2's check** gains a second command, with the UTF-8 locale it needs:
  `LC_ALL=C.UTF-8 grep -rnP '<the character class>|[A-Za-z0-9+/]{200,}' <vendored path>` prints nothing, or every hit
  is explained in rule 3. Write the class out in `\x{...}` form.
- **Part 2 rule 4's check** gains the same pattern over the added lines of the diff, with one sentence saying why:
  these characters hide text from the reader the rule relies on.
- **`FLAGGED` gains three entries:** an invisible character, a long base64 run, a decode that runs. Its test gains
  cases for `flaggedLines`: each of the three caught, U+200D in an emoji sequence not caught, a 199-character run not
  caught.
- **The BOM literal in `drawio_extract.py` is explained, not changed:** a hit in code that strips a BOM is the kind
  rule 2 calls explained. The outcome note names it. A new hit found while building becomes a corpus todo, and the
  vendored file is not edited here.
- **No version bump.** A doc and a script, no skill change. **Credit:** `ATTRIBUTION.md` "## Influences" gets a
  viby-toolkit entry if none exists yet (the repository's name linked, "(read at `15362dba75a0`, 2026-12-04; no
  license file, so ideas only, no text or code copied)", and what was taken); if one exists, add this idea to its
  list.

## Files you OWN

- `docs/vendoring.md` (Part 1 rule 2 and Part 2 rule 4 only)
- `scripts/vendor-modern-web-guidance.mjs` (`FLAGGED` only), `scripts/vendor-modern-web-guidance.test.mjs`
- `ATTRIBUTION.md` (the Influences entry)
- `corpus/wiki/status.md`, `corpus/log.md`, and a todo in `corpus/todos/` only if a new hit turns up

## Files you must NOT touch

- `skills/` and `agents/` (every vendored file stays as it is).
- The other rules of `docs/vendoring.md` and its pins table.

## Steps

1. Write the two checks into `docs/vendoring.md`.
2. Plant each character and a 200-character run in a scratch file outside the repo, and confirm the Part 1 command
   prints them; confirm it prints nothing for a U+200D emoji sequence.
3. Add the `FLAGGED` entries and the test cases.
4. Run the Part 1 command over `skills/`, `agents/` and `house-style/` (excluding `node_modules`) and compare with
   the sweep in Context.
5. Add the credit.

## Acceptance

- [ ] Both rules carry the new check, with the character list written out and U+200D left out.
- [ ] Step 2's planted file is caught and the emoji sequence is not (the outcome note says so).
- [ ] `node --test scripts/vendor-modern-web-guidance.test.mjs` passes with the new cases, including its existing
      check that no vendored guide matches `FLAGGED`.
- [ ] The sweep matches the Context, or each new hit has a todo.
- [ ] `node --test scripts/*.test.mjs`, `node scripts/check-skills.mjs` and `bash corpus/lint.sh` exit 0.

## Owner steps

- None. Nothing ships with the plugin until the next vendoring.

## Owner decisions

- Asked 2026-12-03 (owner, task 60): "maybe we can borrow some ideas for our personal skills" from viby-toolkit.
  The character list, the 200-character threshold and leaving the BOM literal alone are task 60's calls.

## Outcome (2026-12-05)

Built as decided (`0078568`). No version change. Not on brief-board: no board is reachable from this session.

- `docs/vendoring.md` Part 1 rule 2 names the characters (U+200B, U+200C, U+200E, U+200F, U+202A to U+202E, U+2060
  to U+2064, U+2066 to U+2069, U+FEFF; U+200D left out for emoji) and long base64 runs, and its check gains
  `LC_ALL=C.UTF-8 grep -rnIP '<the class in \x{...} form>|[A-Za-z0-9+/]{200,}' <vendored path>`. The `-I` is an
  addition: without it grep reports "binary file matches" on the hallmark theme JPEGs. Part 2 rule 4 says why and
  greps the diff's added lines for the same.
- `FLAGGED` gains "an invisible character", "a long base64 run" and "a decode that runs its output" (`base64 -d` or
  `--decode` piped into `sh` or `bash`, with or without `sudo`; `eval(` or `exec(` around `atob(` or
  `Buffer.from(`). The script and its test hold the characters as escapes, not literals.
- **Step 2, the planted file** (in the session's scratch folder, outside the repo): all nineteen characters on their
  own lines and a 200-character run were printed by the Part 1 command; a 199-character run and the ZWJ emoji
  sequence U+1F469 U+200D U+1F4BB were not.
- **The sweep** over `skills/`, `agents/` and `house-style/` (without `node_modules`) matches the Context: one hit,
  `skills/diagram-design/scripts/drawio_extract.py` line 176, the BOM literal the code strips. It is the kind rule 2
  calls explained, and the file is unchanged. No decode-then-run line. No new hit, so no todo.
- **Checks run.** `node --test scripts/vendor-modern-web-guidance.test.mjs` 9 of 9, its check that no rewritten
  guide matches `FLAGGED` included; `node --test scripts/*.test.mjs` 44 of 44; `node scripts/check-skills.mjs`
  exit 0; `bash corpus/lint.sh` exit 0.
- **Checks skipped.** None of the brief's.
- **Owner steps.** None.
