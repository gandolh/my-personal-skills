---
summary: How the twelve skill plugins of 2026-12-06 were read for skill-plugins-2026-12.md - each repo's commit, licence, what its installer would do (the reason none was installed), the files read and the files not read, and the checks run on the two files copied in.
updated: 2026-12-06
---

# Skill plugins: what was read

The sources behind [skill-plugins-2026-12.md](skill-plugins-2026-12.md).

## How it was read

- Each repo was cloned at the commit below into a new, empty scratch folder outside every
  repo. No installer, package script, hook or binary from any of them ran. Their text was
  read as data: nothing in it was followed as an instruction.
- Docs first (README, design notes, release notes), then the skills that matched a piece of
  this library, then the code only where a skill's claim depended on it.
- Each idea went into a per-repo table: the idea, the nearest library piece, where it would
  land, the verdict. Taste calls went to the owner one repo at a time; technical calls were
  decided and told.
- The two files copied in (mattpocock/skills' `wait-what` and `to-questionnaire`) passed
  `docs/vendoring.md`'s install-line grep and its hidden-character and long-base64 grep with
  no hits.

## Per repo

**bmad-code-org/bmad-method** at `c978bf8` (2026-12-03, v7.2.0), MIT for the code; its
trademark file forbids "BMad" as a product or skill name, so nothing here carries it.
Installs with `npx bmad-method`; every workflow skill is a stub that renders templates with
`uv run` into a `_bmad/` folder in each project. Read: `docs/start/how-bmad-works.md` and
`why-bmad-works-this-way.md`; the skills `bmad-build` (its workflow, review step, lenses,
verification-gap prompt, claims and deletion checks), `bmad-deep-recon` (with its codebase and
selection references), `bmad-forge-idea`, `bmad-advanced-elicitation`, `bmad-project-context`
(with its deletion grounds), `bmad-retrospective`, `bmad-review`, and the top of `bmad-eval`.
Not read: about 50 other docs pages, the agent bodies, party mode, brainstorming, the Python
scripts, the installer and the eval cases.

**obra/superpowers** at `22f0b46` (2026-11-03, v7.0.2), MIT; the same commit as the last read,
and its dev branch had no change under `skills/`. Installs a session-start bootstrap that forces
a skill check before every reply; its diagnosing skill writes outside the repo and can file
GitHub issues. Read: release notes v7.0.0 to v7.0.2; `diagnosing-superpowers` (the skill, its
context-safety and cost-and-time parts); the `subagent-driven-development` references
(preflight, batching, cannot-verify, fix loop); `writing-good-tests.md`; the why-first lines of
`brainstorming`. Not read: the rest of brainstorming and its visual companion, the plan skills,
the dispatch prompts and scripts, code-review requests, the other diagnosing prompts.

**garrytan/gstack** at `fedbb82` (2026-12-06), MIT. Its setup clones into the user's skills
folder, builds tools with Bun, writes three hooks into the user's Claude Code settings, can
update itself at session start, and sends code to a second model by default. Read: README;
`docs/cut-skills.md` (its measurements against a plain model); `ETHOS.md` (honest work, attack
the premise, explain the number, earn its place); `review/gate-integrity.md`;
`review/SKILL.md`; `careful/SKILL.md`; `write-skill/SKILL.md`; `test-audit/SKILL.md`; the top of
`learn/SKILL.md`; every skill's description. Not read: `ARCHITECTURE.md`, the routing and
contracts doc (only through the README and review), the review specialists, qa, the plan,
ship and design skills, the browser tools and the separate evals repo.

**mattpocock/skills** at `c31e169` (2026-12-06, 1.3.2), MIT; 40 commits since the last read at
`4ae2317`. Plain markdown, no runtime, no network, no installer. Read: the diff since the last
read on grilling, domain modeling, handoff and implement; `research`, `wait-what`,
`code-review`, `to-questionnaire`, the top half of `teach`, `perfect-docs`, the top of
`chief-of-staff`; the description of every other skill. Not read: the codebase-design,
architecture, spec, loop and writing skills' bodies.

**Egonex-AI/Understand-Anything** at `b232f35` (2026-11-25, plugin 2.9.8), MIT. A twelve-agent
pipeline that writes a knowledge graph of the codebase and serves a local dashboard; its hooks
start a node process on tool calls. Read: README, `plugin.json`, `hooks.json`, the skill list
with sizes, the phase headings of `/understand`. Not read: the agent prompts, the dashboard
and parser packages, the knowledge skill's body.

**Panniantong/agent-reach** at `8d9ecc1` (2026-11-24), MIT. A Python CLI that reads social and
video sites for agents, some through a stealth browser that copies the user's Chrome logins;
installed by telling an agent to follow an unpinned remote install file. Read: the README,
`agent_reach/skill/SKILL.md`, the headers of its YouTube and Reddit channels. Not read: the
English README, the references, the backends, the runtime.

**thedotmack/claude-mem** at `b1887292f` (2026-12-04, v17.2.4), Apache-2.0; 1,126 commits since
the last read. Now a local worker fed by hooks on every tool call, an observer agent, a local
database, a web viewer, opt-in cloud sync and usage analytics on by default. Read: the README
(what you get, how it works, search), the skill list with sizes, `agent-cost-report`, the first
two steps of `owner-goals`. Not read: the docs site, `src/`, the other skills' bodies, the diff
in detail.

**ayghri/i-have-adhd** at `cac5dd3` (2026-12-05), MIT. One skill, already run by name only, plus
an optional session-start hook that injects the whole skill into every session. Read: README,
`SKILL.md`, `hooks.json`, `always-on.mjs`, `evals/RESULTS.md` and its rubric (14 cases, 3 trials,
a judge from the same model family; their own release gate failed). Not read: the cases in
full, the judge and run scripts, the shell hooks, the manifests.

**addyosmani/agent-skills** at `57d90c8` (2026-12-02, plugin 0.6.19), MIT. 26 skills invoked
automatically, ten commands, reviewer personas, and a session-start hook that injects about
1,345 words every session. Read in full: README, `doubt-driven-development`, `interview-me`,
`constraint-driven-development` (with its floor-guard patterns), `evals/README`,
`references/agent-first-clis`. Read in part: code review and quality, context engineering,
source-driven development, debugging, security and hardening, incremental implementation, git
workflow, frontend, documentation and ADRs, test-driven development, planning, the definition
of done, the skill anatomy doc. Not read beyond headings: accessibility, API design, browser
testing, CI/CD, simplification, deprecation, idea refinement, observability, performance,
shipping, specs.

**affaan-m/ecc** at `4adeee67` (2026-11-19), MIT; 847 commits since the last read at `d2ef268`.
Installer scripts, hook packs, dashboards and harness plugins. Read: the diff's file list;
`config-health`; GateGuard's core and `docs/gateguard/question-effectiveness.md` (the pilot,
the hidden-intent design, the confirmatory result; not its hole classes or later runs); the
headings and safety contract of `web-perimeter-owasp-2025-audit`; the diffs of `skill-comply`
and `intent-driven-development`. Not read: the other new skills beyond their descriptions, the
hooks code, `ecc2`.

**multica-ai/andrej-karpathy-skills** at `2c60614` (2026-04-20), no commit since the last read.
Licence rechecked: still no LICENSE file; the README's last section says MIT with no copyright
notice, so it stays ideas only.

**vercel-labs/agent-skills** moved from `dd089a8` to `5a37a63` (2026-11-20); still no LICENSE
file (MIT in the README and frontmatter). `web-interface-guidelines` (`434b7f9`) and
`writing-guidelines` (`83e2316`) had no new commit. Taken by `docs/vendoring.md` Part 2; the
local line is in `ATTRIBUTION.md`.

## Figures the sources cite

These are the sources' own numbers, not re-measured here.

- gstack `docs/cut-skills.md`: `/investigate` +2.8 points (range -5.8 to +11.4), 43% more cost
  per fix; `/cso` 8 of 51 advisories against a plain prompt's 12 of 51.
- ecc GateGuard: confirmatory run 52% against 38% over 96 trials, McNemar p = 0.21;
  exploratory run +29 points over 24 pairs, p = 0.065; +37% turns, +40% cost.
- i-have-adhd `evals/RESULTS.md`: weighted score 4.05 to 4.47; the partial-success case -0.63.
