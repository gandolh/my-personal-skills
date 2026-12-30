# Task 172: An audit asks the code simplifier what it would change

**Depends on:** none.

**Builder:** Sonnet: one page, one short script with tests, and a few lines in two pages that exist.

**Before you start:** run `brief-board guide`, and read `skills/improve/SKILL.md`,
`skills/improve/references/sweep.md` and `skills/improve/scripts/copy.sh` with its test.

## Context

`improve` reads a repo for faults and never asks whether its code could be simpler. This task adds a phase that hands
the files most worth it to the `code-simplifier` agent, in a copy, and treats what comes back as findings to vet. A
simplification that survives is ranked with the rest, and a picked one becomes a brief.

The owner asked for it on 2026-12-29. The improvement skills get a code-simplifier phase when they look through a
codebase, and they write a brief for a simplification when one is needed.

`code-simplifier` comes with Anthropic's plugin of that name, from the marketplace `claude-plugins-official`. It runs
on opus, it edits files, and nothing fences it. Its own text carries defaults that are not this library's, such as the
`function` keyword over arrow functions and explicit return types.

One trial ran that day, over the code that one built brief had added in another repo, 190 lines of TypeScript in 12
files. The agent worked in a copy without git. Its prompt said three things: the repo's lint and the code around a
change win over the agent's defaults, behaviour stays the same, and the agent runs nothing.

- It changed one helper, five lines of diff. The typecheck, ESLint, Prettier and the helper's unit cases passed on it.
- It took about 136,000 tokens and two minutes.
- It kept to the repo's style, and its report named each thing it left and why, plus five risks it saw while reading.

So the way of working holds, and fresh code that was built under lint gives the agent little. The phase has to aim at
long files that change often, and it has to be free to find nothing.

Where the skill stands today:

- `skills/improve/SKILL.md:13` says the skill is read-only. `:59-88` is Step 2, one `code-finder` per lens. `:73` is
  the debt lens, which already covers duplication and dead code.
- `skills/improve/references/sweep.md` is the procedure for several repos. One agent per repo works in a copy that
  `scripts/copy.sh` makes (`:18`, `:35`), and that agent may start no agents (`:47`).
- The plugin's own Stop hook runs a repo's fast gate where a file was saved. A copy has no git, so the lint half of
  that gate fails there. The trial met this. The phase deletes its copy in the turn that reads the result.

## Decisions

All settled. None is open.

- **The agent works in a copy, never in a repo.** The controller makes it with `copy.sh`, outside every repo, in the
  run's scratch folder. The copy's `node_modules` are hard links, so the prompt forbids any write there. The skill
  still never edits source.
- **A script picks what the agent reads.** `scripts/simplify-scope.mjs <repo>` prints at most six tracked source
  files, best first. The score of a file is its line count times one more than its commits in the last 90 days. It
  skips tests (`*.test.*`, `*.spec.*`, `e2e/`, `__tests__/`, `fixtures/`), the folders `dist`, `build`, `coverage`,
  `vendor` and `node_modules`, generated files, lockfiles, and every file under 80 lines. It stops adding files once
  the list holds 2,000 lines, and the first file always goes in. `--since <days>` and `--ext <list>` change the window
  and the extensions, which default to `ts,tsx,js,jsx,mjs,cjs,rs,py`. It prints nothing and exits 0 when no file
  qualifies, and then there is no phase.
- **The controller may swap one file in,** a module that the debt finder called too large. The two limits stay.
- **The prompt is on the page, word for word.** It names the copy, the files and the report. Its rules are the three
  of the trial and four more: only the listed files, no test file, no new comment, no write under `node_modules`. The
  report has three parts: each change with why it is simpler and why behaviour is the same, what was left and why, and
  risks seen and not touched.
- **It is sent as `code-simplifier:code-simplifier`, on opus,** the model of its own definition. Judging whether a
  change keeps behaviour is review, and review runs on opus (`SKILL.md:77`). It counts as one of the three agents of
  Step 2.
- **Where the agent is not installed, the phase is skipped.** The report says so in one line and gives the command:
  `/plugin install code-simplifier@claude-plugins-official`. No other agent stands in, because the debt lens is
  already there. The library can't count on another publisher's plugin.
- **The controller checks the result in the copy.** It takes the diff of each listed file against the commit the copy
  was made from. Where the machine can run them, it runs the repo's typecheck, its lint and the tests beside the
  changed files, each through `slot.sh`. A file whose checks fail gives no finding. Then it deletes the copy.
- **One block from the Stop hook in the copy is expected.** The agent's saves are noted for the controller's session,
  so the hook runs `check:fast` in the copy when the controller's turn ends first. The controller fixes nothing there
  and says that the folder is a copy. The hook lets the turn end at the next stop with the same output. The hook
  itself is not changed in this task.
- **Vetting drops most hunks.** Step 3 reads every hunk. It drops one that only restyles, one that a decision in the
  corpus covers, one that changes a comment and nothing else, and one whose result a reader can't see to be the same
  when no test pins it. What is left in a file is one finding with the lens `simplification` and its numbers: the
  lines before and after, and what went away.
- **Fewer than 15 changed lines in a file is no finding.** It gets a line under Watch at most. "Nothing worth a brief"
  is a result, and the report says it.
- **The agent's list of risks goes to the raw findings,** each under the lens it fits, and is vetted like a finder's.
- **The report gains one line,** under its scope line: the files read and how many hunks were kept of how many, or
  that the phase was skipped and why.
- **A picked simplification is a brief of its own,** one per file or per group of files that change together. The diff
  lies outside the repo, so the brief carries the changes itself: each one with its path and lines, at most 12 lines
  quoted, and what they become. Its acceptance says that every test that was there passes unedited, and it ends with
  the repo's check. Its builder is Sonnet.
- **In a sweep the controller runs the phase,** after a repo's agent has handed back and within the same limit of
  agents. It writes the draft itself, in the format of part 4. The draft takes one of the repo's three places, and a
  proved fault goes before it.
- **The skill's description stays as it is,** and so does what the skill does first. So no paid eval is due.
- **A minor version.** The skill has a new phase.

## Files you OWN

- `skills/improve/references/simplify.md` (new)
- `skills/improve/scripts/simplify-scope.mjs`, `skills/improve/scripts/simplify-scope.test.mjs` (new)
- `skills/improve/SKILL.md`, below its frontmatter: Step 2, Step 3, the report of Step 5, Step 6 and the model table
- `skills/improve/references/sweep.md`: the table of scripts, the controller's steps and the rule on three drafts
- `README.md`, one sentence that names the plugin `improve` uses when it is there
- The places that carry the plugin's version, `docs/history.md`, `corpus/wiki/status.md`, `corpus/log.md`

## Files you must NOT touch

- The frontmatter of `skills/improve/SKILL.md`
- `skills/improve/scripts/copy.sh`, `slot.sh`, `file-drafts.mjs` and their tests
- `agent-sources/`, `agents/`, `hooks/`, `mods/`, `evals/`, the other skills

## What to do

1. The script with its tests, on a temporary git repo that the test makes: the order, each skip, the six files, the
   2,000 lines, the 80 lines, the window, the extensions, and no output with exit 0.
2. `references/simplify.md`: when the phase runs, the scope, the copy, the prompt, the check, the drops, the 15 lines,
   the report's line, the brief's shape and the skip.
3. `SKILL.md`: the phase in Step 2 with a link to the page, the drops in Step 3, the report's line, the brief's shape
   in Step 6, a row in the model table. At most 25 lines more than today.
4. `sweep.md`: the script's row, the controller's step and the rule on the three places.
5. The README's sentence, the version, the history and the pages.

## Acceptance

- On the test's repo `node skills/improve/scripts/simplify-scope.mjs <repo>` prints the files the test expects, in
  that order.
- Each rule of the script has a test that fails when the rule is taken out: the order, every skip, the six files, the
  2,000 lines and the 80 lines.
- A repo with no file that qualifies gives no output and exit 0.
- A reader who has only `references/simplify.md` can run the phase. The outcome quotes the prompt's seven rules.
- The prompt names the copy as the only place the agent may write.
- `git diff` shows no changed line in the frontmatter of `skills/improve/SKILL.md`, and the file has at most 25 lines
  more than before.
- `npm run check` exits 0. Deploy step: none. Owner steps: update the plugin.

## Outcome (2026-12-30)

The phase is in `improve`, in a commit ending in `(brief 172)`, as v0.114.0.

- `skills/improve/scripts/simplify-scope.mjs` picks the files, and its test builds a temporary git repo. Each rule was
  taken out of a copy of the script once, and a test failed every time.
- `skills/improve/references/simplify.md` holds the whole phase. `SKILL.md` grew by 13 lines below its frontmatter.
- `sweep.md` has the script's row, the controller's step (now step 6, the later steps moved down by one) and the rule on
  the three places.

The seven rules of the prompt, as the page has them:

1. Change only the files listed above, inside `<copy>`. Read whatever else you need.
2. Change no test file.
3. The repo's lint setup and the code around a change win over your defaults, for example on arrow functions and return
   types.
4. Behaviour stays the same: the same results, errors, side effects and order.
5. Run nothing: no test, build, lint, formatter or script.
6. Add no new comment.
7. Write nothing under any `node_modules` folder. Its files are shared with the real repo.

**Choices the brief left open:**

- The script reads file names and lines from the last commit, not from the working tree, so that it lists what the copy
  holds.
- "Stops adding files once the list holds 2,000 lines": the file that reaches or passes 2,000 is in the list, and none
  comes after it.
- A generated file is one in a `generated` folder, with a name such as `*.generated.*`, `*.d.ts` or `*.min.js`, or with
  `@generated`, `DO NOT EDIT` or "auto-generated" in its first five lines, or with a comment there that opens with
  "written by", "made by" or "generated by" and a script's name (`.mjs`, `.js`, `.ts`, `.py` or `.sh`).
- A file's "changed lines" for the limit of 15 are the lines added and removed, together.

**Not checked here:** the phase has not run with the real agent. Owner step: update the plugin, then run `improve` on a
repo with `code-simplifier` installed and check that the report has its **Simplification** line.
