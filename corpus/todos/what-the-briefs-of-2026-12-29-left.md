---
title: What the briefs of 2026-12-29 left
created: 2026-12-29
status: open
tags: [brief-run, mods, libraries]
---

# What the briefs of 2026-12-29 left

Noticed while tasks 160 and 163 to 165 were built and checked, and not mended there. Each is small; none is urgent.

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

## What to do then

Read each again in the code, then file tasks for the ones that hold.
