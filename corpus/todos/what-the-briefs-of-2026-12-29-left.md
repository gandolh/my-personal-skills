---
title: What the briefs of 2026-12-29 left
created: 2026-12-29
status: open
tags: [brief-run, mods, libraries]
---

# What the briefs of 2026-12-29 left

Noticed while tasks 160, 163 to 165 and 167 to 170 were built and checked, and not mended there. Each is small; none is urgent.

## The builder and the run

- **A builder sent as `general-purpose` meets a variable nobody fills in.** Since task 165 the builder reads a skill
  as a file from `${CLAUDE_PLUGIN_ROOT}/skills/<name>/SKILL.md`, and `scripts/install-agents.mjs` writes the real
  folder into the installed copy. Where the agent isn't installed, `skills/brief-run/SKILL.md` sends
  `general-purpose` with `agent-sources/brief-builder.md` to follow, and that file still holds the variable.
- **`scripts/check-skills.mjs` checks only the script paths in an agent source's header** against what
  `install-agents.mjs` rewrites. A `${CLAUDE_PLUGIN_ROOT}` in the body passes unseen.
- **Task 165's saving is not measured yet.** The first builder that starts from the installed, lighter definition
  shows its first turn's size; the number goes under the `omitClaudeMd` entry of
  [builder-context-cost-2026-12.md](../wiki/builder-context-cost-2026-12.md).
- **`corpus/wiki/status.md` has 178 lines and the lint stops a page at 200.** About twenty more tasks fit; the older
  lines want a page of their own before that.

## The session pane

- **Task 164's last change was not run in a live session.** The private trial ran before the mod asked whether the
  library's file is there; the tests cover the final code. The first new session on a machine whose plugin is behind
  shows whether the note comes.
- **`/clear` empties the Notes tab and raises no new start,** so the reminder about old skills is gone until the next
  session or `/reload-plugins`.
- **Two version rules differ:** the pane reads a missing part of a version as 0, `scripts/check-installed.mjs`
  refuses such a version.

## The libraries repository

- **The root typecheck gives every package the browser's types,** although `packages/sprites` builds its declarations
  without them. A browser global in its source passes the typecheck and fails only in the build.

## From tasks 167 to 170

- **The test net of `scripts/verify-brief.mjs` counts two things wrong.** A line `todo: <card>` inside a test's
  invented drafts is counted as a skipped test (`:241`; task 168's test file gave five), and the cases after a regular
  expression inside a template literal are not counted at all (task 169's test went from 9 to 7 cases with only added
  lines). Both stop a push until somebody reads the diff.
- **Three places still say that only the main session draws:** `corpus/wiki/decisions-agent-workflow.md:93`,
  `skills/corpus-flow/references/workflow-steps.md:155` and `skills/brief-run/SKILL.md:55`. Since task 169 the main
  session may send `proposal-drawer`.
- **`skills/stocktake/scripts/measure.mjs:38` gives a stack trace for a file as its argument,** where a usage line
  would say that it wants the skills folder.
- **`docs/agents.md` is behind twice:** "The scripts that check the results" doesn't name `scripts/file-drafts.mjs`,
  and `:26` describes the gate without the auditor's three fields and without `--audit-overruled`.
- **`wrap` in `skills/improve/scripts/drafts.mjs` can break a line just before a lone `-` or `#`,** which Markdown then
  reads as a list item or a heading. It did so before task 168 too.
- **A draft whose slug equals an older, unrelated brief is skipped as "filed already",** with a message. A second
  brief of the same name can't be filed without another slug.
- **The template in `skills/corpus-flow/references/workflow-steps.md:77` isn't what the repos' briefs look like:** its
  title has a dash, and it has no `## Decisions` section.
- **The guard can't tell the writer's two ways of working apart.** In `writer` mode it lets a write into a folder
  marked `.brief-writer-out` and into `corpus/`, whichever the caller asked for.
- **The builder's hand-back hook wants text on the `**Checks:**` line itself.** Three builders were sent back for a
  heading with its list underneath. Either the hook reads the lines below, or the agent's text says so in one line.
- **`agent-sources/brief-auditor.md:15` still says "(draft)" in its heading,** though `docs/history.md` says the agent
  was kept.
- **`scripts/ship-brief.mjs:276` and `:278` aren't in Prettier's shape,** and the root check runs no Prettier over
  `scripts/`.

## What to do then

Read each again in the code, then file tasks for the ones that hold.
