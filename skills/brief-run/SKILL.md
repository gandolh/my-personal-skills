---
name: brief-run
description: Works through the open briefs of one or more repos. Shows the queue, sends one builder per repo up to an agent cap, verifies each result and stops with a resume queue. Use when the user says "work on the briefs", "take the todo briefs", "build all the briefs", "run the backlog", "continue the briefs", "resume the run", "max N agents" or "wrap it up". Not for one brief named by its number (corpus-flow) or a task with no brief (plan-split-dispatch).
---

# Brief run: start, send, take back, wrap up

You are the controller. The briefs already are the chunks: you order them, send them
out, verify what comes back, and write down where the run stands. Builders do the edits.

A run has four moments, and the user's message can land in any of them. "Work on the
briefs" and "continue the briefs" start at 1. "Wrap it up" is 4. In a fresh session, read
where things stand first (1, steps 1 and 2), and still send no builder.

Order, size and the agent cap in full: [`references/sending.md`](references/sending.md).
The gate on a result, pass by pass: [`references/the-gate.md`](references/the-gate.md).

## The ledger

`RUN.md` in the run's folder, one folder per run. `~/.claude/brief-run.md` says where run
folders go; without it, make a dated folder beside the repos. Never put it inside a repo or
in a session's scratch folder, which does not survive a restart. It holds, in this order:

- what the user asked for, in their words, and the cap;
- the queue;
- one dated line per event, with the time from the clock: a brief sent (with the repo's
  base commit), a result back, a gate's verdict, a push, an answer from the user, a ruling
  a later session would otherwise have to guess at;
- the resume queue, last.

Write each line when the event happens. A session can die at any moment, and the next one
has only this file.

## 1. Start or resume

1. **Read where things stand.** `~/.claude/brief-run.md`, if it is there: what is true on
   this machine. The last run's ledger, or the newest `resume` entry in `corpus/log.md`.
   The board, if the repo uses one: which tickets are in progress, and which runs nobody
   holds any more.

   Claude Code runs copies of this library, and they can be older than it. Where
   `brief-run.md` names the library's checkout, run two checks from that checkout, never
   from `${CLAUDE_PLUGIN_ROOT}`: that is one of the copies, and it can't tell that it is old.
   `node scripts/check-installed.mjs` compares the plugin,
   `node scripts/install-agents.mjs --check` the agents and their guard. Write what they say
   into the ledger. Where no checkout is named, skip both without a word.
2. **Check it before you act on it.** Run `git status` and `git log` in each repo the
   ledger names, and compare. Infer no approval that isn't in writing. A ledger that
   doesn't end with a resume queue belongs to a run that was cut off: rebuild the queue
   from its last lines, the repos and the board, and write it there before you send
   anything.
3. **Build the queue.** Only `corpus/briefs/todo/` is the backlog. A brief in `blocked/`
   is not in the queue, and neither is one that depends on it: report it with its
   condition. Never move a file out of `blocked/` without the owner (`corpus-flow` §2b).
   When a brief waits for a drawing that nobody has made yet, making it is your work, not a
   builder's (`draw-first`): show the owner all the drawings of the run together.
   Order the rest by each brief's *Depends on*.
4. **Show the queue and the cap in one message,** one lane per repo, then what waits:

   ```
   Cap 3.  shop 14 → 15 (opus)  ‖  site 08+09  ‖  api 21
   Waits:  site 10 (on api 21), shop 16 (blocked: the vendor's answer)
   ```

   When a check of step 1 exited with 1 or 2, the message says what it printed and names
   the owner's two commands: `claude plugin update personal-skills@personal-skills-marketplace`,
   then `node scripts/install-agents.mjs` in the checkout. Level copies add nothing to it.
   The run installs nothing: that would swap the guard under agents that are at work.

   Then wait for a yes. Don't ask when you have one: the user said "just go", named the
   briefs, answered `go` to `orchestrate`'s Route Plan, or skipped that plan (its hard gate
   says what counts as a skip). After it, run through the whole queue without asking again
   at each brief.

## 2. Send

1. **Read the usage first,** if `brief-run.md` names a file with what is left. With under
   10% of the week or of the five hours left, send nothing new and go to 4. A run once hit
   the weekly limit in the middle of a brief, and its check, push and wrap-up were lost.
2. **Count the running agents** before every dispatch and every resume, auditors
   included. At most 3 at once, or the number the user set.
3. **One builder per repo at a time.** A `brief-builder` commits, and stops on a dirty
   tree, so a run gets its parallel work from the repos.
4. **Size it.** Split a brief you expect to pass about 100 builder calls at its own steps,
   as "part N of M". Give several small briefs of one shape to one builder.
5. **Pick the model:** sonnet, unless the user named another model for builders in this
   session. A brief's **Builder** line that names one is told to the user, not followed. Opus
   needs a senior criterion from `plan-split-dispatch` step 2, named in the prompt.
6. **Put only what is new today in the prompt:** the repo, the brief, the board author
   name, the scratch folder, the attribution lines, the user's answers since the brief was
   written, and the **Handoff for dependents** of each brief it builds on, pasted in. The
   standing rules are in the `brief-builder` agent and the machine's in `brief-run.md`:
   repeat neither. Where the agent isn't installed (`scripts/install-agents.mjs`), send
   `general-purpose` with `${CLAUDE_PLUGIN_ROOT}/agent-sources/brief-builder.md` to follow.
7. **Say it in one line:** what went out, what runs, what is next. The same line at every
   hand-back, and one when a long wait has nothing new.

## 3. Take back

1. **"Part N of M" is not a finished brief.** A fresh builder gets the hand-off note and
   the steps that are left. The gate runs after the last part.
2. **Run the gate yourself.** The builder's "tests pass" is not evidence.
   `node ${CLAUDE_PLUGIN_ROOT}/scripts/ship-brief.mjs <repo> <base>`, with the base from
   the ledger. When it says the auditor is due, send `brief-auditor` and pass its first
   line back as `--audited`. Where the project uses brief-board, run
   `brief-board visit <ticket> brief-auditor` as you send it and
   `brief-board leave <ticket> brief-auditor` when it hands back or you stop it. Skip both
   with no board, no ticket, or a board that already failed in this session. Add `--push`
   only when the user asked for pushes.
3. **Read the risky diffs** (auth, tokens, personal data). A brief flagged for those gets
   the built-in `/security-review` too.
4. **Check the closeout by the files, not the commit message:** the brief is in `done/`
   with its outcome note, and `log.md` has its entry. When the brief has a `**Drawing:**`
   line, do the last step of `draw-first`. File each "Noticed, not touched" item
   as a corpus todo, not a fix.
5. **A failure goes back with the exact error,** as a changed prompt, never the same one.
   After two failed attempts it is the user's call: leave the brief in the queue with what
   was tried. Never send a brief before each one it builds on has passed the gate.
6. **Write the ledger line,** then go back to 2 for the next brief. With nothing left that
   can be sent and nothing running, go to 4.

## 4. Wrap up

The user asked for it, the usage ran low, or the queue has nothing left to send.

1. **Send no new builder.** First write the resume queue as it stands, so that a session
   cut off from here on still leaves one.
2. **Let the running builders finish,** or, when there is no time, ask each to stop at a
   clean point: commit what passes, write its hand-off note, stop its processes. Take back
   each one as in 3.
3. **Make the deploy list.** When the run leaves deploys for the owner, dispatch
   `owner-steps` (read only). It works on no ticket, so it gets no `visit`.
4. **Check the memory:** if you keep notes on briefs, run
   `node ${CLAUDE_PLUGIN_ROOT}/scripts/check-memory.mjs <memory folder> <workspace folder>`
   and correct what it names.
5. **Bring the resume queue up to date,** last in the ledger, also when it is empty:
   - the date and time from the clock, and "claims below may have moved on";
   - the briefs left, in order, each with its model, its hand-off note and what it waits for;
   - `git status --short` in each repo touched, and each check command with its result;
   - the deploy list and the questions that wait for the owner.

   A run in one repo also gets a `resume` entry in that repo's `corpus/log.md`
   (`corpus-flow` §4), without the ledger's path: the `SessionStart` hook shows it to the
   next session.
6. **Send the message.** Its first line says what happened and its last what the owner does
   next. Read only those two before you send it. If they don't say it, rewrite them. Then
   stop, and start nothing else.
