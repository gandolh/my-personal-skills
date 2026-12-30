# personal-skills

Skills for [Claude Code](https://claude.com/claude-code) that give every project the same way of working: you ask in one
place, you see a plan, you say yes, and what was decided is written down.

```
/orchestrate add dark mode to the settings page
```

`/orchestrate` reads the project's notes, works out what kind of request this is, and shows where it would send it. A
question goes to the project's wiki, a change to a screen gets drawn first, a big task gets split. Nothing starts before
you approve.

**Status:** Personal library, in daily use on its owner's projects. Version 0.114.0, 43 skills.

## What it does

- **Remembers.** Each project keeps a wiki in `corpus/` with its decisions, its words and its open work. A new session
  starts with a short summary of it.
- **Splits work by difficulty.** A stronger model plans and reviews, a cheaper one builds most of the pieces, and a
  review stands between a piece and "done".
- **Asks before it builds.** A plan is questioned until nothing in it is a guess, and a new screen is drawn on the real
  page before anyone codes it.
- **Designs with references.** Redesigns run through a set of rules and 74 real brands' design systems, or as a small
  competition between two directions with blind judges.
- **Keeps one house style.** Shared TypeScript, lint and format rules, one `npm run check`, and hooks that run it before
  Claude can call something finished.
- **Writes plainly.** One standard for READMEs, docs sites and diagrams, and a pass that takes the machine tone out of
  prose.

[Every skill](docs/skills.md), and [the agents they send out](docs/agents.md).

It's tuned to one person's projects, and its rules are opinions. Take it if you want a strict routine, or take single
skills: each is a folder of its own.

## How it works

```mermaid
flowchart LR
  you["Your request"] --> orch["/orchestrate"]
  orch -->|capture| cf["corpus-flow<br/>wiki, todos, briefs"]
  orch -->|build| psd["plan-split-dispatch<br/>one plans, others build"]
  orch -->|the open briefs| br["brief-run<br/>queue, builders, gate"]
  orch -->|a change to a screen| df["draw-first<br/>drawing, your yes, build"]
  orch -->|audit| imp["improve<br/>ranked findings → briefs"]
  orch -->|redesign| hm["hallmark"]
  orch -->|question| wiki["corpus/wiki"]
  cf --> psd
  cf --> br
  df --> cf
  imp --> cf
```

A brief is a file that describes one piece of work well enough for someone else to build it. `/orchestrate` only sends
work on and never does it itself. [docs/user-flows.md](docs/user-flows.md) draws the four main flows step by step.
`improve` also asks Anthropic's `code-simplifier` plugin what it would simplify, when that plugin is installed.

## Install

In Claude Code:

```
/plugin marketplace add gandolh/my-personal-skills
/plugin install personal-skills@personal-skills-marketplace
```

Then restart it.

Seven agents enforce their rules with hooks, which a plugin can't carry, so a script installs them into your own
`.claude` folder. The first line only shows what it would write:

```bash
node scripts/install-agents.mjs --dry-run
node scripts/install-agents.mjs
```

Both are copies, so after each release run `claude plugin update personal-skills@personal-skills-marketplace`, restart
Claude Code, then run `node scripts/install-agents.mjs` again.

Another agent that reads the Agent Skills format, such as opencode, can use the skills too: copy or link `skills/` into
its skills folder. The commands, the agents and the hooks are for Claude Code only.

## The session panel

A second plugin adds a pane beside the chat, with the session's agents, files, network calls, open questions and notes.

<img src="docs/images/session-panel.webp" width="100%" alt="Three tabs of the pane. Agents: the main conversation needs you, three agents work and two are done, each with its time and how full its context is. Network: calls to localhost, Atlassian and a docs page, then six MCP servers with one that failed. Questions: should the export keep cancelled orders, and may the old staging database be deleted">

```
/plugin install session-panel@personal-skills-marketplace
```

The session in the picture is invented. [mods/session-panel](mods/session-panel/README.md) has the rest, a terrarium
among it.

## Project layout

| Path | What lives there |
|---|---|
| `skills/` | One folder per skill |
| `agents/`, `agent-sources/` | The agents that come with the plugin, and the seven that the script installs |
| `commands/`, `hooks/` | The slash commands and the hooks |
| `house-style/` | The rules and scripts that other repos copy |
| `mods/` | The session panel |
| `scripts/`, `test/`, `evals/` | The checks: `npm run check`, and paid trials of the skills |
| `docs/` | What this page links to |
| `corpus/` | This repo's own wiki and briefs |

## Docs

- [docs/](docs/README.md): the skills, the agents, the main flows, the history version by version
- [house-style/README.md](house-style/README.md): how another repo takes on the house style
- [ATTRIBUTION.md](ATTRIBUTION.md): where each borrowed skill comes from, with its license and commit

## License

The plugin's own code is [MIT](LICENSE). Borrowed skills keep their own licenses: MIT, Apache-2.0, or CC BY 4.0 for the
web platform guides.
