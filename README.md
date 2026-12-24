# personal-skills

A skill library for [Claude Code](https://claude.com/claude-code) that runs a project's work through one front door: a project wiki, briefs, model-routed implementation, plus a design, docs and review layer.

```
/orchestrate add dark mode to the settings page
```

`/orchestrate` makes sure the repo has a `corpus/` workspace, reads `corpus/routing.md`, works out what kind of request this is, shows a plan, and hands off once you approve: capture to `corpus-flow`, build to `plan-split-dispatch`, the open briefs to `brief-run`, a change to a screen to `draw-first`, audits to `improve`, redesigns to Hallmark, questions to the wiki. It routes; it never does the work itself.

**Status:** Personal library, in daily use on the owner's projects. Version 0.106.1, 43 skills.

## What it does

- Keeps each project's knowledge in an LLM-maintained wiki (`corpus/`) with a glossary, a decisions log and a todos → briefs → done lifecycle.
- Splits implementation across models: Opus plans and reviews, Sonnet does most chunks, with a review gate before anything counts as done.
- Gives design work a vocabulary and a build engine (Hallmark for every redesign, impeccable, 74 brand `DESIGN.md` references, the taste presets on request) instead of one-off styling.
- Sets one standard for READMEs, docs sites, diagrams and prose across every repo.
- Keeps TypeScript repos to one house style: shared configs vendored into each repo, `npm run check` as the gate, and two hooks that format each saved file and run the repo's fast check before an agent can finish.
- Orients each session on the repo's corpus: a `SessionStart` hook puts the catalog, a fresh `resume` checkpoint and the open brief names in context (about 2,000 characters at most), and does nothing in a repo without a `corpus/`.

Use it if you want the same workflow in every repo and are happy with an opinionated one. It is tuned to one person's projects; the rules in it are deliberate, not neutral defaults.

## How it works

```mermaid
flowchart LR
  you["Your request"] --> orch["/orchestrate"]
  orch -->|capture| cf["corpus-flow<br/>wiki, todos, briefs"]
  orch -->|build| psd["plan-split-dispatch<br/>Opus plans, Sonnet builds"]
  orch -->|the open briefs| br["brief-run<br/>queue, builders, gate, resume queue"]
  orch -->|a change to a screen| df["draw-first<br/>drawing, your yes, then the build"]
  orch -->|audit| imp["improve<br/>ranked findings → briefs"]
  orch -->|redesign| hm["hallmark<br/>redesign or audit by path"]
  orch -->|question| wiki["corpus/wiki"]
  cf --> psd
  cf --> br
  df --> cf
  imp --> cf
```

Every route stops for your approval before it does anything. Briefs are grilled (`grill-me`) before they are built, and the wiki records what was decided and why.

## What's inside

**Front door and core loop**

| Skill | What it does |
|---|---|
| `/orchestrate` | Work-intake router: bootstraps `corpus/`, classifies the request, presents a Route Plan, hands off after approval |
| `corpus-flow` | The project wiki (glossary, decisions, domain modeling in §9) plus the todos → briefs → done + log lifecycle, with `blocked/` folders for work that waits on something outside |
| `plan-split-dispatch` | Plans a task, splits it into chunks, routes them by difficulty, verifies the result through a review gate |
| `brief-run` | Works through a backlog of briefs: shows the queue and the agent cap, sends one builder per repo, verifies each result, and ends with a resume queue ([the flow](docs/user-flows.md)) |
| `draw-first` | Draws a new, moved or restyled part of a screen on the app's real page, shows it on the design board or in the chat, and lets nobody build it before the owner's yes; the approved drawing goes into the repo for the builder |
| `grill-me` | Stress-tests a plan one explained question at a time, in dependency order; finds facts and makes technical calls itself, records settled terms and decisions |
| `improve` | Read-only survey of a codebase: vetted, ranked findings, with the ones you pick written up as briefs |

**Documentation and prose**

| Skill | What it does |
|---|---|
| `readme-docs` | One standard for README + `docs/`: a short landing page, a docs folder, real screenshots and GIFs without personal data |
| `corpus-docs-site` | A Docusaurus docs site: the narrative rendered from `corpus/`, the API reference generated from the TypeScript; also migrates a Starlight site without changing its URLs |
| `diagram-design` | 39 editorial diagram types as self-contained HTML+SVG (MIT) |
| `writing-guidelines` | Prose review against Vercel's Writing Guidelines, fetched fresh each run (MIT) |
| `unslop` | Cuts AI tells from writing (MIT) |
| `/wait-what` | The last message didn't land: re-pitched with context, in Simplified Technical English and the repo's glossary terms (MIT, mattpocock/skills) |
| `/to-questionnaire` | A decision you can't answer alone, turned into a questionnaire for the person who can; it asks you only who it goes to and what must come back (MIT, mattpocock/skills) |

**Code understanding, style and review**

| Skill | What it does |
|---|---|
| `codegraph` | Scope a change with a code graph (impact, callers), confirm with grep + read |
| `thermo-nuclear-review` | A very strict maintainability review; use it deliberately (MIT) |
| `no-comments` | pstack's comment pass, run only by name: the `comment-sicko` agent deletes every comment outside a short keep list and flags the code that needed one for a rename or reshape; with `poteto-mode`, `why` and `architect`, which it leans on, and a Claude Code adapter in `docs/harness/` (MIT). It deletes the why-comments house-style rule 24 asks for, so use it deliberately |
| `create-formal-verification-skill`, `maintain-formal-verification-skill` | pstack's pair for model checking, run only by name: the first finds the code where a bug costs most and tests reach least, models it and leaves a project skill that checks each later change; the second brings that skill back in line with the code. The estate's own rules for them are in house-style's `references/state-machines.md` |
| `statechart` | pstack's charts of what a TLA+ (or Lean) model can do, run only by name: every state and step in the user's words, and the shortest path to each broken rule |
| `diagnose` | Debug by building a fast, deterministic pass/fail loop first, then one hypothesis at a time, then a fix that keeps the loop as a regression test; stops and asks when no loop can be built |
| `stocktake` | Audits the library's own skills for token cost, rules past the compaction cut and stale text, and ranks what is worth fixing; also a static check that MCP servers are pinned |
| `house-style` | The house TypeScript style as numbered rules, each with its lint rule or a review check, and how a repo adopts the harness: configs vendored from `house-style/`, one reformat commit, `npm run check` and `check:fast` |
| `code-structure` | One structure for the Fastify servers and React apps: 12 numbered rules, each with its source and its `check-structure` id, dependency-cruiser rule or review; skeletons compiled and tested against Fastify 5.12.8 with the zod type provider; the order every server's migration follows |

**Design and build**

| Skill | What it does |
|---|---|
| `/security-audit` | Run by name only. A security review in six phases with isolated agents: reconnaissance and a coverage ledger, coverage-led hunting, a fresh verifier that tries to disprove each candidate, structured `findings.json`, independent record verification, and a target-neutral report; zero-dependency validators with tests; guidance mode by default, the full audit only when asked (MIT, Cloudflare) |
| `hallmark` | The design skill every web UI's redesign uses: a Floor of 16 rules no page ships without, a tiered browser lint, themes dealt per page, credited Wikimedia photographs; `/hallmark redesign <path>` or `audit <path>` (MIT) |
| `impeccable` | The design build engine: 23 sub-commands, an anti-pattern detector, live browser iteration (Apache-2.0) |
| `design-taste-frontend` + `minimalist-ui`, `industrial-brutalist-ui`, `high-end-visual-design` | Anti-slop frontend direction and presets, held at their 2026-08 pin and run only when called by name; each defers to impeccable on conflict (MIT) |
| `design-pipeline` | A redesign run as a judged competition: two directions, two sketches, two blind judges in reversed order with today as a contestant, then the winner's full build, a critic against today and fix rounds; with the pair maker and the measured cost per app |
| `design-md-library` | 74 real-brand `DESIGN.md` references and the method for adapting one into your own tokens, plus palettes and type dealt by trade and a copy layer for Hallmark runs |
| `base-ui` | React UI on Base UI with Tailwind: 18 numbered rules, each with its `check-base-ui` id or review, copy-ready wrappers compiled against Base UI 1.9.0, the Light / Dark / System switch, and the method for moving an app from plain CSS to Tailwind |
| `web-platform` | The estate's browser policy (Chrome on Android first; Safari on iPhone, Firefox and desktop Safari kept working) and 20 web platform guides from GoogleChrome/modern-web-guidance, copied at a pinned commit, each with the feature's browser support and its fallback; upstream's CLI is never run (CC BY 4.0) |
| `web-design-guidelines` | UI review against Vercel's Web Interface Guidelines, the rules bundled at a pinned commit (MIT) |

**Research and look-backs** (`research` also starts by itself when you ask for research; `post-mortem` runs by name)

| Skill | What it does |
|---|---|
| `/research` | A question answered from primary sources: a run folder with a digest per source and a claims ledger, fetch reports that say what wasn't read, a wiki page that opens with what was learned and what to do, and the choose-between shape (requirements first, a matrix you can re-weight, the runner-up and when it wins) |
| `/post-mortem` | One or more sessions read back from their transcripts: seven read-only lenses, each finding cited to a transcript line and each number computed (tokens counted once per message, advisor tokens included), cost per thing finished, fixes ranked by where they land |

**Shipping**

| Skill | What it does |
|---|---|
| `ui-test-plans` | Plain-text UI test plans plus a Playwright run hub, screenshots kept out of git |
| `bootstrap-vps-deploy` | A zero-dependency static-client + pm2-service deploy behind Caddy |

## Install and update

```
/plugin marketplace add <owner>/my-personal-skills
/plugin install personal-skills@personal-skills-marketplace
```

Restart Claude Code (or reload) so the command, skills and hooks are picked up. To update later:

```
/plugin marketplace update personal-skills-marketplace
```

### Workflow agents

Six agents for brief runs and audits carry hooks that enforce their rules. Claude Code ignores hooks in a plugin's agents, so the plugin does not register them: their sources sit in `agent-sources/` and the script below installs them at user level. A machine that has not run it has no workflow agents.

```
node scripts/install-agents.mjs --dry-run   # what it would write
node scripts/install-agents.mjs             # agents and the guard hook into the user's .claude folder
```

| Agent | Model | What it does |
|---|---|---|
| `brief-builder` | sonnet | Builds one brief in one repo and commits locally. It can't push, start sub-agents, pkill, build docker images, read `.env` files or kill another agent's process |
| `screen-capturer` | sonnet | Screenshots of one or more apps, seeded and headless. It writes only to its marked folders and changes no repo |
| `brief-writer` | sonnet, opus for design choices | Writes one brief under the number the caller gives, from a todo or notes. It writes only under `corpus/`; the caller reads it, then does the index, the log and the commit |
| `brief-auditor` | opus | Checks a built brief's acceptance lines and review-only rules, read only; runs when `ship-brief` says it is due |
| `code-finder` | opus | Reads one repo for faults through the caller's lenses, read only, and returns at most 6 findings with their evidence; `improve` sends it |
| `owner-steps` | haiku | Compiles the deploy list per stack from the board, read only, and flags a wrong deploy phase |

`node scripts/ship-brief.mjs <repo> <base>` is the gate on each result: it runs `verify-brief`, checks the branch isn't behind, scans every outgoing commit for machine paths and secrets, and says whether `brief-auditor` is due. It pushes only with `--push`.

`node scripts/check-image.mjs <repo>` checks the image a builder may not build: it builds the last commit, starts it with `.env.example`, waits until it is healthy, prints the Node and npm versions, runs the probes you name, and removes what it made. `ship-brief` says when it is due.

`node scripts/check-memory.mjs <memory folder> <workspace folder>` reads an agent's memory notes and lists each brief they call unbuilt that is done, each link with no note behind it, and each note the index leaves out. It writes nothing.

### Design team agents

Four agents for the `design-pipeline` skill. They carry no hooks, so the plugin's copies work as they are.

| Agent | Model | What it does |
|---|---|---|
| `design-director` | opus | Writes two directions for one app's redesign (A evolve today, B the boldest structural answer), one content fixture and the main screen to sketch |
| `design-sketcher` | sonnet | Draws one direction's main screen and renders the two viewports the judges compare, with the Floor checks |
| `design-judge` | opus | Picks the better of each blind pair, hard gates (structure, legibility) first, then a weighted rubric; read only |
| `design-critic` | opus | Reviews the winner's full build against today, first-screen density and regressions first; edits nothing |

The plugin also ships agents that skills start themselves: `comment-sicko` for `no-comments`, and four for impeccable (`impeccable-asset-producer`, `impeccable-documenter`, `impeccable-finish-reviewer` and `impeccable-manual-edit-applier`).

### Mods

[`mods/session-panel`](mods/session-panel/README.md) is a separate plugin that changes Claude Code's own interface: a pane beside the chat with the session's agents, files, network calls, MCP servers, open questions and notes, and a preview of the file you click. Install it with `/plugin install session-panel@personal-skills-marketplace`.

### Other agents

The skills follow the Agent Skills format (`SKILL.md` with `name` and `description`), so another agent that reads it can use them. In opencode and similar agents, copy or link `skills/` into `~/.agents/skills/` (or a project's `.agents/skills/`). The slash commands, the plugin's agents and its hooks are Claude Code only. A few skills use Claude Code frontmatter keys (`when_to_use` and others), which other agents ignore. `node scripts/check-skills.mjs` checks every skill against the portable limits.

## Docs

- [docs/](docs/README.md): the library's history version by version, the rules for writing skills, how vendoring works, and the pstack adapter for Claude Code
- [ATTRIBUTION.md](ATTRIBUTION.md): every vendored skill with its upstream, license and pinned commit, and the work that influenced the first-party skills
- Each skill's own `skills/<name>/SKILL.md`
- [mods/](mods/README.md): the Claude Code mod, how to change it and how to check a change

## License

The plugin's own code is [MIT](LICENSE). Vendored skills keep their original licenses (MIT, Apache-2.0, or CC BY 4.0 for the modern-web-guidance guides in web-platform); see [ATTRIBUTION.md](ATTRIBUTION.md).
