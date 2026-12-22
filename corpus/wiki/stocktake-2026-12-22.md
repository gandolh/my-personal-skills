---
summary: Full stocktake at v0.99.0 tree (installed 0.98.1), 2026-12-22. 41 skills, ~8,256 always-on tokens, listing 15,383 chars (within the 1M budget, over the 200k one). Ranked findings: heavily-used numbered-rule skills (base-ui, code-structure, house-style) lose later rules past the 5k compaction cut; the design layer lacks mutual "Not for" clauses; the installed plugin is a minor behind the tree. Batches were scored inline, not by subagents, because the machine was over its agent cap.
updated: 2026-12-22
---

# Stocktake, 2026-12-22 (full)

Replaces the mechanical-half page of the same day with the rubric scoring. The last full run
is [2026-11-13](stocktake-2026-11-13.md); what the library is used for is in
[the transcript review](transcript-review-2026-12-22.md). **Batches were scored inline, not
by one subagent per batch:** the machine was over its agent cap (9 agents from other sessions)
on the run day, so no stocktake subagent was dispatched. `/doctor prompt-audit` was run
separately earlier today (its report covers `.claude/` text); the rubric adds what it can't see.

## The numbers

- **41 skills** (24 offered to the model, 17 by name), against 30 in November.
- **Always-on ~8,256 tokens** every session (`claude plugin details`): 6,919 in Nov → 7,876 → 8,256, still climbing.
- **Listing 15,383 characters.** Budget ~8,000 on a 200k window, ~40,000 on 1M, shared with every plugin: within budget on 1M, over on 200k.
- `check-skills.mjs`: 0 failing. No `description` over 1,024 (longest `plan-split-dispatch`, 910); no listing over 1,536 (longest `improve`, 994).
- `check-mcp-pins.mjs`: this repo has no MCP configuration.
- **Installed plugin is 0.98.1; the tree is 0.99.0** — the model sees the older copy (so `research` is not model-invocable in what's installed yet).

## Findings, ranked

### F1. The three most-used numbered-rule skills lose later rules past the 5k cut
- **Where:** `skills/base-ui/SKILL.md` (cut ~line 131 of 226; rules 14–17 + wrapper pointers past it); `skills/code-structure/SKILL.md` (cut ~111 of 267; route/validation rules continue to ~188); `skills/house-style/SKILL.md` (cut ~139 of 205; adoption steps 1–8 at 139–171).
- **Rubric:** 2, body size and push-down. **Rank 3** (a load-bearing rule past the cut in skills that run long).
- **Why it matters:** after auto-compaction a re-attached skill keeps only its first 5,000 tokens. These three are the heaviest-used (base-ui 121, code-structure 89, house-style 15 Skill-calls, plus instruction use), and they run inside exactly the long builds that compact. The later numbered rules then silently vanish mid-run.
- **Suggested brief:** move branch/reference detail and the late procedure (house-style's adoption steps, base-ui's wrapper catalogue) into `references/`, linked from the line that needs them, keeping every numbered rule above the cut. Measure each with `measure.mjs --upto "<last rule text>"` after.
- **Size:** medium per skill.

### F2. The design layer lacks mutual "Not for" clauses
- **Where:** `skills/hallmark/SKILL.md`, `skills/design-pipeline/SKILL.md`, `skills/design-md-library/SKILL.md`, the taste presets — only `skills/impeccable/SKILL.md` has a "Not for" clause, and it names no neighbour.
- **Rubric:** 5, overlap. **Rank 5.**
- **Why it matters:** "redesign this page" could fire hallmark, impeccable or design-pipeline; without a clause naming the neighbour and its job, a request can pull to the wrong one.
- **Suggested brief:** add a one-line "Not for X: use Y for Z" to each of hallmark, impeccable, design-pipeline naming the others' jobs (not their trigger phrases).
- **Size:** small.

### F3. Always-on descriptions keep growing; trim the five largest
- **Where:** `improve` (371 always-on), `grill-me` (354), `plan-split-dispatch` (344), `impeccable` (335), `design-pipeline` (315).
- **Rubric:** 1 ranking item 2. **Why it matters:** paid every session; trimming a third of each saves ~370 tokens/session. Minor on 1M, real on 200k.
- **Suggested brief:** tighten these five descriptions to trigger + boundary, no step-retelling.
- **Size:** small.

### F4. Installed plugin trails the tree by a minor
- **Where:** `.claude-plugin/plugin.json` 0.99.0 vs installed 0.98.1 (`claude plugin details`).
- **Rubric:** 4, stale. **Why it matters:** model-invocable `research` (v0.99.0) and other 0.99.0 changes aren't live until the install is refreshed.
- **Owner step (not a brief):** `node scripts/install-agents.mjs` + refresh the plugin install.

## Descriptions over the limit

None. The longest `description` is `plan-split-dispatch` at 910 characters (limit 1,024); the longest listing is `improve` at 994 (limit 1,536).

## Last seen used (Skill-calls / slash-commands in transcripts; counts only)

Caveats: the date is the file's last write, not the call; this session's in-progress stocktake/post-mortem/research calls aren't counted yet; skills used via instruction ("follow the codegraph skill") or by a subagent or hook leave no Skill-call, so instruction-driven skills (codegraph, unslop, the design references) are undercounted.

- **Heavy:** unslop 347, base-ui 121, code-structure 89, grill-me 78, corpus-flow 42, impeccable 23, house-style 15, hallmark 15, diagnose 12.
- **Moderate:** web-platform 8, plan-split-dispatch 8, improve 8, web-design-guidelines 7, readme-docs 7, design-pipeline 7, writing-guidelines 5, orchestrate 5, security-audit 4, ui-test-plans 3, no-comments 2, minimalist-ui 2, diagram-design 2.
- **Zero Skill-calls:** architect, bootstrap-vps-deploy, codegraph, corpus-docs-site, design-md-library, design-taste-frontend, high-end-visual-design, industrial-brutalist-ui, poteto-mode, post-mortem, research, statechart, stocktake, thermo-nuclear-review, to-questionnaire, wait-what, why.
- **Prune bar (zero + always-on + nothing points at it):** none clears it. The zero-use skills either cost no always-on (run by name) or are pointed at (codegraph by corpus-flow §0b; design-md-library by the design layer; corpus-docs-site and bootstrap-vps-deploy kept startable by the 2026-12-22 decision). So zero use here is a question, not a prune.

## Not findings (weighed, left alone)

- Listing over the 200k budget: real only for a 200k window; within budget on 1M. The fixes are the owner's (shorter descriptions, `disable-model-invocation`, `skillOverrides`).
- `claude plugin details` prints `orchestrate` twice; the tree has one folder and one marketplace entry — a display artefact, not a duplicate.
- Standing-text pruning: ruled on by the text-ablation (v0.97.1) — no quality cost, tiny $.
- Vendored skills past 500 lines (`design-taste-frontend` 1,208, `diagram-design` 583): pinned, so the owner decides whether to split locally. `design-taste-frontend` is by-name and held, so no always-on cost.

## Pins

| Pin | Pinned | Age (days) | |
|---|---|---:|---|
| `writing-guidelines` fetch | 2026-06-01 | 204 | |
| `design-md-library` | 2026-07-31 | 144 | |
| `unslop`, `thermo-nuclear-review` | 2026-08-20 | 124 | |
| `impeccable`, `diagram-design`, taste skills | 2026-08-22 | 122 | taste held on purpose |
| `security-audit` | 2026-09-14 | 99 | |
| `web-design-guidelines` rules | 2026-10-05 | 78 | |
| `hallmark` | 2026-11-05 | 47 | |
| `pstack` (no-comments, poteto-mode, why, architect) | 2026-11-19 | 33 | |
| Vercel wrappers | 2026-11-20 | 32 | |
| `web-platform` | 2026-11-23 | 29 | |
| `wait-what`, `to-questionnaire` | 2026-12-06 | 16 | |
| `statechart` + formal-verification | 2026-12-22 | 0 | |

An old pin is not a fault; the owner picks one to move (`docs/vendoring.md`).

## Sizes

Tokens are characters ÷ 2.7 (`measure.mjs`). The next stocktake measures growth against this table; same-day as the mechanical half, so no growth since it.

| Skill | Listed | Always-on | On-invoke | Cut at line |
|---|---|---:|---:|---:|
| `architect` | by-name | 91 | 337 | - |
| `base-ui` | listed | 280 | 6991 | 131 |
| `bootstrap-vps-deploy` | listed | 216 | 4091 | - |
| `code-structure` | listed | 247 | 8147 | 111 |
| `codegraph` | listed | 254 | 2784 | - |
| `corpus-docs-site` | listed | 290 | 5864 | 235 |
| `corpus-flow` | listed | 244 | 3788 | - |
| `design-md-library` | listed | 299 | 2722 | - |
| `design-pipeline` | listed | 315 | 3132 | - |
| `design-taste-frontend` | by-name | 107 | 32280 | 180 |
| `diagnose` | listed | 216 | 2510 | - |
| `diagram-design` | listed | 282 | 14534 | 166 |
| `grill-me` | listed | 354 | 3390 | - |
| `hallmark` | listed | 96 | 6729 | 132 |
| `high-end-visual-design` | by-name | 95 | 3917 | - |
| `house-style` | listed | 245 | 6163 | 139 |
| `impeccable` | listed | 335 | 4073 | - |
| `improve` | listed | 371 | 3351 | - |
| `industrial-brutalist-ui` | by-name | 114 | 3141 | - |
| `minimalist-ui` | by-name | 59 | 2936 | - |
| `no-comments` | by-name | 37 | 1058 | - |
| `orchestrate` | listed | 238 | 4801 | - |
| `plan-split-dispatch` | listed | 344 | 4969 | - |
| `post-mortem` | by-name | 224 | 2169 | - |
| `poteto-mode` | by-name | 74 | 4218 | - |
| `readme-docs` | listed | 234 | 2960 | - |
| `research` | by-name | 224 | 2445 | - |
| `security-audit` | by-name | 138 | 8156 | 122 |
| `stocktake` | listed | 220 | 2349 | - |
| `thermo-nuclear-review` | by-name | 101 | 1683 | - |
| `to-questionnaire` | by-name | 39 | 1075 | - |
| `ui-test-plans` | listed | 233 | 4609 | - |
| `unslop` | listed | 20 | 2443 | - |
| `wait-what` | by-name | 22 | 124 | - |
| `web-design-guidelines` | listed | 76 | 636 | - |
| `web-platform` | listed | 203 | 2783 | - |
| `why` | by-name | 77 | 204 | - |
| `writing-guidelines` | listed | 83 | 475 | - |
| `listing:` | listed | characters | (name, | - |
