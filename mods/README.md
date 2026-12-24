# mods

Claude Code mods: changes to Claude Code's own interface, kept beside the skills in this repo.

| Mod                                      | What it adds                                                                                                                                                                               |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [session-panel](session-panel/README.md) | A pane for the current session: its agents, files, network calls, MCP servers, open questions and notes, a preview of the file you click, a small terrarium, the quota, and easier replies |

One mod holds everything. A new idea becomes a feature of `session-panel` ([how to add one](session-panel/docs/architecture.md#add-a-feature)), not a second mod.

## Install

```
/plugin marketplace add <owner>/my-personal-skills
/plugin install session-panel@personal-skills-marketplace
```

`/plugin` turns it off and on again, and changes its settings.

To work on it, add this folder as a marketplace of its own instead. Claude Code then reads the mod from here, and a change shows after `/reload-plugins`:

```
claude plugin marketplace add <this folder>
claude plugin install session-panel@claude-mods
```

## Check a change

Run these in this folder. The tools come from [house-style](../house-style/), so run `npm ci --prefix ../house-style` once.

| Command                   | What it does                                                                                        |
| ------------------------- | --------------------------------------------------------------------------------------------------- |
| `npm run check`           | Formatting, lint and types, the layer rules, unused code, `claude plugin validate`, then every test |
| `npm run check:fast`      | The same without the tests                                                                          |
| `npm run check -- agents` | The tests only for the files whose path has that word                                               |
| `npm run fix`             | Formats the files, then the fast checks                                                             |

Run Claude Code with the mod loaded once first (`claude --plugin-dir session-panel`): it writes the types that lint reads.
