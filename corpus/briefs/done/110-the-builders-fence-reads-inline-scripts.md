# Task 110: The builder's fence reads inline scripts

**Depends on:** none.

**Builder:** Opus: a reader of code in several languages, with many cases.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 from [the context-mode research](../../wiki/context-mode-2026-12.md), idea 3, on the owner's yes. Line
numbers are from that day.

## Context

The hook stops a builder's `git push`, `pkill` and `cat .env`, also inside `bash -c` and a heredoc given to a shell. It
doesn't look into a script for another language. Tried on 2026-12-22 in builder mode, these pass:

- `python3 -c "import subprocess; subprocess.run(['git','push'])"`
- `python3 -c "print(open('.env').read())"`

**Nobody has done it yet.** In 14 days agents wrote about 3,300 inline Python and Node scripts, and none of them pushed,
killed a process or opened a `.env`. So this is a precaution, and it may cost no false alarm. It is the last of the three
briefs from that page.

A prototype of the rules below caught seven bad commands of seven, passed five harmless ones, and stopped **none** of the
3,296 real scripts.

## Decisions

All settled. None is open.

- **What counts as an inline script:** the text after `-c`, `-e`, `-p`, `--eval` or `--print`, and a heredoc or here-string,
  given to `python`, `node`, `bun`, `deno`, `perl` or `ruby`. A script in a file isn't read, as with `bash steps.sh` today.
- **Only its string literals are read,** never its comments or its code. No parser for each language: quotes, triple quotes,
  backticks and backslashes are enough.
- **A literal is a command when it is the first argument of a call that starts a process:** `run`, `call`, `Popen`,
  `system`, `popen`, `check_call`, `check_output`, `getoutput`, `exec`, `execSync`, `execFile`, `execFileSync`, `spawn`,
  `spawnSync`. The literals after it, with only commas, brackets and spaces between, are its arguments, so
  `['git', 'push']` and `spawnSync('git', ['push'])` both read as `git push`. The command then goes through the same
  rules as any other.
- **A literal that as a whole is the path of a `.env` file is stopped,** wherever it stands, by `isEnvPath`, the function
  the shell part uses. `.env.example` passes, and so does a sentence with `.env` in it.
- **A text that only mentions a command passes:** `print('never git push')` and `s.replace("run git push", "x")`.
- **A command put together while the script runs stays out of reach.** The fence is against a mistake, not against intent.
- **The modes that act** (`builder`, `writer`, `capturer`) get it. The read-only ones refuse such scripts already.
- **A script the reader can't follow passes,** like a command it can't read does in these modes today.
- It is a minor release.

## Files you OWN

- `hooks/agent-guard.mjs` (`commandsOf` at line 304, beside the shells, and the builder's half), `hooks/hooks.test.mjs`

## Files you must NOT touch

- The read-only half, `agent-sources/`, the other hooks.

## What to do

1. Tests first: the two commands above, `os.system("pkill -f vite")` in a heredoc, `execSync('git push origin main')`,
   `spawnSync('git', ['reset', '--hard'])`, `Path("server/.env.local").read_text()`, `new URL('../../.env', …)`. Then those
   that must pass: the three texts above, `.env.example`, `process.env.HOME`, `subprocess.run(['git', 'status'])`, and a
   Python script that writes a source file with `"../../.env"` inside one long string.
2. The reader of literals, then the two rules.
3. Run the hook over the inline scripts of the agent runs on the machine, and print counts only.

## Acceptance

- [ ] Every command of step 1 is stopped or passes as listed, and each new rule has a test that fails without it.
- [ ] The outcome note says how many real scripts were read and lists each one that is now stopped, without its content.
- [ ] The hook takes at most 5 ms longer on a script of 200 lines. Quote the measurement.
- [ ] `npm run check` exits 0.

## Owner steps

- After the plugin update, `node scripts/install-agents.mjs` for the user-level copy.

## Outcome (2026-12-23)

Built in v0.103.0. All 49 commands the tests want stopped pass the old hook and are stopped by the new one. Each rule was
then broken once in a copy, and a test failed each time.

**Real scripts:** 3,460 inline scripts in 421 agent runs of 14 days were read (3,299 Python, 155 Node, 6 Perl). None is
newly stopped, so there is none to list. 29 commands among them were stopped by the older rules already. In an earlier
count the same day, 13 calls started 27 commands the reader could follow, and all of them passed.

**Time,** 200 runs each, medians, on a busy machine:

- 140 real scripts of 150 to 250 lines, the whole hook with the start of Node: 0.7 to 2.5 ms longer over five rounds.
- A made-up script of 200 lines that starts a command on every eighth line, inside one process: 0.2 ms longer, 0.5 ms
  under load.
- The same made-up script, the whole hook: 3.5 to 9 ms longer, so this one can pass the 5 ms. About 4 ms of it is one
  garbage collection that the old hook ends just before. It starts 25 commands, and the 13 real calls had 27 together.

Settled while building:

- The scripts are read in `decide`, after `commandsOf`, so that a read-only agent gets the same answer as before.
- A call without brackets counts in Perl and Ruby, where `system "git push"` is the usual form. Python shares that
  reader and has no such form; JavaScript needs the bracket.
- A heredoc is a script only when the interpreter has no other one. Beside `-c`, or given to a script in a file, it is data.
- When the first literal has a space in it, it is a line for the shell, and the literals after it are added to that line.
- A path with a space in it isn't seen as a `.env` file.

Out of reach, beyond a command put together while it runs: `deno eval`, a script piped in, backticks that run a command in
Perl or Ruby, a line of JavaScript with a lone quote in a regex, and an interpreter behind a tool the hook doesn't unwrap,
such as `mise exec --` (27 of the real calls). A `git push` behind that tool passes in the shell as well.

`claude plugin eval` was not run: no front-door skill changed.

Owner steps: the plugin update to 0.103.0, then `node scripts/install-agents.mjs`.
