# The agents

Agents that the skills send out, and the scripts that check their work.

## Workflow agents

Seven agents for brief runs, drawings and audits carry hooks that enforce their rules. Claude Code ignores hooks in a plugin's agents, so the plugin does not register them: their sources sit in `agent-sources/` and the script below installs them at user level. A machine that has not run it has no workflow agents.

```
node scripts/install-agents.mjs --dry-run   # what it would write
node scripts/install-agents.mjs             # agents and the guard hook into the user's .claude folder
```

| Agent | Model | What it does |
|---|---|---|
| `brief-builder` | sonnet | Builds one brief in one repo and commits locally. It can't push, start sub-agents, pkill, build docker images, read `.env` files or kill another agent's process |
| `screen-capturer` | sonnet | Screenshots of one or more apps, seeded and headless. It writes only to its marked folders and changes no repo |
| `proposal-drawer` | opus | Makes the pictures for briefs that wait for a drawing: today beside the proposal, from two copies of the app in a scratch folder. It keeps each sketch as a patch, has the same fence as `screen-capturer`, and leaves the design board and the brief to the main session |
| `brief-writer` | sonnet, opus for design choices | Writes one brief under the number the caller gives, from a todo or notes. It writes only under `corpus/`; the caller reads it, then does the index, the log and the commit. When the prompt asks for "drafts", it writes a batch for one or more repos and changes none of them: drafts without numbers, in a folder outside every checkout that the caller marked with an empty `.brief-writer-out` file |
| `brief-auditor` | opus | Checks a built brief's acceptance lines and review-only rules, read only; runs when `ship-brief` says it is due |
| `code-finder` | opus | Reads one repo for faults through the caller's lenses, read only, and returns at most 6 findings with their evidence; `improve` sends it |
| `owner-steps` | haiku | Compiles the deploy list per stack from the board, read only, and flags a wrong deploy phase |

## The scripts that check the results

`node scripts/ship-brief.mjs <repo> <base>` is the gate on each result: it runs `verify-brief`, checks the branch isn't behind, scans every outgoing commit for machine paths and secrets, and says whether `brief-auditor` is due. It pushes only with `--push`.

`node scripts/check-image.mjs <repo>` checks the image a builder may not build: it builds the last commit, starts it with `.env.example`, waits until it is healthy, prints the Node and npm versions, runs the probes you name, and removes what it made. `ship-brief` says when it is due.

`node scripts/check-memory.mjs <memory folder> <workspace folder>` reads an agent's memory notes and lists each brief they call unbuilt that is done, each link with no note behind it, and each note the index leaves out. It writes nothing.

## Design team agents

Four agents for the `design-pipeline` skill. They carry no hooks, so the plugin's copies work as they are.

| Agent | Model | What it does |
|---|---|---|
| `design-director` | opus | Writes two directions for one app's redesign (A evolve today, B the boldest structural answer), one content fixture and the main screen to sketch |
| `design-sketcher` | sonnet | Draws one direction's main screen and renders the two viewports the judges compare, with the Floor checks |
| `design-judge` | opus | Picks the better of each blind pair, hard gates (structure, legibility) first, then a weighted rubric; read only |
| `design-critic` | opus | Reviews the winner's full build against today, first-screen density and regressions first; edits nothing |

The plugin also ships agents that skills start themselves: `comment-sicko` for `no-comments`, and four for impeccable (`impeccable-asset-producer`, `impeccable-documenter`, `impeccable-finish-reviewer` and `impeccable-manual-edit-applier`).
