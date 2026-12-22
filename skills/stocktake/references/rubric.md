# The rubric

Each skill is scored on six items. A skill that passes an item produces no finding
for it. Scores are not summed: the page ranks findings, not skills.

## What is measured, and how

| Fact | Source |
|---|---|
| The plugin's always-on cost (descriptions and `when_to_use`, in every session) and each skill's on-invoke cost | `claude plugin details personal-skills` (Claude Code reports estimates) |
| The same per skill, from the tree, before an install | `scripts/measure.mjs` (characters divided by 2.7; across the library that ratio ranged 2.6 to 3.1 against the figures above) |
| Description and listing length, name rules, frontmatter | `scripts/check-skills.mjs` and `measure.mjs` |
| The tokens up to a skill's last load-bearing rule | `node measure.mjs --upto <SKILL.md> "<text of the last rule>"` |

Two facts from Claude Code's skills documentation set the limits:

- After auto-compaction **each re-attached skill keeps only its first 5,000
  tokens**, within a shared 25,000-token budget. A rule past that point is gone in
  exactly the long runs where it matters.
- `description` plus `when_to_use` is cut at **1,536 characters** in the listing.
  This library's own limit for `description` alone is **1,024** (brief 21).

## 1. The description

- It opens with what the skill does, then the phrases a user says (triggers), and
  names the skill's boundary ("Not for ...") when a neighbour overlaps.
- `description` is at most 1,024 characters, and `description` plus `when_to_use`
  at most 1,536.
- It is specific. A description that would also fit three other skills is a finding.
- It says what the skill does and when to use it. A description that retells the
  skill's steps is a finding: the steps belong in the body.
- It has no emphasis words. Always-on cost counts: report the five largest, with
  what trimming a third of each would save.

## 2. Body size and push-down

- The load-bearing rules (the ones whose loss changes behaviour) sit in the first
  5,000 tokens. For a skill whose total is past that, find the last load-bearing
  rule and measure its position with `measure.mjs --upto`.
- Detail that is only needed in one branch lives in `references/`, linked from the
  line that needs it.
- `check-skills` fails a first-party body past 300 lines. A vendored one past that
  is a note: the owner decides whether to split it locally.
- A first-party skill more than 10% larger than in the last stocktake page's size
  table is a finding: name what grew. A skill grows one appended rule at a time,
  and each one read alone looks worth keeping. A page with no size table (the first
  run) records one and reports no growth.

## 3. Numbered rules with checks

- A skill that states conventions states them as numbered rules, each with its
  reason and what enforces it (a script, a lint rule, or review), as `base-ui`,
  `code-structure` and `house-style` do.
- A rule that nothing checks and no reviewer could is a finding.

## 4. Stale text

- A path, command, flag, version or count that the tree no longer matches. Verify
  each by looking: a link target exists, a script is where it is said to be, a
  pinned version is the one the repo vendors.
- Rules that contradict a recorded decision (`corpus/wiki/decisions.md`) or
  another skill.
- A relative link in a `references/` file that was written for `SKILL.md`'s folder.

## 5. Overlap

- Two skills whose descriptions would both fire on the same prompt, or whose bodies
  teach the same method. A deliberate pointer (one skill linking to the other as the
  owner of a method) is not overlap. Overlap is two copies of the method.
- Of two skills that could fire on the same request, each names the other in its
  "Not for" clause ("Not for X: use Y"). A clause only one side states is a finding.
  The clause names the other skill and its job, not that skill's trigger phrases,
  which can pull a request to the wrong skill.

## 6. Last seen used

- `scripts/usage.mjs` counts it from the owner's transcripts: Skill calls and typed
  commands for each skill, runs for each agent, with the dates of the calls. It prints
  names, counts and dates only.
- What it can't see: a skill read through an instruction ("follow the `codegraph`
  skill") or loaded by a hook leaves no Skill call, a new skill has had no time, and
  nothing before the window it prints.
- **Due** (loads by name only, no run for 60 days) and **agents with no run** are
  questions for the owner. A skill is a prune candidate only when it has no use
  **and** costs always-on tokens **and** nothing in the library points at it. An agent
  with no run usually has a caller that stopped sending it: name the caller.

## Advice to drop (check for these in first-party skills)

- Emphasis (IMPORTANT, ALL CAPS, repeated NEVER): "mostly makes Claude over-apply
  the rule".
- "Loop until done" and "think harder" with no bound. (A loop with a named
  exit, such as an approval gate, is fine.)
- Architecture written out in prose that Claude could read from the repo.

## Ranking

1. The whole listing over its estimated budget (`measure.mjs`'s total line), before
   any single description. Past the budget Claude Code drops the descriptions of the
   skills used least. The fixes are the owner's: shorter descriptions,
   `disable-model-invocation: true` for a skill only run by name, or `"name-only"` in
   their own `skillOverrides`.
2. Tokens paid in every session (descriptions), largest saving first.
3. A load-bearing rule past the 5,000-token cut of a skill that runs long.
4. Text that is wrong or contradicts a decision.
5. Overlap and unused skills.
6. Tidiness (a long body that loses nothing at the cut).

A vendored skill (named in `ATTRIBUTION.md`) is reported but its fixes are the
owner's call: the upstream is pinned and changed there.
