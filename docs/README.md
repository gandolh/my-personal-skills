# personal-skills docs

Start with the [main README](../README.md). This folder holds what it links to.

| File | What it covers |
|---|---|
| [history.md](history.md) | How the library changed, version by version: what was added, removed and why |
| [writing-skills.md](writing-skills.md) | The rules for text an agent reads (a `SKILL.md`, a `references/` file, an agent's prompt, a `CLAUDE.md`), each with what checks it |
| [vendoring.md](vendoring.md) | How to bring an upstream's files into the library, and how to move a pinned upstream to a new commit |
| [harness/claude-code.md](harness/claude-code.md) | The adapter the pstack skills (`no-comments`, `poteto-mode`, `why`, `architect`) read in Claude Code: their Cursor names mapped to Claude Code's |

Each skill documents itself in `skills/<name>/SKILL.md` and its `references/`. Licenses and upstream pins are in [ATTRIBUTION.md](../ATTRIBUTION.md).
