# Task 170: The auditor's first line says what holds a push, and the gate reads it

**Depends on:** none

**Builder:** Sonnet. One line's shape in an agent, and its parsing in a script that has tests.

**Before you start:** run `brief-board guide`, and read `agent-sources/brief-auditor.md`, `scripts/ship-brief.mjs`
around its `--audited` flag with the tests, and the section on the auditor in
[agents-2026-12.md](../../wiki/agents-2026-12.md).

Filed 2026-12-29 from that research. Line numbers are from that day.

## Context

`brief-auditor` reports with a first line of `pass`, `gaps` or `unsure` (`agent-sources/brief-auditor.md:59`). The
controller hands that line to the gate as `--audited "<line>"`, and the gate prints it
(`scripts/ship-brief.mjs:279`). It reads nothing from it: any text lets the push through.

In the week of 2026-12-22 the auditor ran 50 times. 34 first lines started with one of the three words. The other 16
were a heading, "AUDIT:", "Verdict:", or a sentence such as "Nothing blocks the push."

What the controller needs from an audit is narrower than the three words. About 10 of the 50 reports named
something to repair before the push or before the deploy, each in its own wording, somewhere in the first
paragraph. `gaps` alone doesn't say whether a gap may go out.

## Decisions

All settled. None is open.

- **The first line has three fields and then one sentence:**

  ```
  gaps; push: ok; deploy: hold. The restore follows a link out of the home folder (finding 1).
  ```

  The first field is `pass`, `gaps` or `unsure`, as today. `push` is `ok` or `hold`. `deploy` is `ok`, `hold`, or
  `none` where the repo deploys nothing. No bold, no heading, nothing before it.
- **What `hold` means is written in the agent.** `push: hold`: the commits must not leave the machine as they are,
  because of a secret in them, or a fault that a later commit can't take back. `deploy: hold`: live data or live
  users would be harmed before a repair. An acceptance line that is unmet is `gaps`, and holds nothing by itself.
- **The auditor still never says that a check passes.** `hold` is its reading of the code, and the controller
  decides.
- **The gate parses the line.** `--audited` with a line of another shape stops the run and prints the shape.
  `push: hold` stops a run that has `--push`, with the auditor's sentence. `deploy: hold` never stops a push: the
  gate prints it as a line of its own, for the owner's steps.
- **`--audit-overruled "<why>"`** lets a push through a `push: hold`, and prints the reason. The controller uses it
  when the user said so.
- **The table and the findings below the first line stay as they are.**
- **`brief-run`'s gate page** names the three fields where it names the first line today
  (`skills/brief-run/references/the-gate.md:44`).
- **A minor version.** The gate refuses what it took before. No paid eval: no description changes, and `brief-run`
  starts as before.

## Files you OWN

- `agent-sources/brief-auditor.md` (the report section, and what `hold` means)
- `scripts/ship-brief.mjs`, `scripts/ship-brief.test.mjs`
- `skills/brief-run/references/the-gate.md`, the lines on the auditor
- The places that carry the plugin's version, `docs/history.md`, `corpus/wiki/status.md`, `corpus/log.md`

## Files you must NOT touch

- `hooks/`, the other agents, `skills/brief-run/SKILL.md`, `mods/`, `evals/`

## What to do

1. The parser as a function of its own in `ship-brief.mjs`, with tests: the three words, the two fields with each
   value, a line with bold marks around it, a line without the fields, an empty line.
2. The gate's three behaviours with tests on a temporary repo: another shape stops, `push: hold` stops a push,
   `--audit-overruled` lets it through and prints the reason.
3. The agent's report section.
4. The gate page's lines, the version, the history and the pages.

## Acceptance

- `--audited "gaps; push: hold; deploy: ok. A token is in the diff."` with `--push` exits as the gate's other stops
  do, pushes nothing, and prints the sentence.
- The same with `--audit-overruled "the token is a test value"` pushes.
- `--audited "Nothing blocks the push."` stops with the shape the line must have.
- Each of those three is a test that fails when its rule is taken out.
- A reader who has only the agent's text can say when `push` is `hold` and when a gap is only `gaps`. The outcome
  quotes the lines.
- `npm run check` exits 0. Deploy step: none. Owner steps: update the plugin, then run the installer.

## Outcome (2026-12-30)

Built as specified, v0.113.0, in the commit that ends in `(brief 170)`. No real auditor ran. The line's shape is covered
by the gate's tests, with invented lines, and by reading the agent's text.

- **The parser** is `readAudit` in `scripts/ship-brief.mjs`. It gives the three fields and the sentence, or nothing for a
  line of another shape. The sentence is required, because the gate shows it as the reason.
- **A line of another shape** stops the run before the repo's checks start, with exit 1. So nobody waits for a gate that
  can't end in a push. An empty line is a wrong call, exit 2, as before.
- **`push: hold`** stops a run with `--push`, also when the gate itself had not asked for an auditor. Without `--push`
  the last line says "Held" and the sentence, where it would have said "Ready".
- **`--audit-overruled "<why>"`** prints the reason and lets the push through. It does not stand in for the auditor: when
  one is due and `--audited` is missing, the push still stops.
- **`deploy: hold`** is a line of its own with the sentence, and the push goes on.

**The tests.** Each works on a temporary repo and pushes to a bare repo beside it. Eight failed before the code was
there. The test of `deploy: none` could not, because the old gate took any line. Then each rule was taken out once:

| Rule taken out | Test that failed |
|---|---|
| Another shape stops | "stops on an auditor's line of another shape, before the checks run" |
| `push: hold` stops a push | "stops the push on push: hold, until the user overrules it", "heeds push: hold on a brief that needed no auditor" |
| `--audit-overruled` lets it through | "stops the push on push: hold, until the user overrules it" |
| `none` is a value of `deploy` | "takes deploy: none from a repo that deploys nothing", "has three fields and a sentence" |
| `deploy: hold` is printed | "prints deploy: hold for the owner, and pushes all the same" |

Two older tests passed `--audited pass`. The gate now refuses that, so they pass a whole line.

**What a reader of the agent's text alone finds:**

- When `push` is `hold`: "It is `hold` only when the commits must not leave the machine as they are: one of them has a
  secret in it, or a fault that a later commit can't take back."
- When `deploy` is `hold`: "It is `hold` when live data or live users would be harmed before a repair."
- When a gap is only `gaps`: "An unmet acceptance item is `gaps`, and holds nothing by itself."
- Who decides: "`hold` is your reading of the code. The controller decides." The rule under it, "Never say a check
  passes", is unchanged.

**Acceptance.** The three calls it names are in the tests with those lines. `npm run check` exits 0.

Deploy step: none. Owner steps: `claude plugin update personal-skills@personal-skills-marketplace`, a restart of Claude
Code, then `node scripts/install-agents.mjs`.
