---
title: Claude Code's own checks on the library
created: 2026-12-29
status: open
tags: [checks]
---

# Claude Code's own checks on the library

From [the transcript review of 2026-12-29](../wiki/transcript-review-2026-12-29.md). Claude Code has commands that
check a plugin, and the library's gate uses none of them.

- `claude plugin validate . --strict` fails here on two warnings: no `author` in `.claude-plugin/plugin.json` and in
  the marketplace's two entries, and a `CLAUDE.md` at the plugin's root, which Claude Code doesn't load for the
  plugin's users. The first is one line to add. The second is as meant: that file is for work on this repo.
- `claude plugin details` prints what the installed plugin costs in every session, 7,754 tokens on 2026-12-29.
  `skills/stocktake/scripts/measure.mjs` counts the same from the files.
- `/doctor` lists what a week of sessions never used, and it runs without a person as `claude -p "/doctor"`.

To decide: whether `npm run check` runs the validation when the `claude` command is there, and passes without a word
when it isn't. A check that needs a signed-in program can't be the only gate.
