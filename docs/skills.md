# The skills

Every skill in the library, by what you use it for. Each documents itself in `skills/<name>/SKILL.md`.

## Front door and core loop

| Skill | What it does |
|---|---|
| `/orchestrate` | Work-intake router: bootstraps `corpus/`, classifies the request, presents a Route Plan, hands off after approval |
| `corpus-flow` | The project wiki (glossary, decisions, domain modeling in §9) plus the todos → briefs → done + log lifecycle, with `blocked/` folders for work that waits on something outside |
| `plan-split-dispatch` | Plans a task, splits it into chunks, routes them by difficulty, verifies the result through a review gate |
| `brief-run` | Works through a backlog of briefs: shows the queue and the agent cap, sends one builder per repo, verifies each result, and ends with a resume queue ([the flow](user-flows.md)) |
| `draw-first` | Draws a new, moved or restyled part of a screen on the app's real page, shows it on the design board or in the chat, and lets nobody build it before the owner's yes; the approved drawing goes into the repo for the builder |
| `grill-me` | Stress-tests a plan one explained question at a time, in dependency order; finds facts and makes technical calls itself, records settled terms and decisions |
| `improve` | Read-only survey of a codebase: vetted, ranked findings, with the ones you pick written up as briefs |

## Documentation and prose

| Skill | What it does |
|---|---|
| `readme-docs` | One standard for README + `docs/`: a short landing page, a docs folder, real screenshots and GIFs without personal data |
| `corpus-docs-site` | A Docusaurus docs site: the narrative rendered from `corpus/`, the API reference generated from the TypeScript; also migrates a Starlight site without changing its URLs |
| `diagram-design` | 39 editorial diagram types as self-contained HTML+SVG (MIT) |
| `writing-guidelines` | Prose review against Vercel's Writing Guidelines, fetched fresh each run (MIT) |
| `unslop` | Cuts AI tells from writing (MIT) |
| `/wait-what` | The last message didn't land: re-pitched with context, in Simplified Technical English and the repo's glossary terms (MIT, mattpocock/skills) |
| `/to-questionnaire` | A decision you can't answer alone, turned into a questionnaire for the person who can; it asks you only who it goes to and what must come back (MIT, mattpocock/skills) |

## Code understanding, style and review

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

## Design and build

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

## Research and look-backs

`research` also starts by itself when you ask for research; `post-mortem` runs by name.

| Skill | What it does |
|---|---|
| `/research` | A question answered from primary sources: a run folder with a digest per source and a claims ledger, fetch reports that say what wasn't read, a wiki page that opens with what was learned and what to do, and the choose-between shape (requirements first, a matrix you can re-weight, the runner-up and when it wins) |
| `/post-mortem` | One or more sessions read back from their transcripts: seven read-only lenses, each finding cited to a transcript line and each number computed (tokens counted once per message, advisor tokens included), cost per thing finished, fixes ranked by where they land |

## Shipping

| Skill | What it does |
|---|---|
| `ui-test-plans` | Plain-text UI test plans plus a Playwright run hub, screenshots kept out of git |
| `bootstrap-vps-deploy` | A zero-dependency static-client + pm2-service deploy behind Caddy |
