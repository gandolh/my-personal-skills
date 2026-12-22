# Task 84: The read-only hook sees writes inside a command

**Depends on:** none.

**Builder:** Opus: a shell reader with many cases.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 by an improvements sweep over the estate's repos. The code was read again before filing. Line numbers
are from that day.

## Context

Two agents, the auditor and the one that lists the owner's steps, may read and never write. A hook checks each of
their commands.

`hooks/agent-guard.mjs:450-500` knows redirects and the usual programs. Asked on 2026-12-22, it let these through:

- write a file: `awk '{print > "f"}' a`, `sed -n 'w out.txt' a`, `uniq a b.txt`, `echo hi >& out.txt`, `tree -o
  out.txt`, `xxd -r a b`
- run a program: `awk 'BEGIN{system("…")}'`, `sed '1e …' a`, `git -c diff.external=… diff`, `git grep -O… foo`, `rg
  --pre ./x.sh y`
- change the project: `npm audit --fix`, `git remote -v add o u`

These agents mean no harm. The hook is there for a mistake, and `sed`'s `w` or `>&` is an easy one to make.

## Decisions

All settled. None is open.

- **Refuse each of them, with a message that names the part** ("read only: sed's w command writes a file").
- **What only looks like one still passes:** `awk '{print $1}'`, `sed -n '1,5p'`, `uniq -c a`, `2>&1`, `git -c
  core.pager=cat log`. So `git -c` is judged by the key, against a short list of harmless ones.
- **A program in a file, such as `awk -f`, is refused.** The hook can't read it.
- **The hook stays a guard against mistakes.** The two agents' descriptions say so.

## Files you OWN

- `hooks/agent-guard.mjs` (the read-only half), `hooks/hooks.test.mjs`

## Files you must NOT touch

- The builder's half: task 85 has it. Build one after the other.

## What to do

1. Put the 13 commands and the five harmless ones into the test.
2. Add the rules.
3. Run the hook over the Bash commands of a few old auditor transcripts and see that none that was useful is refused
   now.

## Acceptance

- The 13 are refused, the harmless ones pass, and all existing tests pass unchanged. The repo's tests exit 0.

## Outcome (2026-12-22)

Built as decided. The 13 commands are refused with the part named, and the harmless ones pass. The hook now reads `awk` and
`sed` programs: it tells `print > "f"` from `$1 > 5`, and `s/a/b/w f` from `s/a/w/`.

- **Checked against the real programs.** About 20,000 random `awk` and `sed` programs ran in an empty folder, and the hook
  was asked about each. It refused every `awk` program that wrote. For `sed` one shape is left, a label with a `#` in it
  (`:l1#w f`).
- **`git -c`** passes for display settings (`color.*`, `log.date`, `core.quotepath` and the like), and for `core.pager` only
  with `cat`, `less`, `more` or nothing.
- **Step 3 was done on this session's own commands,** split into 1,774 parts: no answer changed. Old auditor transcripts
  were not at hand.
- The two agents' descriptions, in `agent-sources/`, say that the hook guards against a mistake.

Owner step: after the plugin update, `node scripts/install-agents.mjs`. If a useful read is refused in the auditor's next
runs, the message names the rule.
