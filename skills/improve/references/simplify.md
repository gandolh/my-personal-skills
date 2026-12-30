# The simplification phase

The finders look for faults. This phase asks whether the code could be simpler. It hands the files most worth it to
the `code-simplifier` agent, in a copy, and what comes back is a set of findings to vet like any other. Finding
nothing is a normal result.

## When it runs

In Step 2 of [`SKILL.md`](../SKILL.md), beside the finders, when both of these hold:

- **The agent is installed.** It is `code-simplifier:code-simplifier`, from Anthropic's plugin `code-simplifier`.
  Without it, skip the phase and give the command in the report:
  `/plugin install code-simplifier@claude-plugins-official`. Send no other agent in its place, because the debt lens
  already looks for duplication and dead code.
- **A file qualifies.** `node "${CLAUDE_PLUGIN_ROOT}/skills/improve/scripts/simplify-scope.mjs" <repo>` prints at
  least one.

It counts as one of the three agents of Step 2.

## The files

`simplify-scope.mjs <repo>` prints at most six source files of the last commit, best first. A file's score is its
line count times one more than its commits in the last 90 days, because a long file that changes often repays the work
most. It leaves out tests, built, vendored and generated files, lockfiles and files under 80 lines. It stops adding
files once the list holds 2,000 lines, and the first file always goes in. `--since <days>` changes the window and
`--ext <list>` the extensions (`ts,tsx,js,jsx,mjs,cjs,rs,py`).

You may swap one file in, a module that the debt finder called too large. The limits of six files and 2,000 lines stay.

## The copy

The agent edits files and nothing fences it, so it never gets the repo. Note the commit, then make a copy outside
every repo, in the run's scratch folder, on the repo's filesystem:

```bash
git -C <repo> rev-parse HEAD
bash "${CLAUDE_PLUGIN_ROOT}/skills/improve/scripts/copy.sh" <repo> <scratch>/simplify/<repo's name>
```

The copy's `node_modules` are hard links into the repo, so a write there changes the repo.

## The prompt

Send `code-simplifier:code-simplifier` on opus, the model of its own definition. Its prompt is this, word for word,
with `<copy>` and the list filled in:

```
You simplify code in a throwaway copy of a repo. The copy is <copy>. It has no git. It is the only place you may
write.

Files, paths relative to <copy>:
<one path per line>

Rules. Where one disagrees with your own defaults, the rule wins.
1. Change only the files listed above, inside <copy>. Read whatever else you need.
2. Change no test file.
3. The repo's lint setup and the code around a change win over your defaults, for example on arrow functions and
   return types.
4. Behaviour stays the same: the same results, errors, side effects and order.
5. Run nothing: no test, build, lint, formatter or script.
6. Add no new comment.
7. Write nothing under any node_modules folder. Its files are shared with the real repo.

Finding nothing worth changing is a good result. Don't change code to have something to show.

Report in three parts:
1. Each change: the file and lines, why it is simpler and why behaviour is the same.
2. What you left as it is, and why.
3. Risks you saw while reading and did not touch.
```

## The check

In the turn that reads the agent's report:

1. Take the diff of each listed file, against the commit the copy was made from:
   `git -C <repo> show <commit>:<path> | diff -u - <copy>/<path>`.
2. Where this machine can, run the repo's typecheck, its lint and the tests beside the changed files in the copy, each
   through the slot script: `bash "${CLAUDE_PLUGIN_ROOT}/skills/improve/scripts/slot.sh" <slots> <seconds> <command>`,
   where `<slots>` is an empty folder that you made in the scratch folder. A file whose checks fail gives no finding.
   Say in the report which checks couldn't run.
3. Delete the copy.

The plugin's Stop hook may block once: it noted the agent's saves for your session, and it runs `check:fast` in the
copy, whose lint fails without git. Fix nothing there. Say that the folder is a copy. The next stop with the same
output goes through.

## What survives

Read every hunk in Step 3. Drop one that:

- only restyles;
- a decision in the corpus covers;
- changes a comment and nothing else;
- has a result that you can't see to be the same by reading, when no test pins it.

What is left in a file is one finding with the lens `simplification` and its numbers: the lines before and after, and
what went away. A file with fewer than 15 changed lines left, added and removed together, is no finding. It gets a
line under **Watch** at most. "Nothing worth a brief" is a result, and the report says it.

The risks the agent saw go to the raw findings, each under the lens it fits, and are vetted like a finder's.

## The report's line

One line, under the scope line, in one of these shapes:

```
**Simplification:** 4 files read, 3 of 11 hunks kept
**Simplification:** skipped, no file qualifies
**Simplification:** skipped, code-simplifier is not installed: /plugin install code-simplifier@claude-plugins-official
```

## A picked simplification

It becomes a brief of its own, one per file or per group of files that change together, in the format of Step 6. The
diff lies outside the repo and the copy is gone by then, so save the kept hunks in the scratch folder before you delete
it, and let the brief carry the changes itself:

- each change with its path and lines, at most 12 lines quoted, and what they become;
- under `## Acceptance`: every test that was there passes unedited, and the repo's check exits 0;
- `**Builder:** Sonnet`.

In a sweep over several repos, [`sweep.md`](sweep.md) says who runs the phase and where the draft goes.
