# Task 113: The fence reads behind `mise exec`

**Depends on:** none. Not at the same time as 112, which works in this repo too.

**Builder:** Sonnet: seven small, separate rules in one file, each with its cases written out below.

**Before you start:** run `brief-board guide`.

Filed 2026-12-23 from the outcome and the review of [task 110](../done/110-the-builders-fence-reads-inline-scripts.md).
Each case below was tried on 0.103.0 in builder mode that day, but for 5 and 6, which were read in the code.

## Context

The fence stops a builder's `git push` and `pkill`, in a shell and in an inline script. `mise exec -- git push` passes:
`commandsOf` doesn't know that `mise exec --` starts the command after it. Builders are told to put that prefix in front of
their npm and node commands, so it is the most used way around the fence, and nobody chose it.

The reader of inline scripts has a few loose ends too. None let a real script of the last 14 days through, and none stopped
one.

## Decisions

All settled. None is open.

1. **`mise exec` and `mise x` are unwrapped** like `env` and `sudo`: options and tools (`node@26`) are skipped up to `--`,
   and the rest is the command. With `-c` or `--command` the value is a shell line.
2. **Perl and Ruby need a statement's start before a call without a bracket:** the start of the script, `;`, `{`, a new line,
   `and`, `or`, `=`. Today ``perl -pi -e 's/run `git push`/run `git commit`/' README.md`` is stopped, and it only edits text.
3. **`kill` in a script with a value put in while it runs** (`os.system(f"kill {pid}")`) passes. The fence can't read the
   number, and in a script it is mostly the script's own child. A literal number goes on being checked.
4. **`.exec(` after a regular expression isn't a process:** `/git push/.exec("git push origin")` passes.
5. **What a script does to the folder ends with the script.** `python3 -c 'os.system("cd /tmp && ls")'` moves the folder that
   the next command of the same line is judged by. Afterwards it is put back, and for `bash -c` too.
6. **The reader has its own `try`.** When it throws, the shell's commands are still judged. Today a plain `git push` on the
   same line would pass with it.
7. **Three more forms are read:** `--eval='…'` with an equals sign, `-c'…'` and `-e'…'` without a space, and
   `python3 /dev/stdin` with a heredoc.

One repair beside the fence: `verify-brief`'s `blankCode` loses its place in a test file full of nested quotes, and counted
six tests of `hooks/hooks.test.mjs` as newly skipped where none is. The file at `914eed8` against `1ccbba4` shows it.

A patch release.

## Files you OWN

- `hooks/agent-guard.mjs`, `hooks/hooks.test.mjs`
- `scripts/verify-brief.mjs` (`blankCode`) and its test

## Files you must NOT touch

- The read-only half of the hook, `agent-sources/`, the other hooks

## What to do

1. Tests first: each case above, and its harmless neighbour (`mise exec -- npm test`, `mise exec node@26 -- node a.mjs`,
   `perl -e 'system "git status"'`).
2. The seven rules, then `blankCode`.
3. Run the hook over the real commands of the last 14 days, as task 110's outcome describes, old against new. List every
   command that is newly stopped or newly let through.
4. The version, the history, the log.

## Acceptance

- Each numbered rule has a test that fails without it.
- Step 3's list holds no ordinary work that is newly stopped.
- `verify-brief` reports the tests of `1ccbba4..914eed8` as held.
- `npm run check` exits 0.
- **Owner:** the plugin update, then `node scripts/install-agents.mjs`.

## Outcome (2026-12-23)

Built in v0.104.1, the commit ending in `(brief 113)`. Each of the seven rules had a test that failed on 0.104.0 before the
code was written, and so had `blankCode`.

**Real commands:** 39,335 Bash calls of 429 agent runs of 14 days went through the old hook and the new one, in builder
mode and in order, the work project left out. 2,893 of them name `mise exec`. **No command changes its answer:** none is
newly stopped and none newly let through, so there is no list. The old hook stopped 269 of them, for the same reasons.

**Time,** a made-up script of 200 lines, the whole hook in fresh processes, 200 runs each, medians, on a loaded machine:
with 25 commands in it, 81.7 ms before and 82.7 ms after, then 50.9 and 51.0; with none, 56.2 and 56.5, then 63.7 and 64.8.

**`verify-brief`:** `1ccbba4..914eed8` is now held (cases 50 to 54, assertions 174 to 181). Before, it counted 4 and 26
cases there. Over the repo's test files two counts changed, both now equal to the number of `it(` lines.

Settled while building:

- `mise` stays a command of its own beside the one it starts, so a read-only agent is refused as before: `mise exec`
  installs a tool that is missing.
- `Kernel.system "…"` counts as a call at a statement's start: the receiver belongs to the call.
- `-c'…'` and `-e'…'` count as a script when something in them isn't a letter, so `-cw` stays a cluster of switches.
- The script's own `kill` is a target with `$`, `%` or `{` in it. A shell's `kill $PID` is judged as before.
- `blankCode` reads nested templates and regular expressions, and takes a quote stuck to a word for an apostrophe.

After the audit, `do`, `then`, `else`, `begin` and a Ruby block's `|i|` count as a statement's start too, with five cases:
the old hook stopped `3.times { |i| system "git push" }`.

What the rules now let through, as decided: a Perl or Ruby call without a bracket after `if`, `unless`, `||`, `&&` or `!`,
after another word (`puts system "…"`, `return system "…"`) or an open bracket, and `kill $(pgrep …)` inside an inline
script. A shell's own is still stopped.

Still out of reach: an interpreter or a `git push` behind a wrapper script or a tool the hook doesn't unwrap, and the
folder that `mise -C` or `env -C` moves to.

`claude plugin eval` was not run: a patch.

Owner steps: the plugin update to 0.104.1, then `node scripts/install-agents.mjs`.
