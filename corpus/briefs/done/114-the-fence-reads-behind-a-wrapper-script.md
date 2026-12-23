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

## Outcome (2026-12-23)

Built in v0.104.3, the commit ending in `(brief 114)`. After a first version the session that runs the briefs added a step: read
a program that stands in a variable, because `H=heavy.sh; $H git push` is how builders really call the script. All 63 newly
stopped cases of the tests pass on 0.104.2. One more test takes a stopped command for each program of the set and wants the
same answer behind `heavy.sh`. Each part of the rules was then broken once in a copy, and a test failed each time.

**A variable is read** when it is the program's word, or the first word given to a script, and an earlier command of the
same shell set it: `H=…`, or behind `export`, `readonly`, `local`, `declare` and `typeset`. The last value counts, and
without quotes it is split at spaces. What a subshell, a pipe's part, the background or `bash -c` sets stays there. A loop's
variable, `read`, `H+=`, `${H:-x}`, a value from `$(…)` and one from another call are not judged, as before. Variables among
the other words stay as they are, so `kill $pid` keeps its answer.

**Real commands:** 20,489 Bash calls of 384 agent runs of 14 days went through 0.104.2 and the new hook, in order, the work
project left out. The new hook reads more in 1,714 of them. 728 start a program from a variable that it can read, 669 of
these a `.sh` file.

- **Builder:** 141 stopped before. **Three are newly stopped,** `$H docker build …`, all from one run. With the script
  written out they are stopped now too, and without it they were before. None is newly let through.
- **The capturer's mode,** on the same calls: the same three. **The brief writer's mode:** three calls that builders made and
  that write a file through a variable (`$C sh -c 'cp …'`), which a writer may not do.
- **The two read-only modes:** no change. A program in a variable is refused as before, also when its text is harmless.

A wider run took 120 days and the main conversations too: 114,890 calls, 13 newly stopped. Nine are image builds, three a
`DROP` or a `TRUNCATE` through `$M -e`, one a `docker builder prune` through `$D`. All 13 are what the rules stop when the
program is written out.

**A line that sets one variable hundreds of times** took up to 8 seconds, and the hook has ten. The audit found it. Only the
last eight sets before a call are looked at now, and a line with 750 of them takes 0.7 seconds.

**The count of brief 113 (39,335) is about twice the real one:** a transcript holds most calls twice, under the same id.
Here each call is counted once. What 113 found stands.

**A script that runs its arguments in a container** (`in-container.sh kill 12`): no real command starts a `kill`, a `pkill`
or a `git push` through one, in either run. So the rule for `kill` stays on behind every script, and the two aren't told
apart. `docker exec <name> kill 12` still passes.

**Time,** the whole hook in fresh processes, 200 runs each, medians in ms on a loaded machine, before and after:

- the 200-line script of brief 113 with 25 commands in it: 54.2 and 54.4, 58.6 and 58.9, 55.2 and 55.9; with none: 56.1 and
  56.7, 51.7 and 51.6, 41.7 and 41.7;
- a shell script of 200 lines that calls `$H` on 25 of them, which wasn't read before: 47.1 and 50.8, 62.9 and 70.6, 50.5
  and 55.6;
- one ordinary line (`H=…; cd app && $H mise exec -- npx vitest …`), the judging alone: 3.0 and 3.6.

Settled while building:

- A program's name with nothing behind it is a plain word (`count.sh git`, `which.sh pkill`), unless the call has a heredoc,
  as `heavy.sh bash <<'EOF'` has.
- A program may stand with its path when that is a `bin` folder (`/usr/bin/git`). `sync.sh infrastructure/docker build`
  names a folder and passes.
- A script given to a script (`heavy.sh ./slot.sh 2 git push`) is read through both. 299 real calls have that form.
- A value that is a path keeps its name when its folder is unknown: `H=$HOME/tools/heavy.sh` and `H=$(pwd)/heavy.sh` are
  read as `heavy.sh`.
- `flock` and a variable stay a command of their own beside the one they start, as `mise` does, so a read-only agent is
  refused as before.
- `bash -euo pipefail <<'EOF'` is read like `bash <<'EOF'`: `pipefail` was taken for a script.
- `heavy.sh npm --prefix <dir>` counts the folder as one the run works in, as `npm --prefix <dir>` does.

What the rule could stop wrongly, though no real command does it: a script with a subcommand named after a program and a
word behind it, as `dev.sh kill web`.

Still out of reach: a variable inside a line of its own (`bash -c "$N git push"`, `eval "$C"`; 28 real calls have an `eval`
of a variable), one that a script or a sourced file sets, an array, a wrapper that isn't a `.sh` file, an option's value
before the program (`run.sh --name web -- git push`), and the tools decision 7 names.

`claude plugin eval` was not run: a patch.

Owner steps: the plugin update to 0.104.3, then `node scripts/install-agents.mjs`.
