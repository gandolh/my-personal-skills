# Task 114: The fence reads behind a wrapper script

**Depends on:** none. Not at the same time as 108, 109 or 111, which work in this repo too.

**Builder:** Opus: one rule by shape, where the cost of a wrong one is ordinary work that is stopped.

**Before you start:** run `brief-board guide`.

Filed 2026-12-23 from the audit of [task 113](../done/113-the-fence-reads-behind-mise-exec.md). The owner's answer, the same
day: yes to a small brief that lets the fence read behind the script for heavy work. Each case below was tried on 0.104.2 in
builder mode that day.

## Context

The machine's notes tell builders to run heavy commands through a script that waits for room and lowers their priority:
`heavy.sh npm run check`. The fence takes that script for the command, so what comes after it isn't judged.
`heavy.sh git push`, `heavy.sh bash -c 'git push'`, `heavy.sh pkill node` and `heavy.sh mise exec -- git push` all pass.
`nice -n 10 git push`, which is all that the script does in the end, is stopped.

In the agent runs of the last 14 days that script stands in front of more than 1,400 commands: `bash` 503 times, `mise` 293,
`npm` 272, `node` 123. Other scripts are called the same way, one that takes a number first (`slot.sh 2 npm test`) and one
that runs its arguments in a container.

## Decisions

All settled. None is open.

1. **A wrapper is known by its shape, not by its name.** The program is a file that ends in `.sh`, and its first argument
   that isn't an option, a number or `NAME=value` is the name of a program. The words from there on are a second command. No list
   of names: the plugin is public and the scripts are not in it, and the next machine's script has another name.
2. **"The name of a program"** means one that a rule of the acting modes judges (`git`, `pkill`, `kill`, `docker`, `rm` and
   the rest) or one that the reader already looks behind (`bash`, `mise`, `env`, `nice`, `node`, `python3` and the rest). It
   is one set, built from the lists the hook has. `push.sh repo go` and `walk.sh home` have no such word and stay as they are.
3. **The script stays a command of its own beside it,** as `mise` does, so a read-only agent is refused as before.
4. **`bash heavy.sh git push` and `sh ./heavy.sh git push` are the same call** and are read the same way.
5. **Not only the first word counts for a shell line:** `heavy.sh bash -c '…'` goes through the reader that is there.
6. **Three small forms beside it:** `mise --log-level debug exec -- git push` (an option of mise with a value),
   `mise exec -qc 'git push'` (`c` at the end of a cluster, its value in the next word), and `flock <file> git push` with
   `-n`, `-x`, `-w <seconds>` and `-c '<line>'`.
7. **Out of reach, on purpose:** what a script does inside itself, a command that a script puts together, and other tools
   that start one (`watch`, `parallel`, `find -exec`). The fence is there for a mistake, not against intent, and nobody used
   these for a push.

A patch release.

## Files you OWN

- `hooks/agent-guard.mjs`, `hooks/hooks.test.mjs`

## Files you must NOT touch

- The rules themselves, the read-only half of the hook, `agent-sources/`, the other hooks

## What to do

1. Tests first, each with its harmless neighbour. Stopped: the four calls of the Context, `./tools/heavy.sh git push`,
   `HEAVY_WAIT=300 heavy.sh git push`, `slot.sh 2 git push`, the two calls of decision 4 and the three of decision 6. Passing:
   `heavy.sh npm run check > log 2>&1; echo $?`, `heavy.sh mise exec -- npx vitest run a.test.ts`,
   `heavy.sh bash -c 'npm run build && npm test'`, `commit.sh "git push is the controller's"`, `lint.sh git-hooks`,
   `heavy.sh git status`, and a script that takes a program's name as a plain word (`count.sh git`, `which.sh docker`).
2. The rule, then the three forms.
3. Run the hook over the real commands of the last 14 days, old against new, as the outcomes of 110 and 113 describe. Print
   only the commands that change their answer. An ordinary command that is newly stopped is a fault in the rule: find what
   sets it apart and write that down as a test. Leave the private work project out, and delete the copies.
4. Time the hook in fresh processes before and after, as 113 did.
5. The version, the history, the log. `corpus/wiki/` where it says what the fence can't see.

## Acceptance

- Each case of step 1 has a test, and the stopped ones fail on 0.104.2.
- Step 3's list holds no ordinary work that is newly stopped.
- The hook isn't slower than before by more than the noise.
- `npm run check` exits 0.
- **Owner:** the plugin update, then `node scripts/install-agents.mjs`.
