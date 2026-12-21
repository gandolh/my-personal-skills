# Writing skills and agent-facing text

The rules for text an agent reads: a `SKILL.md`, a `references/` file, an
agent's prompt, a `CLAUDE.md`. Text for people (a README, a docs page) follows
the `writing-guidelines` skill instead.

`npm run check` enforces the mechanical rules: name and description limits, a
first-party `SKILL.md` past 300 lines, dead links and `references/` pointers,
a machine path, username or domain added, and the version bump with its
`docs/history.md` paragraph. The rules below are the ones it can't check; a
person or `stocktake` reviews them unless a rule names its check.

The headings follow mattpocock/skills' guidance on writing for agents, written
fresh here.

## The rules

1. **The description is written for the agent deciding whether to load.**
   Say what the skill does, then when to use it with the phrases a user
   actually types, then what it is not for. Don't retell the skill's steps:
   they belong in the body. When another skill could fire on the same request,
   each names the other in its "Not for" clause, by its name and job.
2. **Hold the load-bearing rules in the first 5,000 tokens.** After
   auto-compaction a re-attached skill keeps only that much. Check:
   `node skills/stocktake/scripts/measure.mjs --upto <SKILL.md> "<last rule>"`.
3. **Split what the agent must hold from what it looks up.** Rules, order and
   stop conditions are held. Templates, syntax, tables and worked examples go
   in `references/`, linked from the step that needs them.
4. **Order by importance.** The rule that prevents the costliest mistake goes
   first, not last.
5. **Number the rules, and tie each one to a check or to "review".** A rule
   nothing can check is advice; say so.
6. **Give each step a completion criterion.** "Done when: one command goes
   red" beats "build the loop".
7. **Say where a file lives, once.** A pointer names the file and the section
   (`references/templates.md`, "Step 4"), never a copy of its text.
8. **Lead with the verb, in plain, direct English.** One instruction per
   sentence, absolute dates, no filler, no "simply", no praise. Run `unslop`
   over the draft.
9. **Prune.** Delete what the agent would do anyway, what a hook or check
   already enforces, and anything the last stocktake found unused.
10. **Fix it below the skill first.** When an agent gets something wrong, ask
    whether a clearer error, a flag, a check or a hook would stop it; text is
    the last resort. When text it is, edit the rule that should have held
    rather than appending a new one, and write the rule, not the story: the
    incident goes in the commit message. Check: `stocktake` flags a skill more
    than 10% larger than at the last stocktake.
11. **Write the procedure, not the workaround.** A step that can't be justified
    without naming a model, a model version or one agent's private tool name
    belongs in an issue or a memory note, not in a skill: it costs every other
    model turns. Name the capability ("run the focused test"), not one
    runtime's tool.
12. **A skill that tells an agent to run a CLI says how to run it unattended.**
    Name the non-interactive and machine-readable flags, the exit code for an
    empty result as distinct from an error, and a read-only or dry-run form for
    a first look. A tool that lacks those is optional: check for it and give a
    fallback.
13. **Credit what you adopt, and copy no text.** Ideas from a repo without a
    licence file are credited in `ATTRIBUTION.md` and written fresh.
