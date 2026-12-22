---
summary: The mechanical half of a stocktake at v0.98.1 (2026-12-22) - the listing is 15,383 characters and over its budget on a 200k window, three skills sit at the 5,000-token cut or just under it, and the pins' ages. No skill was scored against the rubric; the full run is still due.
updated: 2026-12-22
---

# Stocktake, 2026-12-22 (the mechanical half)

Only the scripts ran. Nobody scored the skills against the [rubric](../../skills/stocktake/references/rubric.md), so this
page has no ranked findings. The last full run is [2026-11-13](stocktake-2026-11-13.md). What the library is used for is
in [the transcript review](transcript-review-2026-12-22.md).

## The numbers

- 41 skills, against 30 in November. 24 are offered to the model and 17 run by name only.
- **The listing is 15,383 characters.** The budget is 1% of the window, shared with every other plugin and skill: about
  8,000 on a 200k window and 40,000 on 1M. Past it, Claude Code cuts the descriptions of the least used skills first.
- `claude plugin details` gives about 7,876 tokens in every session. That is the installed 0.91.1, not this tree. It was
  6,919 in November.
- `check-skills.mjs`: 0 failing, 2 warnings on vendored skills. No description is over 1,024 characters (the longest is
  `plan-split-dispatch`, 910), and no listing is over 1,536 (`improve`, 994).
- `check-mcp-pins.mjs`: this repo has no MCP configuration.

## To look at in the full run

- `plan-split-dispatch` is at 4,969 tokens and `orchestrate` at 4,801. After a compaction a skill keeps its first 5,000,
  so the next line added to either one costs a rule at the end. Brief 92 takes text out of the first.
- `hallmark`, `base-ui`, `house-style` and `code-structure` grew past the cut or stayed past it. Check with
  `measure.mjs --upto` that their last rule that matters comes before it.
- `/doctor prompt-audit` didn't run: a person has to type it.

## Pins

| Pin | Days old | |
|---|---:|---|
| `writing-guidelines`' fetch | 204 | |
| `design-md-library` | 144 | |
| `unslop`, `thermo-nuclear-review` | 124 | |
| `impeccable`, `diagram-design` | 122 | |
| The four taste skills | 122 | held on purpose |
| `security-audit` | 99 | |
| `web-design-guidelines`' rules | 78 | |
| `hallmark` | 47 | |
| `no-comments`, `poteto-mode`, `why`, `architect` | 33 | |
| The two Vercel wrappers | 32 | |
| `web-platform` | 29 | |
| `wait-what`, `to-questionnaire` | 16 | |
| `statechart` and the two formal-verification skills | 0 | |

An old pin is not a fault. The owner picks one to move; `docs/vendoring.md` says how.

## Sizes

Tokens are characters divided by 2.7. The next stocktake measures growth against this table.

| Skill | Listing, characters | On invoke, tokens | Cut at line |
|---|---:|---:|---:|
| `architect` | by name | 337 | - |
| `base-ui` | 750 | 7,270 | 113 |
| `bootstrap-vps-deploy` | 563 | 4,091 | - |
| `code-structure` | 654 | 8,166 | 111 |
| `codegraph` | 678 | 2,784 | - |
| `corpus-docs-site` | 767 | 5,864 | 235 |
| `corpus-flow` | 648 | 3,788 | - |
| `create-formal-verification-skill` | by name | 2,153 | - |
| `design-md-library` | 791 | 2,722 | - |
| `design-pipeline` | 835 | 3,132 | - |
| `design-taste-frontend` | by name | 32,280 | 180 |
| `diagnose` | 576 | 2,510 | - |
| `diagram-design` | 747 | 14,534 | 166 |
| `grill-me` | 948 | 3,390 | - |
| `hallmark` | 252 | 6,729 | 132 |
| `high-end-visual-design` | by name | 3,917 | - |
| `house-style` | 650 | 6,459 | 137 |
| `impeccable` | 895 | 4,073 | - |
| `improve` | 994 | 3,351 | - |
| `industrial-brutalist-ui` | by name | 3,141 | - |
| `maintain-formal-verification-skill` | by name | 2,667 | - |
| `minimalist-ui` | by name | 2,936 | - |
| `no-comments` | by name | 1,058 | - |
| `orchestrate` | 631 | 4,801 | - |
| `plan-split-dispatch` | 910 | 4,969 | - |
| `post-mortem` | by name | 2,169 | - |
| `poteto-mode` | by name | 4,218 | - |
| `readme-docs` | 620 | 2,960 | - |
| `research` | by name | 2,445 | - |
| `security-audit` | by name | 8,156 | 122 |
| `statechart` | by name | 4,925 | - |
| `stocktake` | 586 | 2,349 | - |
| `thermo-nuclear-review` | by name | 1,683 | - |
| `to-questionnaire` | by name | 1,075 | - |
| `ui-test-plans` | 617 | 4,609 | - |
| `unslop` | 49 | 2,443 | - |
| `wait-what` | by name | 124 | - |
| `web-design-guidelines` | 184 | 636 | - |
| `web-platform` | 536 | 2,783 | - |
| `why` | by name | 204 | - |
| `writing-guidelines` | 207 | 475 | - |
