# Log

## [2026-11-06] done | Brief 01 - the corpus skills learn blocked briefs and todos

`corpus-flow` gained §2b and the four-folder rules, and `plan-split-dispatch`,
`orchestrate`, `improve` and `grill-me` follow it (v0.34.0). This repo's own
corpus was bootstrapped in the same run. Verified by the acceptance grep, this
repo's lint and a scratch-corpus lint with passing and failing cases. See
[the brief](briefs/done/01-the-corpus-skills-learn-blocked-briefs-and-todos.md).

## [2026-11-09] todo | Briefs 02-27: Base UI, Tailwind, code structure, a house style, and ideas from thirteen skill repos

The owner asked whether to build a shared component library over Base UI.
The verdict was no: share conventions, not components. Then the owner asked
for briefs, with research only and nothing built before the grilling on
2026-11-10. The briefs:

- 02 and 03: two skills, Base UI with Tailwind, and the Fastify and React
  structure.
- 04: the version bump to 1.9.0.
- 05-14: a whole-app Tailwind migration per plain-CSS app.
- 15 and 16: the rollout and enforcement.
- 17-26: one brief per reviewed skill repo (superpowers, mattpocock, ecc,
  andrej-karpathy-skills, opencode, orca, claude-mem, taste-skill,
  cloudflare security-audit, t3code).
- 27: the measured house style and a two-layer quality harness (`npm run
check`, and Claude Code hooks).

Shelfmark, Newspapper, public-resource-map and presentation-sites each got
one brief in their own corpus. Sources were read in scratch clones, pinned
by commit. Two spikes back briefs 02 and 03. Questions for the grilling are
in [open-questions.md](wiki/open-questions.md).

## [2026-11-10] resume | Repo-local briefs: 10 repos written, 12 to go, Phase B not started

The cloud session paused on the owner's request after usage limits.

- **Briefs.** Repo-local briefs (house style, Base UI conventions, Tailwind,
  server structure, bumps) are in Almanac (the reference), Satchel,
  the-board, Newspapper, wicket, Shelfmark, Postern, lantern and ward-auth,
  with a partial set in mini-projects. Each is on its repo's one draft PR.
- **New questions.** Their cross-repo questions are Q47-62 on
  [open-questions-from-the-repo-briefs.md](wiki/open-questions-from-the-repo-briefs.md).
- **The hand-off** is [resume-2026-11-10.md](resume-2026-11-10.md): the
  remaining repos, the method, the repo notes, and the prompt for the next
  session.

## [2026-11-10] grill | The corpus follows the owner's answers

After the grilling of 2026-11-10 (Q1-62 answered):

- **Trackers.** Briefs 04 (Base UI bumps), 15 (harness, conventions,
  Tailwind per repo, the migration order) and 16 (the server brief per repo)
  became trackers of the repo-local briefs.
- **Superseded.** Briefs 05-14 moved to `briefs/superseded/`, each replaced by
  its repo's own Tailwind brief.
- **Blocked.** Brief 22 moved to `briefs/blocked/` (no second vendor's CLI).
- **Revised.** 02, 03 and 27 gained the answers and the facts as dated
  decisions. 17 became "finish on main", 24 "Vendor Hallmark, and adopt
  taste-skill 2.5's ideas". 19, 25 and 26 took Q30, Q34 and Q35.
- **New.** Brief 28, _The estate redesign board_.
- **Wiki.** `open-questions.md` and the Round 8 page now point at the two
  grilling pages.

## [2026-11-10] done | Brief 21 - the library meets the Agent Skills format

Added `scripts/check-skills.mjs` and called it from `corpus/lint.sh` (v0.35.0).
It found one invalid description (`improve`, an unquoted `: `), now fixed. The
two long descriptions in the brief were already under 1,024 characters. See
[the brief](briefs/done/21-the-library-meets-the-agent-skills-format-from-opencode.md).

## [2026-11-10] progress | Brief 27, the library half: the house-style skill and the hooks (v0.36.0)

- **Skill.** `skills/house-style/` writes the house style as 25 numbered rules,
  each with its rule id or "review", and the adoption order; its references
  hold the adoption traps and the review checklist, which
  `plan-split-dispatch`'s review gate now hands the conventions finder.
- **Hooks.** `hooks/hooks.json` formats each saved file with the repo's own
  Prettier and runs `check:fast` at `Stop` when the session saved code in that
  package, blocking again only while the failure changes, at most four times
  a turn.
- **Wiki.** The measurements are collated from the 23 repo harness briefs on
  [house-style.md](wiki/house-style.md) and
  [house-style-part-2.md](wiki/house-style-part-2.md), with four counts for
  the owner. [decisions.md](wiki/decisions.md) records house-style as a
  library folder (the owner's call), the width of 120 and the tsconfig flags.
- **Briefs.** 02, 03 and 15 now ship their checkers as house-style's
  `bin/check-base-ui.mjs` and `bin/check-structure.mjs`, run from each repo's
  `vendor/house-style/`, at the next minor version.
- **Left:** the `house-style/` folder, its tag and Wicket's proof run. The
  brief stays in `todo/`. See
  [the brief](briefs/done/27-a-house-style-and-a-quality-harness.md).

## [2026-11-11] progress | Brief 27, the house-style package

- **Package.** `house-style/` holds the configs, the presets and the sync,
  1.0.0 unreleased, built in a scratch repository and moved in. Its `npm test`
  runs each rule against a failing and a passing fixture, the presets on
  scratch projects, and the sync against a scratch checkout.
- **Proof on a scratch Wicket.** `--check` exits 1 before the copy and 0
  after; the lint keeps Wicket's clean state and adds only the new rules'
  findings, as its brief 10 counted.
- **Calls.** Four rules changed scope on the counts, recorded on
  [house-style.md](wiki/house-style.md) for the owner to overrule.
- **Skill.** SKILL.md and the adoption reference now match the package: the
  named `houseStyle` import, the real Tailwind rule id, the env rule's scope,
  the options, the pins, and the knip, dependency-cruiser and Tailwind lines.
- **Left:** the tag `house-style-v1.0.0` and Wicket's proof run. See
  [the brief](briefs/done/27-a-house-style-and-a-quality-harness.md).

## [2026-11-11] progress | Brief 27, the convention checkers

- **Checkers.** `house-style/bin/check-base-ui.mjs` and
  `bin/check-structure.mjs` are built, the checker steps of briefs 02 and 03,
  in house-style 1.0.0 (unreleased). Both read a repo's roots and accepted
  findings from `conventions.json` (root, `scripts/` or `tools/`), which a
  shipped JSON Schema describes; an exception without a reason is an error.
  `npm test` runs a failing and a passing fixture per rule, every malformed
  `conventions.json`, `--warn-only`, and dependency-cruiser on a boundary tree
  and a clean one.
- **Real repos.** ro-housing's `check-base-ui`: 0. `check-structure
--warn-only`: Almanac 36, atrium 136, wicket 21, each exiting 0. The counts
  per rule are on [house-style-part-2.md](wiki/house-style-part-2.md).
- **Skill.** The adoption reference's `check:conventions` is knip,
  dependency-cruiser and both checkers, `--warn-only` until the repo's Base UI
  or server brief.
- **Left:** the tag `house-style-v1.0.0` and Wicket's proof run. See
  [the brief](briefs/done/27-a-house-style-and-a-quality-harness.md).

## [2026-11-11] done | Brief 02 - a base-ui skill, styled with Tailwind

`skills/base-ui/` (v0.37.0): 17 numbered rules for React UI on Base UI 1.9.0
with Tailwind 4, each with its `check-base-ui` rule or review, and 16
references whose 37 TypeScript blocks compile against the 1.9.0 types.
`decisions.md` records "Base UI conventions as a skill, not a shared
library". House-style's checker takes exceptions for rules 1-17 and stops
rule 9 warning on a trigger's own parts; ro-housing still reports 0. The
vendor layer sits after `base`, measured. See
[the brief](briefs/done/02-a-base-ui-skill-styled-with-tailwind.md).

## [2026-11-11] done | Brief 03 - a code-structure skill for the Fastify and React apps

`skills/code-structure/` (v0.38.0): 11 numbered rules for the Fastify
servers and their React apps, each with its source and its
`check-structure` rule, dependency-cruiser rule or review, and five
references whose 23 TypeScript blocks compile and whose 12 tests pass
against fastify 5.12.8, the zod type provider 1.0.3 and zod 4.6.7.
`decisions.md` records the four structure decisions with their rejected
alternatives. The checker was not changed; its Almanac, atrium and wicket
counts stand. A feature that type-imports `FeatureContext` from `app.ts` is
a dependency-cruiser cycle, so features name their own options type. See
[the brief](briefs/done/03-a-code-structure-skill-for-fastify-and-react-apps.md).

## [2026-11-11] done | Brief 27 - a house style and a quality harness

`house-style/` 1.0.0 (CHANGELOG released, tag `house-style-v1.0.0` by the
controller) and the `house-style` skill with its two checkers, proven on
wicket's brief 10 (pushed 2026-11-11; `npm run check` in about 18-20 s,
`check:fast` in about 5-6 s). The proof run's findings are folded in: `.cjs`
globals, where scripts go, knip workspaces, the Docker caveat, `check:fast`,
the bundle compare, comments without brief numbers, `no-circular`, and five
`base-ui` changes. Plugin v0.39.0. See
[the brief](briefs/done/27-a-house-style-and-a-quality-harness.md).

## [2026-11-11] done | Brief 24 - vendor Hallmark, and adopt taste-skill 2.5's ideas

`skills/hallmark/` (v0.40.0) is Nutlope/hallmark at `407fa68`: 185 files
copied verbatim, with `install-hook.mjs` and `install.mjs` left out for
safety and `imagegen.mjs` behind a written guard (Together AI). taste-skill
2.5's palettes dealt by trade and its copy layer are written fresh in
`design-md-library`. The four taste skills run only when called by name, the
redesign preset retired, and `orchestrate` routes a redesign to
`/hallmark redesign|audit <path>` and the estate redesign board (brief 28).
`decisions.md` revisits "Vendor third-party skills, with pins". See
[the brief](briefs/done/24-vendor-hallmark-and-adopt-taste-skill-ideas.md).

## [2026-11-11] done | house-style 1.1.0, from the eight adopting repos

house-style 1.1.0 and plugin v0.41.0 fold in the findings of the eight repos
that adopted 1.0.0 (wicket, mini-projects' todo app, 3D-sandbox,
imbatranim-apps, Lantern, SocialEvents, Satchel, Newspapper): the sync's
target is the nearest `package.json`; the `env` and `assertFunctionNames`
options; `no-import-type-side-effects`; `*.d.ts` default exports; `virtual:`
imports; rule 11 skips tests; rule 5 names the `"stylesheet"` key; the Stop
hook finds `check:fast` from the saved files; and 14 documentation notes. The
knip preset can't carry a `scripts/` entry, so the README says so. No board
ticket. The owner tags `house-style-v1.1.0`.

## [2026-11-11] done | house-style 1.2.0, from the 23 adopting repos

house-style 1.2.0 and plugin v0.42.0 fold in the findings of the 23 repos that
adopted 1.1.0. Code (two builders' first half): `scripts: []` no longer
crashes; the test relaxations and the vitest block are two widths of one idea
of a test file; `no-console` is off in tests; the `playwright` option;
`vitest/no-standalone-expect` counts hooks as test blocks; dependency-cruiser
allows React Router's `+types`; `conventions.json` gained `env`; and an early
block sets `tsconfigRootDir`. Two findings needed no code (check-structure with
no server root, `module: bundler`). Docs: the README, the adoption reference
and the skill carry 30 notes from the repos' outcomes, and
`skills/house-style/references/recipes.md` is new (per-folder blocks,
`react-refresh`, an Astro setup whose snippets were each run once). The
CHANGELOG lists, per repo, the blocks and exceptions the sync retires and the
`no-standalone-expect` directives to delete. No board ticket. The controller canaries
the candidate on three adopters, then tags `house-style-v1.2.0`. A
todo asks corpus-flow to leave room in a brief for its outcome note.

## [2026-11-12] done | brief 16, the server wave folded into code-structure, v0.43.0

Brief 16, the tracker for the 17 Fastify servers, is done: every server row is
built and its brief is in its repo's `done/`. The brief's outcome note holds
one table (check-structure before and after, the reply comparison, what is
left) and says what the tracker's Acceptance did not get: the container `CMD`
start, which no builder could run because local Docker can't build, is an
owner check after the deploys. `code-structure` took the wave's lessons,
each where a reader looks for it: two new references
(`shutdown-and-timeouts.md`, `reply-capture.md`), the skeleton's `ApiError`
`details` and `too_large` (compiled and tested again), the error plugin
registered first, the migration order (zod 4.6.7, deploy phase `all`, the
whole-repo grep for the old entry name, `--warn-only` dropped at the first
0), and the zod provider page. Re-measured on Fastify 5.12.7 and 5.12.8:
a plain `z.object` headers schema does not strip other headers (the value is
merged over the raw headers), so 3D-sandbox's note is withdrawn; a long poll
cancelled in `onClose` still held the close after 3 s, in `preClose` it took
10 ms; `reply.code(n).send(body)` fails only for a status the route doesn't
declare. The house-style findings are one todo for a release brief. Version
0.43.0.

## [2026-11-12] done | brief 15, the UI wave folded into base-ui, v0.44.0

Brief 15, the tracker for the harness, Base UI, Tailwind and server briefs of
23 repos, is done: all 71 repo briefs are in their repo's `done/`. Its outcome
note holds one table (the brief and its done commit per column, and what
`check-base-ui` and `check-structure` read today, strict, with the findings
each repo excepts) and says what the Acceptance did not get: Shelfmark still
passes `--warn-only` to `check-structure` though it reads 0 errors,
imbatranimOS does not run `check-structure` (NestJS; a read-only run finds 52
errors), and five root `CLAUDE.md` files are well past short. `base-ui`
took the UI wave's lessons (version 0.44.0): rule 16's three cases, a new
`conversion-traps.md`, and the pages each lesson belongs on. Claims about
Base UI were re-run on 1.9.0: a controlled `RadioGroup` takes `value={null}`,
`RadioGroup` has no Home or End and `ToggleGroup` no Up or Down, a toast
raised before the provider mounts is lost, a high-priority toast root is
`aria-hidden` until focused, the Esc that closes a dialog is stopped at the
document. The skill was corrected where the builds disproved it (`--height-*`
does make `h-*`; `--size-*` and `--z-nav` don't make `h-*` and `z-*`;
`max-sm:` isn't the answer for every old breakpoint). Brief 04 stays in
`todo/` with a progress note: every row is pinned, but websites/trips
declares `^1.6.0` (lockfile 1.8.0) and is in no table. The UI wave's
house-style findings are in one todo, renamed to cover both waves.

## [2026-11-12] done | brief 04 closed: trips pinned Base UI 1.9.0 (its brief 04), the last repo; every manifest in the estate now reads 1.9.0

## [2026-11-12] done | Brief 29 - workflow agents and the verify script (v0.46.0)

A research pass over the brief runs of 2026-11-10 to 2026-11-12 found two
needs: the controller's repeated checks belonged in a script, and the
builders' written rules belonged in hooks. `scripts/verify-brief.mjs` runs a
repo's gate, sync, format, tree, diff-grep, untouched and audit checks one at
a time. `hooks/agent-guard.mjs` enforces the rules for four new agents:
`brief-builder`, `screen-capturer`, `brief-auditor` (a draft, trialled on 5
briefs) and `owner-steps`. Plugin agents' hooks are ignored, so
`scripts/install-agents.mjs` writes user-level copies. `plan-split-dispatch`
uses them. See [the brief](briefs/done/29-workflow-agents-and-the-verify-script.md).

## [2026-11-12] done | Brief 30 - the design team leaves draft, and the design-pipeline skill (v0.47.0)

The pilot (the-board with three directions, atrium judged with two) is
folded into the four design agents: two directions by default, the judged
viewports, G3 failing an ellipsis, and a critic that counts the first screen
against today and yields to the controller's rulings. `design-pipeline`
runs the order and the hand-offs, with `scripts/pairs.mjs`, a node port of
the pilot's pair maker that matched the atrium judging pixel for pixel. See
[the brief](briefs/done/30-finish-the-design-team-and-a-design-pipeline-skill.md).

## [2026-11-13] done | Brief 19 - the stocktake skill, the MCP pin check and the 5,000-token cut (v0.48.0)

`stocktake` audits the library (quick and full modes, a six-item rubric,
`scripts/measure.mjs`) and `scripts/check-mcp-pins.mjs` fails on an unpinned
`npx`, `@latest` or a git URL with no commit. Scenario files for the five
front-door skills are in `skills/stocktake/references/scenarios/`. Q30: the
load-bearing rules of `corpus-flow` (about 3.5k tokens now) and
`plan-split-dispatch` (about 4.4k) sit inside their first 5,000 tokens, the
rest in `references/`. The first stocktake page has 13 findings and finds no
description over the limit. The todo about leaving room for a brief's outcome
note is folded in and marked done. Verified with the repo's 18 test files, the
skill checker and `corpus/lint.sh`. See
[the brief](briefs/done/19-a-skills-stocktake-and-mcp-pin-review-from-ecc.md).

## [2026-11-13] done | Brief 23 - a SessionStart hook that orients on the corpus (v0.49.0)

`hooks/session-start.mjs` injects the corpus catalog (short lines), a `resume` checkpoint newer than the last `done`, and the open brief names, at most 2,000 characters, and nothing without a `corpus/`. Credit to claude-mem's progressive-disclosure index (idea only). Six fixture tests, the skill checker and `corpus/lint.sh` pass. The live check in a real session is an owner step. See [the brief](briefs/done/23-a-session-start-hook-that-orients-on-the-corpus-from-claude-mem.md).

## [2026-11-13] superseded | Brief 17 - review comments and finishing on main

Superseded by the owner (backlog grill, answer 1): the `brief-builder` agent already verifies, commits on main and closes out, and there are no PRs. Its one surviving rule, classifying each review finding as correct, unclear, wrong or out of scope, moves into brief 20.

## [2026-11-13] done | Brief 20 - surgical changes in the chunk contract, with brief 17's review rule (v0.50.0)

Every dispatch prompt carries a Scope discipline block and hands back a "Noticed, not touched" list; the review gate checks scope and proportion, reports no style, runs reviewers read-only and classifies each review finding as correct, unclear, wrong or out of scope. Ideas from andrej-karpathy-skills (no license, nothing copied). See [the brief](briefs/done/20-surgical-changes-in-the-chunk-contract-from-karpathy.md).

## [2026-11-13] done | Brief 18 - the diagnose skill and the skill-writing rules (v0.51.0)

`diagnose` builds a red, deterministic, fast loop before any fix, tests one hypothesis at a time and keeps the loop as a regression test; `docs/writing-skills.md` gives 14 rules for agent-facing text, each with its check. Ideas from mattpocock/skills and obra/superpowers, no text copied. The owner-steps wizard was dropped: the `owner-steps` agent covers it. See [the brief](briefs/done/18-a-diagnose-skill-and-an-owner-steps-wizard-from-pocock.md).

## [2026-11-13] done | Brief 26 - model evals for the library's prompts (v0.52.0)

`evals/` holds three evals run by `claude plugin eval`: triggering (14 cases), numbering (4) and injection (2), with their graders and grader tests. Every run uses `--no-publish --max-cost-usd 5`. No model was called while building; the recorded runs are the owner's step, in [the evals page](wiki/evals.md). Shape from pingdotgg/t3code, no text copied. See [the brief](briefs/done/26-model-evals-for-the-librarys-prompts-from-t3code.md).

## [2026-11-13] done | Brief 31 - house-style 1.3.0, a domain/ root and the waves' findings (v0.53.0)

The owner's answer 2 of the backlog grill: `domain/<name>/` joins the code structure, and the dependency-cruiser preset takes ward-auth's `domain-not-to-features` and `app-through-feature-index`. `check-structure` stops reading `NODE_ENV` in a message, takes each root's top `config.ts` as the one env reader, reads computed route paths and no longer flags a helper given validated input; `check-base-ui` skips an icon child; `houseStyle()` gains `tailwind.ignore`. A read-only dry-run on the adopters says a re-sync fires wzd_auth's three OIDC interaction routes and imbatranim-apps' three `app.ts` imports. Tagged `house-style-v1.3.0` locally; the estate re-sync waits for imbatranimOS 89. See [the brief](briefs/done/31-house-style-1-3-0-a-domain-root-and-the-wave-findings.md).

## [2026-11-15] progress | Brief 25 - steps 1 and 2 done, the run follows (v0.54.0)

Cloudflare's `security-audit` is vendored verbatim from `skills/security-audit/` at `c1c8a8c1471069fb0e188eeaff69b8e8db6564a8` (2026-09-14, MIT) and matches upstream byte for byte (`diff -r`). Its two validators read one file and write nothing; their 65 tests pass (`node --test skills/security-audit/*.test.cjs`; Node 24 reads a bare folder as one file, so the glob replaces the brief's folder form). `LICENSE-cloudflare`, the `ATTRIBUTION.md` row and notes, the README row, the history entry and a routing line each in `improve` and `orchestrate` are in, and the plugin is at v0.54.0 with 33 skills. The skill's description covers "security audit" and "find vulnerabilities" (security audits, vulnerability research); "audit auth" fits by its security-audit wording, and a full audit runs only on an explicit audit request. Left: step 3, the run on ward-auth (a controller-driven fan-out), and step 4, its log line. The brief stays in `briefs/todo/`.

## [2026-11-17] done | Brief 32 - grill-me asks one explained question at a time (v0.55.0)

`grill-me` asks one frontier question per message, in dependency order, each with why it matters, the options and a recommendation; a bundle of defaults is a round too. Technical calls that a convention settles are decided, recorded and reported, not asked. From the owner's corrections of 2026-10-07 to 2026-11-09. The scenarios and the README row match. `check-skills`, `measure.mjs` (2,828 tokens on invoke, no cut) and `corpus/lint.sh` pass. Owner step: the paid evals before the plugin update. No board ticket. See [the brief](briefs/done/32-grill-me-asks-one-explained-question-at-a-time.md).

## [2026-11-17] done | Brief 33 - orchestrate keeps its gate under the cut, and three fixes (v0.56.0)

The `routing.md` template and the generic intent table moved to `references/`, so `orchestrate` is about 4,800 tokens on invoke (6,858 before) with no cut. The Step 1 trivial edit is the one named exception to the approval gate. A `corpus/` without `routing.md` is no longer bootstrapped: the skill asks once. `Branching` and `Worktrees` lines in the template replace "branch first"; a file without them falls back to the repo's instruction file, then one question. `check-skills`, `measure.mjs` and `corpus/lint.sh` pass. Owner step: the paid evals before the plugin update. No board ticket. See [the brief](briefs/done/33-orchestrate-the-gate-under-the-cut-and-three-fixes.md).

## [2026-11-17] done | Brief 34 - plan-split-dispatch gets an agent cap, status lines and the branching setting (v0.57.0)

The controller counts the running agents before every dispatch and resume and keeps to the cap (3 unless the user set one), runs one committing agent per checkout, keeps heavy checks out unless allowed, sends a status line at every dispatch and hand-back, and keeps run notes in the repo. A worktree and "branch first" now follow `corpus/routing.md`'s `Worktrees` and `Branching` lines. One line per rule in SKILL.md, the detail in the configuration reference. `check-skills`, `measure.mjs` (no cut) and `corpus/lint.sh` pass. Owner step: the paid evals before the plugin update. No board ticket. See [the brief](briefs/done/34-plan-split-dispatch-an-agent-cap-status-lines-and-the-branching-setting.md).

## [2026-11-17] done | Brief 35 - shorter descriptions for the five largest listings (v0.58.0)

The listings of `code-structure` (1,343 to 654 characters), `design-pipeline` (1,308 to 835), `design-md-library` (1,172 to 791), `base-ui` (1,129 to 750) and `codegraph` (1,020 to 678) keep what the skill is, its trigger phrases and its "not for" line, and drop the restated body. `claude plugin details`: about 6,600 tokens always-on, from about 7,400. `check-skills` and `corpus/lint.sh` pass. No board ticket. See [the brief](briefs/done/35-shorter-descriptions-for-the-five-largest-listings.md).

## [2026-11-17] blocked | Briefs 36, 37 and 38 - three owner picks

Filed in `briefs/blocked/`, each waiting on the owner: 36, prune or keep the four Vercel skills with no recorded call (about 620 tokens a session, the stocktake's F1); 37, stop the plugin registering the four workflow agents, which a session lists twice (about 800 tokens, and an unguarded copy); 38, `brief-auditor` leaves draft, goes, or gets its trial. Each brief gives the options and a recommendation. Nothing is built.

## [2026-11-17] fix | corpus-flow's grill and plan-split-dispatch's wave rule match the day's releases (v0.58.1)

Found on a read-back of briefs 32 and 34. `corpus-flow` §3 and §3a asked for one batch of questions and now ask one explained question per message. `plan-split-dispatch` states when a wave runs at once (across repos, or with subagents that do not commit) and when briefs of one repo run in turn (the `brief-builder` commits). Briefs 36 and 37, still blocked, had two facts corrected: `disable-model-invocation` does take a skill out of a session's list, so brief 36 offers a name-only pick, and `claude plugin details` prints `Agents (0)`. The done briefs are unchanged.

## [2026-11-17] decision | Review runs on Opus, the advisor stays, effort follows the session

The owner was shown a month of subagent runs (2026-10-19 to 2026-11-17, 624 runs) and answered three questions. Review runs on Opus: this replaces `plan-split-dispatch`'s "finders default to sonnet, at most one opus finder" and `brief-auditor`'s sonnet pin (brief 39). The advisor model set in the owner's settings stays as it is, inside subagents too. Effort is set by the session, so no dispatch names an effort level. The first is recorded in [decisions.md](wiki/decisions.md); the other two change no file here.

## [2026-11-17] done | Brief 39 - review runs on Opus (v0.59.0)

Every review finder and `brief-auditor` run on opus, and step 7 is done when the delivery names each review run and its verdict, or why the gate was skipped. `check-skills`, `measure.mjs` (4,869 tokens on invoke, no cut), `corpus/lint.sh` and the install-agents test pass. Owner steps: the paid evals, the plugin update, a re-run of `scripts/install-agents.mjs`. On the board as my-personal-skills-39. See [the brief](briefs/done/39-review-runs-on-opus.md).

## [2026-11-17] maintenance | status.md split at the page cap

`wiki/status.md` reached 200 body lines. Its six entries of 2026-11-10 and 2026-11-11 moved verbatim to [status-2026-11-10-and-11.md](wiki/status-2026-11-10-and-11.md), with a pointer left behind.

## [2026-11-17] done | Brief 40 - an opus dispatch names its reason, and the trivial tier goes (v0.60.0)

`plan-split-dispatch` has two tiers. An opus dispatch names the senior criterion it meets; with none it goes out on sonnet. From a month of runs: 33 of 84 opus builds met no listed criterion (3.26M output tokens, an upper bound), and nothing was ever classed trivial. `check-skills`, `measure.mjs` (4,864 tokens on invoke, no cut) and `corpus/lint.sh` pass. Owner step: the paid evals before the plugin update. On the board as my-personal-skills-40. See [the brief](briefs/done/40-an-opus-dispatch-names-its-reason-and-the-trivial-tier-goes.md).

## [2026-11-17] done | Brief 41 - the design pipeline dispatches its agents by type (v0.61.0)

`design-pipeline` says to dispatch the director, sketcher, judge and critic by agent type, never as `general-purpose` with the definition pasted in: 110 runs went out pasted in a month, without the definitions' tool lists. `check-skills`, `measure.mjs` (3,128 tokens on invoke, no cut) and `corpus/lint.sh` pass. One question for the owner is on the ticket: whether five `effort: high` lines stay. On the board as my-personal-skills-41. See [the brief](briefs/done/41-the-design-pipeline-dispatches-its-agents-by-type.md).

## [2026-11-17] unblocked | Brief 38 - the owner picked "run the trial first, on Opus"

`brief-auditor` keeps its DRAFT sentence and gets its five-brief trial, on opus (brief 39 set the model). The transcripts show the trial never ran: 48 `brief-builder` runs since 2026-11-12 and no `brief-auditor` run. The brief is back in `briefs/todo/` with a "Trial results" section to fill.

## [2026-11-17] todo | Briefs 42 and 43 - two findings that need runs before a rule

Filed, not built. 42: a trial of splitting a long brief into parts with a hand-off note, because the 29% of subagent runs with 100 or more API calls carried 78% of the month's cache-read tokens; no budget number enters a skill before the trial. 43: builders write repo files through the shell (sonnet: 3 Edit and 66 Write calls against 16,357 shell calls), which skips the plugin's format hook; the brief finds the cause before any rule is written. Its two steps ran the same day: the transcripts, then one toy brief built twice on sonnet, once with a line telling the builder to use Edit and Write. Both builds used the shell for every read and write, in six API calls each, so the cause is the model's way of working and a one-line rule does not move it. The brief now holds a recommendation (no rule for the builder) for the owner's pick. On the board as my-personal-skills-42 and -43.

## [2026-11-17] fix | The opus-reason rule covers first dispatches only (v0.61.1)

Found on a read-back of brief 40. Step 4's new sentence would also have sent an escalated chunk, a fix agent and a review finder to sonnet, since none of them meets a step 2 criterion. It now says "a first dispatch on opus", and the configuration reference names the three exceptions. Brief 43's findings were corrected the same way: its cost claims are marked as inferences, because neither test run used Edit. Brief 38 tells the controller to pass `model: opus` on each trial dispatch until the install script is re-run. The done briefs are unchanged.

## [2026-11-19] done | Brief 25 - Cloudflare's security audit, vendored and run on ward-auth

The skill shipped in v0.54.0 on 2026-11-15. Its first run, source-only on ward-auth's `api/` and `shared-library/`, finished on 2026-11-17 with nine `needs_validation` records and none confirmed or rejected. The owner chose to fix first and keep no report, because ward-auth's repo is public, so nothing about a lead is in any repo; the fixes land there with plain commit messages. Step 4's numbers: 25 dispatches, about 3.8M tokens (2.8M of them recorded), about 4 h 15 min of wall time over three sessions against the 1 h accepted. The next targets are the owner's call, at about 4M tokens and half a day each. See [the brief](briefs/done/25-vendor-cloudflare-security-audit-and-run-it-on-ward-auth.md).

## [2026-11-19] unblocked | Brief 36 - the owner picked "prune"

The four unused Vercel skills go: `vercel-composition-patterns`, `vercel-react-best-practices`, `vercel-react-native-skills` and `vercel-react-view-transitions`. `web-design-guidelines` and `writing-guidelines` stay. The brief is back in `briefs/todo/`.

## [2026-11-19] done | Brief 36 - the four unused Vercel skills pruned (v0.62.0)

The owner picked prune. `vercel-composition-patterns`, `vercel-react-best-practices`, `vercel-react-native-skills` and `vercel-react-view-transitions` are removed, with their `ATTRIBUTION.md` and README rows and the "Vercel suite" clauses of the plugin descriptions. About 620 tokens a session once the plugin updates. 29 skills; `check-skills` and `corpus/lint.sh` pass.

## [2026-11-19] unblocked | Brief 37 - the owner picked "move the sources out of agents/"

The four workflow agents move to a folder the plugin does not register, and `scripts/install-agents.mjs` reads them from there. The brief is back in `briefs/todo/`.

## [2026-11-19] done | Brief 37 - the workflow agents' sources moved out of agents/ (v0.63.0)

The four workflow agents' sources moved to `agent-sources/`, which the plugin does not register, so each shows once in the agent list (about 800 tokens a session saved) and the unguarded plugin copies no longer exist. `install-agents.mjs` and its test follow; `plan-split-dispatch` dropped its "never the plugin copy" clause. The install-agents test, `check-skills` and `corpus/lint.sh` pass.

## [2026-11-19] done | Brief 43 - builders' shell writes: no rule, on the owner's pick

The cause is the model's own way of working in this agent: whole files written in one or two shell commands. The owner took recommendation 1, no rule for the builder. No skill, agent or hook file changed and the version stays at v0.63.0.

## [2026-11-19] done | Brief 28 - the estate redesign board

All 23 redesigns on the board were approved on 2026-11-13 and built: 20 wait for the owner's deploys, 3 are done. The brief moves to `done/`; no skill changed and the version stays at v0.63.0.

## [2026-11-19] done | Brief 38 - brief-auditor kept after its trial (v0.64.0)

Five built briefs in four repos; the auditor found a defect the controller had missed in each and marked nothing wrong, at about 88k tokens a run. The owner picked keep, after every builder. The DRAFT sentence goes; the controller's own pass checks a closeout by its files.

## [2026-11-19] done | Brief 42 - long briefs split at their steps (v0.65.0)

Three trial rows and a comparison with the day's one-run builds: a run's cost per call doubles past about 100 calls, and the split parts stayed at 40k to 91k cached tokens a call with no rework from their notes. The owner adopted the controller's split at the brief's steps; the rule is in wave mode step 3b and the builder's "A part of a brief".

## [2026-11-20] research | Four skill sources: anidoodle, pstack's no-comments and statechart, Google's EGM

The owner asked whether four outside sources belong in the library. Read at pinned commits, nothing installed: anidoodle not now (no page in the estate asks for drawn art), no-comments no (it deletes what house-style rule 24 asks for, and needs half of pstack), statechart worth vendoring from cursor/plugins after a trial (refused this session: no JRE download), EGM not installed but three ideas worth writing fresh. Nothing filed; the owner's three questions are at the end of [the page](wiki/skill-sources-2026-11-20.md).

## [2026-11-20] answers | The four skill sources: anidoodle kept for later, statechart and EGM dropped

The owner's answers to the morning's research. anidoodle stays out of the library with its own page for a future project, [anidoodle.md](wiki/anidoodle.md), which also answers whether it could serve game-engine's animation engine: not at run time; possibly as a third contestant, for animated frames, in game-engine's brief 13 sprite trial; and two edge rules that its brief 11 lacks. statechart is dropped; a flow view for brief-board was researched in brief-board's own wiki instead. The three EGM ideas are dropped and none is filed.

## [2026-11-20] done | no-comments vendored with its suite (v0.66.0)

On the owner's ask, pstack's `no-comments` with the `comment-sicko` agent, `poteto-mode`, `why`, `architect` and the Claude Code adapter (`docs/harness/claude-code.md`, its agent names moved to the `personal-skills:` prefix), from cursor/plugins' Claude Code tree at `aaeb0ea`. All run only by name; poteto-mode's `scripts/` stay out, and its PR-landing and worktree-cleanup playbooks don't run here. The decision is on [decisions.md](wiki/decisions.md); house-style rule 24 is unchanged. `decisions.md` passed 200 lines, so its three house-style calls moved, unchanged, to [decisions-house-style.md](wiki/decisions-house-style.md). `check-skills` (33 skills), the script tests (16) and `corpus/lint.sh` pass.

## [2026-11-23] research | Check speed: where builds spend time in checks, and what to cache

The owner asked about selective test runs and caching. Measured from 145 builder transcripts and step timings in almanac and imbatranim-apps, nothing changed in any repo: checks are about 16% of builders' active time (median builder 15%, slowest tenth over half). Repeated full gates cost about 1.6 h over two weeks, mostly in ten builders; ESLint is half of every gate and its typed rules can't be cached soundly, so the largest lever is a spike moving them to oxlint. Prettier's cache needs its own location, since the formatter hook deletes the default one. Ranked changes, tool-by-tool limits and five candidate briefs (none filed) are on [the page](wiki/check-speed-2026-11-23.md).

## [2026-11-23] research | modern-web-guidance: vendor 20 guides, never install it (briefs 44, 45)

The owner asked whether GoogleChrome/modern-web-guidance helps and how to bring it in without a global install. Read at `2b4aa13` (v1.0.2) with its npm package; nothing installed or run. Its installed skill runs `npx -y modern-web-guidance@latest` on every web task, starts a telemetry process and tells the agent to push upgrades, so it is not installed anywhere. Twenty of its 211 guides fit the stack, are current and aren't covered by our skills or ruled out by base-ui rule 13. [Brief 44](briefs/done/44-a-web-platform-skill-vendored-from-modern-web-guidance.md) vendors them at that pin into a new first-party `web-platform` skill with the estate's browser policy (its draft SKILL.md is the brief's appendix); [brief 45](briefs/done/45-a-re-vendoring-procedure-for-pinned-upstreams.md) writes the procedure for taking a new pin as a reviewed diff. See [the research page](wiki/modern-web-guidance-2026-11-23.md). Also a todo from the odysseus research (Wicket's corpus): [lint wiki pages older than the code they link](todos/lint-pages-older-than-the-code-they-link.md).

## [2026-11-23] answers | modern-web-guidance grilled: briefs 44 and 45 settled, brief 46

The owner's answers: a new `web-platform` skill (not a base-ui folder); Firefox and desktop Safari must keep working like the iPhone (brief 44 records the browser policy in `wiki/decisions.md`); brief 45 pins the two Vercel guideline fetches. [Brief 46](briefs/done/46-the-browser-policy-in-every-repos-web-rules.md) adds the browser policy to the sixteen repos' `.claude/rules/web.md` and to house-style's template, after 44.

## [2026-11-24] done | Brief 44 - the web-platform skill, 20 guides vendored from modern-web-guidance (v0.67.0)

A new first-party `web-platform` skill: the browser policy as seven rules (Chrome on Android first; Safari on iPhone, Firefox and desktop Safari kept working; the floor is Baseline Widely available) and an index of 20 guides copied from GoogleChrome/modern-web-guidance at `2b4aa13` by `scripts/vendor-modern-web-guidance.mjs`, which turns the CLI pointers into links and the `esm.sh` imports into npm names and writes nothing while a package runner or CDN line remains. Two corrections to the research's draft, checked at the source: rule 7 names React's own `<ViewTransition>` from React 19.3 (its docs say never call `startViewTransition()` there) and keeps `flushSync` for 19.2; the `content-visibility` row says `auto` additive, `hidden` fallback. Both decisions are on [decisions.md](wiki/decisions.md); the outcome is in [the brief](briefs/done/44-a-web-platform-skill-vendored-from-modern-web-guidance.md). Brief 46 can start; brief 45 can now point at the script.

## [2026-11-24] done | Brief 45 - the re-vendoring procedure, pin ages in stocktake, the two Vercel fetches pinned (v0.68.0)

`docs/vendoring.md` says how to vendor a source and how to take a new pin as a reviewed diff (clone in a scratch folder, diff on the vendored paths, read for installs and fetches, licence compare, copy, checks). Stocktake lists each pin with its age. `web-design-guidelines` and `writing-guidelines` now fetch at `434b7f9` and `83e2316`, not `main`. No existing pin moved. Outcome in [the brief](briefs/done/45-a-re-vendoring-procedure-for-pinned-upstreams.md).

## [2026-11-24] done | Brief 46 - the browser policy in every repo's web rules (v0.68.1)

One bullet (Chrome on Android decides what to build; the other browsers must keep working; read `web-platform` before a feature past Baseline Widely available) in the `.claude/rules/web.md` of 15 repos, one commit each, and in house-style's `web.md` bullet and template. imbatranimOS skipped: the owner paused it. Outcome in [the brief](briefs/done/46-the-browser-policy-in-every-repos-web-rules.md).

## [2026-11-24] briefs | 47-51 from the open todos (the owner's ask of 2026-11-24)

The owner asked to promote what's possible. Five todos became briefs: [47](briefs/done/47-house-style-ships-the-one-pass-check-runner.md) house-style ships the gate runner (imbatranimOS's variant) and the Prettier and dependency-cruiser caches, and syncs game-engine, the one adopter without it (trips and vps-deploy have no house-style gate, so they're out); [48](briefs/done/48-the-builder-rhythm-for-the-check-tail.md) the builder rhythm for the check tail, after 47; [49](briefs/done/49-lint-wiki-pages-older-than-the-code-they-link.md) a stale-page warning for `lint.sh`, measured on three corpora before anything is built; [50](briefs/done/50-spike-oxlint-for-the-typed-lint-rules.md) and [51](briefs/done/51-spike-typescript-7-for-tsc.md) the oxlint and TypeScript 7 spikes on imbatranim-apps, in scratch clones, on a quiet machine, never together. The spikes end in an owner question; adoption is a later brief.

## [2026-11-24] done | Brief 49 - the stale-page lint, measured and not built

The check (a wiki page's linked files with a commit dated after its `updated:`, dropping reformats and pure renames) ran as a throwaway script over Wicket, brief-board and almanac: 45 links, 13 warnings raw and filtered, all in Wicket, and 1 of them stale (`architecture.md`'s settings list lacks `WICKET_CLOUD_THINK`), 11 fine, 1 noise (a lint clean-up). Far under the more-than-half threshold, so no skill change and the idea is closed. The filter dropped nothing, the warnings follow link count, and brief-board and almanac name code in backticks rather than linking it. Per-warning verdicts and the Wicket notes are in [the brief](briefs/done/49-lint-wiki-pages-older-than-the-code-they-link.md).

## [2026-11-25] todo | Brief 52 - each app keeps its own theme key

Filed from the owner's report that the colour-mode picker acts across apps. Seven apps on the shared domain keep the
choice under the bare `theme` key, copied from base-ui's `theme.md`. The reference moves to `<app>.theme` with a
one-time carry-over, and check-base-ui gets a rule 14 error (house-style 1.4.0). Each app's rename is its own brief.

## [2026-11-25] done | Brief 47 - house-style 1.4.0 ships the gate runner and the cache flags (v0.69.0)

`house-style/bin/check.mjs` is imbatranimOS's runner (every step runs after one fails, a line per step, the log in `node_modules/.cache/check/last.log`, `+` for steps side by side), with seven `node:test` tests. The skill's scripts table, `adoption.md` §3 and §7 and the house-style README give `check`, `format:check` and `check:conventions` as the 24 repos run them, with Prettier's own cache folder and `depcruise --cache`. House-style 1.4.0 has a CHANGELOG upgrade note and the tag `house-style-v1.4.0` (not pushed). game-engine was synced to it. Full gate there: 4 min 06 s before, 4 min 07 s cold after, 1 min 00 s warm (load 0.97, 2.14, 2.42). The board was not updated because brief-board was not available in this session. See [the brief](briefs/done/47-house-style-ships-the-one-pass-check-runner.md).

## [2026-11-25] done | Brief 48 - the builder rhythm for the check tail (v0.70.0)

`brief-builder` now runs `check:fast` and the touched tests after each step and the full gate once, after its last code change; after a failure it re-runs the failing step, then the gate once more; it reads `node_modules/.cache/check/last.log` instead of re-running, and never wraps the gate in a short `timeout`. plan-split-dispatch's heavy-checks bullet, corpus-flow's brief template and house-style's gate row and `CLAUDE.md` template say the same; the two front-door `SKILL.md` files are untouched (token counts unchanged). The board was not updated because brief-board was not available in this session. See [the brief](briefs/done/48-the-builder-rhythm-for-the-check-tail.md).

## [2026-11-25] done | Brief 52 - each app keeps its own theme key (v0.71.0, house-style 1.5.0)

`theme.md` and rule 14 now use `<app>.theme`, with a one-time carry-over from the bare `theme` key (never written or deleted). `check-base-ui` reports a bare `"theme"` key in `getItem`, `setItem` or a `KEY` constant as a rule 14 error; a legacy-named function or constant may read it, tests are skipped, and 269 house-style tests pass. The release is house-style 1.5.0 because 1.4.0 was the gate runner; the tag `house-style-v1.5.0` is local. Apps rename in their own briefs, with no sync needed first. The board was not updated because brief-board was not available in this session. See [the brief](briefs/done/52-each-app-keeps-its-own-theme-key.md).

## [2026-11-25] done | Brief 50 - the oxlint spike, adopt with conditions

On a game-engine scratch clone (`a0aefdb`, oxlint 1.95.0, oxlint-tsgolint 7.0.2008), the five typed rules in
`oxlint --type-aware` matched typescript-eslint at HEAD, on a 41-case probe set and on four past fixes. The one
exception is two `no-unnecessary-type-assertion` shapes oxlint misses (3 of 313 at game-engine's fix). Lint fell from
55 s to 16 s, and to 4.3 s with ESLint's cache; without types, only a Tailwind stylesheet change slips past the cache,
fixed by hashing the stylesheet into the config. The page, [oxlint-spike.md](wiki/oxlint-spike.md), has the
house-style 2.0.0 change, each adopter's steps (Astro and stray test tsconfigs among them) and the recommendation.
Owner question: adopt it in house-style or not? Nothing that ships changed. The board was not updated because
brief-board was not available in this session. See [the brief](briefs/done/50-spike-oxlint-for-the-typed-lint-rules.md).

## [2026-11-25] done | Brief 51 - the TypeScript 7 spike, adopt with conditions

On a game-engine scratch clone (`a0aefdb`, TypeScript 7.0.2 beside 6.0.3), `npm run check` passed with `tsc` on 7 after one
fix (`baseUrl: null` in the docs tsconfig). Diagnostics matched at HEAD and on 38 seeded errors, bar one column. Typecheck
fell from 32.5 s to 7.2 s and the gate from 233 s to 213 s. Only typescript-eslint, eslint-plugin-n and
dependency-cruiser load the API, so they stay on 6; TypeScript 7 goes in as an `ts7` alias, and npm's bin-link order decides
that `tsc` is 7, which adoption must check. Owner question: move house-style's `tsc` to 7 or not? Nothing that ships
changed. The board was not updated because brief-board was not available in this session. See [the brief](briefs/done/51-spike-typescript-7-for-tsc.md).

## [2026-11-30] blocked | ui-sdk research, parked until it settles

The owner asked whether Vercel's ui-sdk should replace Base UI across the estate, with full use of its features in
scope. Verdict: not now. It was `0.1.0-beta.20` with 20 betas in 18 days, and a full adoption came to about 80 to 95
briefs for small gains; its agent bridge has no consumer in the estate. The page is
[ui-sdk-2026-11-30.md](wiki/ui-sdk-2026-11-30.md). The follow-up waits in
[todos/blocked/](todos/blocked/revisit-ui-sdk-once-it-settles.md) until ui-sdk ships 1.0 or its work lands in Base UI.
The Base UI decision stands. Nothing outside the corpus changed.

## [2026-12-01] decision | No comments: house-style rule 24 follows pstack's no-comments rule

The owner had the estate's code cleaned to the no-comments rule (Comment Sicko) and the conflict with rule 24 settled the
same way: rule 24 is now no comments, with the kept kinds, and a "for now" goes in a corpus todo instead of a dated
comment. house-style 1.6.0 ships without comments and changes no rule; v0.72.0. The decision is in
[decisions-house-style.md](wiki/decisions-house-style.md). The library's scripts, hooks and house-style lost 524 comments;
skill templates under `references/` and the vendored skills are untouched. Owner steps: the plugin update to 0.72.0, and
each repo's `house-style:sync` to 1.6.0 when convenient.

## [2026-12-02] brief | Task 53: research juxtopposed's design work

The owner asked for design patterns from juxtopposed's public Figma work and a refresh of the design skills from them.
Filed [task 53](briefs/done/53-research-juxtopposeds-design-work-for-the-design-skills.md): research only, a judged
pattern page, and one follow-up brief per skill change. The Satchel and Postern interaction briefs filed the same day
read its page. Nothing outside the corpus changed.

## [2026-12-02] brief | Task 54: survey the estate for shared code and plan a libraries repo

The owner asked for a look at shared functionality across the estate and more libraries, gathered in one repository
and vendored into the repos that need them as compiled copies with a README linking the source, the way Ward's library
is vendored today. Filed [task 54](briefs/done/54-survey-the-estate-for-shared-code-and-plan-a-libraries-repo.md):
survey and plan only; the libraries repository skeleton and each library become follow-up briefs.

## [2026-12-02] research | Task 53 done: juxtopposed's design work judged for the design skills

[juxtopposed-2026-12.md](wiki/juxtopposed-2026-12.md) lists her Figma community files and tools and judges 15
patterns against the estate and the skills; its Satchel and Postern section confirms those apps' motion briefs and
changes no value. The evidence is on [juxtopposed-2026-12-sources.md](wiki/juxtopposed-2026-12-sources.md). Most of
what she does well is already in the skills; three gaps became briefs 55 (base-ui motion tokens and the open trigger
look), 56 (the design director lists today's faults) and 57 (design-md-library checks a palette on a real screen),
each on the board for the owner's pick. Her Figma profile and CodePen sit behind a verification page, so the file
list comes from her video descriptions. No skill changed; no version change.

## [2026-12-02] research | Task 54 done: the estate's shared code surveyed, a libraries repository planned

[shared-libraries-2026-12.md](wiki/shared-libraries-2026-12.md) records the three ways code travels between repos today
and judges 29 candidate groups against the qualifying rule (two consumers or a filed second copy, a contract of a few
lines, no app data model). One library is Now: `theme`, the Light / Dark / System store and boot script copied into 15
apps. [shared-libraries-2026-12-repo.md](wiki/shared-libraries-2026-12-repo.md) designs the `libraries` repository.
Filed [58](briefs/done/58-the-libraries-repository-skeleton.md) (the skeleton, with Ward's compiled copy and a link
file) and [59](briefs/done/59-a-theme-library-and-wicket-on-it.md) (the theme library, wicket first, five switch
briefs), both on the board. The Ward sign-in move and the notes for three briefs in other repos went to the
controller. No skill changed; no version change.

## [2026-12-04] research | Task 60 done: viby-toolkit judged for the personal skills

[viby-toolkit-2026-12.md](wiki/viby-toolkit-2026-12.md) maps every piece of viby-toolkit (read at `15362dba75a0`, no
licence, nothing run) to the library's nearest one and judges 14 ideas. Six are adopted as briefs with tickets:
[61](briefs/done/61-the-corpus-lint-checks-the-version-lines-agree.md) a version check in the lint,
[62](briefs/done/62-verify-brief-checks-the-test-net-and-builders-never-weaken-a-check.md) the test net in
`verify-brief` and the never-weaken rule for builders,
[63](briefs/done/63-review-findings-quote-their-line-and-say-what-was-not-checked.md) quote-checked review findings,
[64](briefs/done/64-stocktake-counts-the-whole-skill-listing-against-its-budget.md) the whole listing against its
budget, [65](briefs/done/65-vendoring-checks-for-hidden-characters-and-encoded-blobs.md) hidden characters in vendored
files and [66](briefs/done/66-diagnose-restores-service-before-the-root-cause.md) live breakage in `diagnose`. None adds
a skill. Evidence on [viby-toolkit-2026-12-sources.md](wiki/viby-toolkit-2026-12-sources.md). No skill changed; no
version change.

## [2026-12-04] build | Brief 55 done: base-ui motion tokens and the open trigger look

Rule 7 gained the five timing tokens, the one-off value, the shorter exit, no `transition-all` and the reduced-motion block; rule 4 gained `data-popup-open:`. `tailwind.md` records the Tailwind 4.3.5 check (unused non-namespace `@theme` variables are not emitted, so durations live in `:root` in `@layer base`). Literal durations in seven references became token classes; Menu and Popover triggers show when open. v0.73.0, no app changed.

## [2026-12-04] build | Brief 56 done: the design director lists today's faults

The director's directions file gained item 2, "Today's faults" (3 to 6, each seen in a named screenshot), and each direction a line per fault saying how it settles it. `hand-offs.md` checks it at step 1 and passes it to the builder at step 6; the critic does not get the list. v0.74.0.

## [2026-12-04] build | Brief 57 done: design-md-library checks a palette on a real screen

The method gained step 4, "Check it on the product" (real screen, light and dark, fix in the token, pass mark is the building skill's Floor), and step 3 names the roles and the 3 to 5 hues. The from-scratch section checks the palette found in the code the same way. v0.75.0.

## [2026-12-04] build | Brief 58 done: the libraries repository skeleton

The local `libraries` repository exists (no remote): npm workspaces under `packages/`, `build-library.mjs` on Ward's
rollup recipe, `npm run vendor -- <library> <consumer>[/<folder>]`, `npm run versions [-- <library>]`, Ward's
compiled copy at 1.2.0 in `ward/` with `ward.md`, README, `CLAUDE.md` and the house-style 1.6.0 harness; its
`npm run check` passes. `npm run versions -- ward` lists 26 copies: 24 at 1.1.0, gatehouse at 1.2.0,
comercial-website at 0.4.0. [shared-libraries-2026-12-repo.md](wiki/shared-libraries-2026-12-repo.md) records where
the build differs from the plan. No skill changed; no version change.

## [2026-12-04] build | Brief 59 done: a theme library, and wicket on it

`@libraries/theme` 1.0.0 is in the `libraries` repository: the Light / Dark / System store with `useTheme` and
`useResolvedTheme`, the ES5 boot script, and the `themeBoot` Vite plugin, with the carry-over from the bare `theme`
key off unless asked; its `npm run check` passes. Wicket vendors it in `web/vendor/theme/`, its store module is five
lines and its `index.html` has no script; its check, theme e2e spec and build pass. base-ui's `theme.md` gains "The
theme library" and rule 14 names it, v0.76.0. Switch briefs filed with tickets: brief-board 31, gazette 24, lantern
30, ro-housing 47, shelfmark 29. See [briefs/done/59-a-theme-library-and-wicket-on-it.md](briefs/done/59-a-theme-library-and-wicket-on-it.md).

## [2026-12-05] build | Brief 61 done: the corpus lint checks the version lines agree

`scripts/check-version.mjs` compares the plugin version's five places (plugin.json, the marketplace's metadata and
plugin entry, the README's Status line, a `docs/history.md` paragraph) and exits 0, 1 or 2; the corpus lint runs it
after `check-skills.mjs`. Seven tests on scratch trees. viby-toolkit credited for the idea. No version change. See
[briefs/done/61-the-corpus-lint-checks-the-version-lines-agree.md](briefs/done/61-the-corpus-lint-checks-the-version-lines-agree.md).

## [2026-12-05] build | Brief 62 done: verify-brief checks the test net, v0.77.0

`verify-brief` prints a `test net` line: each changed test file against the base, failing on a deleted test file,
fewer cases or assertions, a new skip or a new early `process.exit(0)`. `brief-builder` fixes a failing check in the
code, never in the check, and stops BLOCKED when the brief would need another check changed; `brief-auditor` marks an
unnamed lost test unmet; `review-and-verify.md` names the check and its limit. v0.77.0. See
[briefs/done/62-verify-brief-checks-the-test-net-and-builders-never-weaken-a-check.md](briefs/done/62-verify-brief-checks-the-test-net-and-builders-never-weaken-a-check.md).

## [2026-12-05] build | Brief 63 done: review findings quote their line, v0.78.0

`plan-split-dispatch` step 7's finders return the line they mean as `quote`, plus what they checked and what they
didn't. The controller checks each quote with `grep -nF` within 3 lines before acting on it, re-asks a silent finder
once, and snapshots the tree around the finders, putting back only what a finder changed. The delivery gains
`Review coverage` and `Not checked`. v0.78.0. See
[briefs/done/63-review-findings-quote-their-line-and-say-what-was-not-checked.md](briefs/done/63-review-findings-quote-their-line-and-say-what-was-not-checked.md).

## [2026-12-05] build | Brief 64 done: stocktake counts the whole listing, v0.79.0

`measure.mjs` totals the model-visible skill listing against an estimated budget: 25 skills, 15,736 characters, over
the 8,000 estimate for a 200k window and under 40,000 for 1M. The rubric ranks an over-budget total first, flags a
description that retells its steps, and asks overlapping skills to name each other in "Not for"; writing rule 1 says
both. No description changed. v0.79.0. See
[briefs/done/64-stocktake-counts-the-whole-skill-listing-against-its-budget.md](briefs/done/64-stocktake-counts-the-whole-skill-listing-against-its-budget.md).

## [2026-12-05] build | Brief 65 done: vendoring checks for hidden characters and encoded blobs

`docs/vendoring.md` greps a vendored path, and a new pin's added lines, for zero-width and text-direction marks and
base64 runs of 200 or more; the vendoring script's `FLAGGED` list adds those and a decode that runs its output. A
planted file was caught and a ZWJ emoji was not. The library's sweep found only the BOM literal in
`drawio_extract.py`, as expected. No version change. See
[briefs/done/65-vendoring-checks-for-hidden-characters-and-encoded-blobs.md](briefs/done/65-vendoring-checks-for-hidden-characters-and-encoded-blobs.md).

## [2026-12-05] build | Brief 66 done: diagnose restores service before the root cause

`diagnose` gains "When users can't work now" before phase 1: save the evidence first, read only; propose the step
easiest to undo that restores service, for the owner to run; change no code while it is down; then phase 1 with the
saved input as a replay loop. Its `incident` entry gains the timeline and the restoring step, and the description
"the site is down". v0.80.0. This closes the viby-toolkit briefs 61 to 66. See
[briefs/done/66-diagnose-restores-service-before-the-root-cause.md](briefs/done/66-diagnose-restores-service-before-the-root-cause.md).

## [2026-12-06] maintenance | Front-door rules from the skill-plugins research, evals skipped, v0.91.0

`grill-me`, `corpus-flow` and `plan-split-dispatch` changed rules, and `orchestrate` (two route rows in its references)
and `improve` (one line) now tell the owner to type `/security-audit` (see `docs/history.md` v0.91.0). No front-door
description changed. `corpus/CLAUDE.md` asks for the evals before such a bump; the owner chose to skip them on
2026-12-06. The reason: the triggering eval tests descriptions, and no case in `evals/` names `security-audit` or
`research` (grep). All five scenario files were read: none exercises a session file, a resume entry's shape, review
sizing or the fix loop; `corpus-flow` scenario 2 (a closeout) now meets the trap step, but its compliance doesn't
depend on it. Two `grill-me` scenarios do touch new lines: scenario 1 (no goal given) meets "ask why
first", and scenario 3 (the user pushes to stop) meets the predict-three stop. Both lines keep those scenarios'
compliance as written: the why question carries options and a recommendation, and predicted answers are put to the
user, with the open questions named, never settled silently. Those two scenarios are the ones to run if a check is
wanted. `wiki/evals.md` has no new row.

## [2026-12-06] ingest | Twelve skill plugins read and filed, brief 67

bmad-method, superpowers, gstack, mattpocock/skills, Understand-Anything, agent-reach, claude-mem, i-have-adhd,
addyosmani/agent-skills, ecc, the Karpathy skills and Vercel's agent-skills, each read at one commit with nothing run.
What came in landed as v0.81.0 to v0.91.0 and two script commits; the map, the order and what was left out for good
are on [wiki/skill-plugins-2026-12.md](wiki/skill-plugins-2026-12.md), the files read on its sources page. Four
calls went to [wiki/decisions-agent-workflow.md](wiki/decisions-agent-workflow.md), split from `decisions.md`, which
had passed 200 lines; three eval lessons to `wiki/evals.md`. ATTRIBUTION's Influences name each source. Filed: brief
67, which estate dependencies run install scripts; a perimeter smoke brief goes to vps-deploy.

## [2026-12-11] build | Brief 67: install scripts counted, blocked by default, house-style 1.7.0, v0.92.1

`scripts/list-install-scripts.mjs` read 44 lockfiles in 32 repos: 20 packages with an install script, three needing
theirs on Linux (`better-sqlite3` up to 12.x, `node-pty`, `electron`). That passes the brief's test, so house-style
1.7.0 sets `strict-allow-scripts=true` and its adoption step has each repo approve the three and deny the rest with
`npm install-scripts`. Checked on scratch copies of SocialEvents and oriel with npm 11.19.1. No estate repo changed.
See [wiki/install-scripts-2026-12.md](wiki/install-scripts-2026-12.md) and
[briefs/done/67-which-dependencies-run-install-scripts.md](briefs/done/67-which-dependencies-run-install-scripts.md).

## [2026-12-11] build | Brief 68: house-style 1.7.0 in libraries and uni-master's DWH project

libraries e289953, uni-master 39960f4. Both fail `npm ci` on an install script nobody reviewed. The DWH project denies its four; its build and test had no tsconfig and no tests to begin with. See [the brief](briefs/done/68-house-style-1-7-0-in-the-two-projects-without-a-corpus.md).

## [2026-12-12] todo | Task 69 filed: check-base-ui catches a focus ring that can't show

`outline-none` beside `focus-visible:outline-2` draws no ring in Tailwind 4, and `outline-hidden` doesn't help. It is in 33 places in four apps, whose own briefs fix them. [69](briefs/done/69-check-base-ui-catches-a-focus-ring-that-cannot-show.md) makes it rule 18 of base-ui and a check in house-style 1.8.0.

## [2026-12-12] todo | Tasks 70 to 72 filed: the dependency audit

The owner asked for an audit of every dependency, not only npm's, with upgrades where there is a known fault, the end of support or a fix we need. [70](briefs/done/70-house-style-1-9-0-the-lint-tools-without-known-faults.md): house-style 1.9.0, the lint tools without known faults. [71](briefs/done/71-a-script-that-audits-every-kind-of-dependency.md): a script that audits every kind of dependency. [72](briefs/done/72-security-updates-in-the-two-projects-without-a-corpus-libraries-and-uni-masters-dwh-project.md): security updates in the two projects without a corpus: libraries and uni-master's DWH project. Nothing was installed or changed here.

## [2026-12-12] todo | Task 73 filed: Node 26.15.0 and npm 11.21.3 in this repo, libraries and uni-master's DWH project

The owner asked to move every repo to Node 26, and npm with it. [Task 73](briefs/done/73-node-26-15-0-and-npm-11-21-3-in-this-repo-libraries-and-uni-masters-dwh-project.md) covers this repo and the two projects without a corpus, after Task 72. No code or version changed here.

## [2026-12-12] todo | The ui-sdk trial starts in three apps

The owner asked for ui-sdk briefs in Lectern, Oriel and Orangery, to learn whether it helps before the rest of the estate is decided, and chose to include its agent bridge in all three. The [parked todo](todos/blocked/revisit-ui-sdk-once-it-settles.md) records the trial and what was measured first; the base-ui skill and `check-base-ui` stay as they are, and each app holds its ui-sdk imports with a lint rule of its own.

## [2026-12-14] build | Brief 69: check-base-ui rule 18, a focus ring that can't show, house-style 1.8.0, v0.93.0

`outline-none` or `outline-hidden` beside `focus-visible:outline-2` (or any focus variant of an outline width) with no
outline style of that variant is now a `check-base-ui` error and base-ui's rule 18. Run over every app it found the 33
places the four apps' briefs list and two more in 3D-sandbox, and no false alarm. See
[the brief](briefs/done/69-check-base-ui-catches-a-focus-ring-that-cannot-show.md).

## [2026-12-14] build | Brief 70: house-style 1.9.0, the lint tools without known faults, v0.93.1

`eslint` 10.17.0 and `typescript-eslint` 8.75.0 bring `minimatch` 11, and `cross-spawn` 7.1.2 goes into the lockfile:
`npm audit` in `house-style/` from 10 to 0. Newspapper, atrium, game-engine, 3D-sandbox and imbatranimOS, synced on
scratch copies, lint with no new finding. See
[the brief](briefs/done/70-house-style-1-9-0-the-lint-tools-without-known-faults.md).

## [2026-12-14] build | Brief 72: security updates in libraries and uni-master's DWH project

libraries a608fb0 and uni-master 3710b08: `npm audit` reports 0 in both, and `npm ci` passes with install scripts
blocked. libraries' check passes; the DWH project's build and tests fail as they did before, for want of a
`tsconfig.json` and tests. See [the brief](briefs/done/72-security-updates-in-the-two-projects-without-a-corpus-libraries-and-uni-masters-dwh-project.md).

## [2026-12-14] maintenance | status.md split at the page cap again

`wiki/status.md` passed 200 body lines with brief 72's entry. Its seven entries of 2026-11-12 and 2026-11-13 moved
verbatim to [status-2026-11-12-and-13.md](wiki/status-2026-11-12-and-13.md), with a pointer left behind.

## [2026-12-14] build | Brief 73: Node 26.15.0 and npm 11.21.3 here, in libraries and in the DWH project

Every check passes on 26.15.0 as it did on 24. libraries needed the one cure the trial found, Vitest's
`--no-experimental-webstorage`; the DWH project's build and tests still lack a `tsconfig.json` and tests. See
[the brief](briefs/done/73-node-26-15-0-and-npm-11-21-3-in-this-repo-libraries-and-uni-masters-dwh-project.md).

## [2026-12-14] build | Brief 71: a script that audits every kind of dependency

a5d23d7, v0.94.0: `scripts/audit-dependencies.mjs`, house-style's dependency-audit reference and
[wiki/dependency-audit-2026-12.md](wiki/dependency-audit-2026-12.md). Over 29 checkouts it found every finding the
open security briefs list, with npm's counts unchanged since 2026-12-12; with the network off it exits 2 and names
each source. No workspace, root or linked name left the machine in a recording-server run. See
[the brief](briefs/done/71-a-script-that-audits-every-kind-of-dependency.md).

## [2026-12-14] maintenance | libraries is public on GitHub

The owner created the libraries repository's remote, a public GitHub repository named `libs`. Its whole history was
checked for personal and machine details before the first push. Its `CLAUDE.md` rule 7 now names `origin`, and a
new rule 9 keeps personal data out. See [shared-libraries-2026-12-repo.md](wiki/shared-libraries-2026-12-repo.md).

## [2026-12-18] research | The estate's shared code, looked at again; briefs 74 and 75 filed

The owner asked for more libraries, research and briefs first.
[shared-libraries-2026-12-18.md](wiki/shared-libraries-2026-12-18.md) re-checks the "Later" rows of 2026-12-02 and
reads what is new since (orangery, Lectern, oriel). One trigger fired: orangery is the third app with Web Push.
Filed [74](briefs/done/74-a-push-library-for-the-three-apps-with-web-push.md) (`@libraries/push` 1.0.0) and
[75](briefs/done/75-theme-1-1-0-sets-the-color-scheme-meta.md) (`theme` 1.1.0, the `color-scheme` meta), with switch
briefs in almanac, satchel and orangery. The Ward sign-in move is still open; its brief waits on the owner because it
changes the words users read. Nothing was built.

## [2026-12-20] build | Brief 74: the push library, 1.0.0

`@libraries/push` 1.0.0 in the libraries repository (`9b616a4`): `push.js` with the browser helpers almanac, satchel
and orangery each carried and `pushRegistration(scope, { registerUrl?, waitMs? })`, and `push-server.js` with
`webPushSender` (the app passes web-push's `sendNotification` in), `deliverPush` (sent, gone or failed, never throws)
and `pushServiceOf`. No dependencies, no imports in either bundle, the libraries check passes. A `deliverPush`
overload for a send that needs its TTL followed the same day, for orangery's send; 32 tests. Built from a
cloud session; brief-board was not installed there. No version change. See
[the brief](briefs/done/74-a-push-library-for-the-three-apps-with-web-push.md).

## [2026-12-20] build | Brief 75: theme 1.1.0 sets the color-scheme meta

`theme` 1.1.0 in the libraries repository (`2fc056b`): `colorSchemeMeta` sets the first color-scheme meta to `light
dark` for System and to the choice otherwise, in the store and the boot script; without it the script is 1.0.0's byte
for byte, held by a snapshot recorded from 1.0.0. The base-ui skill's theme reference follows, v0.95.0 (`96a72d4`).
Owner step: the plugin update to 0.95.0. See [the brief](briefs/done/75-theme-1-1-0-sets-the-color-scheme-meta.md).

## [2026-12-21] research | Shared code, a third look; ward-auth 1.3.0 and task 76 filed

The owner asked to see what else could become a library, research and briefs only.
[shared-libraries-2026-12-21.md](wiki/shared-libraries-2026-12-21.md) scanned every checkout for exact and near
copies and re-checked the "Later" rows. Contrast moves from Later to No: five scripts read four stylesheet forms. The
owner answered the Ward question: one set of sign-in words for every app, and "Sign-in cancelled." for a sign-in
cancelled at Ward. Filed wzd_auth's brief 15 (ward-auth 1.3.0: `authMessages`, `useSignInForm`, `sameOrigin`
exported), switch briefs in almanac, orangery, shelfmark, brief-board, lantern, wicket, satchel, gazette, atrium and
newspapper, and [76](briefs/done/76-house-style-1-10-0-ships-the-fast-check.md) (house-style 1.10.0 ships
`bin/check-fast.mjs`). Nothing was built.

## [2026-12-21] grill | Ward 1.3.0's switches settled; Mercatus and the house-style rollout filed

The owner asked for every brief written and the open calls grilled. Answers: satchel, atrium and newspapper move to
the shared sign-in form, and each app's brief says which of Ward's three exports it takes; the Romanian apps show a
quiet line for `cancelled`. Filed comercial-website 55 (Ward
0.4.0 to 1.3.0) and the house-style 1.10.0 rollout, one brief per repo, with
[77](briefs/done/77-house-style-1-10-0-the-vendored-fast-check.md) here for the libraries repository. See
[shared-libraries-2026-12-21.md](wiki/shared-libraries-2026-12-21.md). Nothing was built.

## [2026-12-21] done | Brief 76 - house-style 1.10.0 ships the fast check

`house-style/bin/check-fast.mjs` (the `--relative` form), its four tests, the 1.10.0 changelog with the five switch steps and the docs lines; plugin v0.96.0, tag `house-style-v1.10.0`. Verified by `npm test` in `house-style/` (276 pass) and the corpus lint. See [the brief](briefs/done/76-house-style-1-10-0-ships-the-fast-check.md).

## [2026-12-21] done | Brief 77 - house-style 1.10.0, the vendored fast check

libraries synced to house-style 1.10.0; `check:fast` calls `vendor/house-style/bin/check-fast.mjs` and its own `scripts/check-fast.mjs` is deleted (libraries commit `fbd973c`). `npm run check` and a one-file `npm run check:fast` pass. See [the brief](briefs/done/77-house-style-1-10-0-the-vendored-fast-check.md).

## [2026-12-22] done | Brief 78 - a blinded ablation of this repo's agent-facing text

24 runs over two replayed briefs, $12.68. Every arm scored 19 to 19.5 of 20, so `corpus/CLAUDE.md` and `docs/writing-skills.md` failed the pre-registered rule and are deleted; the owner kept the plugin on here. The runs found a bug in the shipped rule 18, fixed in house-style 1.10.1; plugin v0.97.1. See [the brief](briefs/done/78-a-blinded-ablation-of-this-repos-agent-facing-text.md).

## [2026-12-22] build | Brief 79 - verified state machines and charted user flows, the shared part

Vendored `create-formal-verification-skill`, `maintain-formal-verification-skill` and `statechart` from cursor's pstack
(`559923e`), wrote the estate's rules page and house-style 1.11.0's `check-models.mjs`, and modelled this repo's own
Stop hook as the pilot; plugin v0.98.0. The pilot found three bugs, each replayed on the real hooks, filed as
[80](briefs/done/80-the-stop-hook-s-three-lost-checks.md) and not fixed here. Read 21 repos: 13 get a brief, 8 don't.
See [state-machines-2026-12-22.md](wiki/state-machines-2026-12-22.md) and
[the brief](briefs/done/79-verified-state-machines-and-user-flows.md).

## [2026-12-22] done | Brief 79 - verified state machines and charted user flows

Twelve repos have a brief on their branch `claude/state-machines-brief`, not thirteen: postern was retired on
2026-12-10. Writing them found two faults in the rules page, fixed before v0.98.0 is merged: the `.gitignore` exception
for verify skills did nothing, and a finding about access must not reach a public repo before its fix. See
[the brief](briefs/done/79-verified-state-machines-and-user-flows.md).

## [2026-12-22] done | Brief 80 - the Stop hook's lost checks

Four fixed, not three: a note for each save, a count of blocks that lives for one turn, a give-up message that waits for
the turn's end, and, found while building, a parent folder's passing check that forgot a nested package's failure. The
hooks' tests go from 32 to 41, and the replay keeps every rule; plugin v0.98.1. See
[the brief](briefs/done/80-the-stop-hook-s-three-lost-checks.md).

## [2026-12-22] todo | Brief 81 - the skills report the agents they send out

brief-board is getting a page that draws agents at work, and it can't see the auditor or the design agents, which never
write to the board. The owner chose that the session which sends them reports it.
[Brief 81](briefs/done/81-the-skills-report-the-agents-they-send-out.md) adds that to two skills. It waits for
brief-board 42.

## [2026-12-22] todo | Tasks 82 to 88 filed: an improvements sweep

Agents read this repo on 2026-12-22 for faults, dead code and structure, and each finding was read again in the code
before it became a brief. Nothing was built.

- [Task 82](briefs/done/82-push-1-1-0-turns-notifications-on-and-off.md), push 1.1.0 turns notifications on and off:
  the on, off and sign-out flow that Satchel, Almanac and Orangery each wrote.
- [Task 83](briefs/done/83-a-flaky-test-does-not-excuse-a-failed-lint.md), A flaky test does not excuse a failed lint:
  verify-brief passed a gate whose lint had failed.
- [Task 84](briefs/done/84-the-read-only-hook-sees-writes-inside-a-command.md), The read-only hook sees writes inside
  a command: 13 commands that write or run something passed the hook.
- [Task 85](briefs/done/85-the-builders-fence-covers-the-other-ways-to-lose-work.md), The builder's fence covers the
  other ways to lose work: `git checkout <file>`, `rm -rf $HOME/projects` and a push inside a heredoc passed.
- [Task 86](briefs/done/86-check-base-ui-finds-every-confirm-and-alert.md), check-base-ui finds every confirm and
  alert: rule 11 missed a `confirm()` in a ternary and an `alert()` beside an `alert:` key.
- [Task 87](briefs/done/87-the-deploy-template-takes-a-bad-snippet-back.md), The deploy template takes a bad snippet
  back: a failed validation left the bad file in the shared Caddy.
- [Task 88](briefs/done/88-the-dependency-audit-names-the-images-it-could-not-check.md), The dependency audit names
  the images it could not check: a `FROM` with an unknown variable was dropped in silence.

## [2026-12-22] todo | Tasks 89 to 98 filed: a read of the session transcripts

The owner asked what in the library could be better, going by how it is used. Two months of transcripts were counted
([the page](wiki/transcript-review-2026-12-22.md) says how), and each file a brief cites was read again. Nothing was
built.

- [Task 89](briefs/done/89-the-trigger-evals-ask-in-the-words-people-type.md), The trigger evals ask in the words people
  type: the 14 prompts are tidier than what people write, so they can't show why a skill stays silent.
- [Task 90](briefs/done/90-one-command-verifies-scans-and-pushes-a-built-brief.md), One command verifies, scans and pushes
  a built brief: `verify-brief` and `brief-auditor` ran after none of the last 436 builds.
- [Task 91](briefs/done/91-the-builders-standing-rules-move-into-its-agent.md), The builder's standing rules move into its
  agent: they lived in files outside the library, written again for each run.
- [Task 92](briefs/done/92-a-skill-for-working-through-a-backlog.md), A skill for working through a backlog: the main use
  of this library, and no skill loads for it.
- [Task 93](briefs/done/93-a-read-only-agent-that-finds-faults-in-code.md), A read-only agent that finds faults in code:
  58 generic agents did it with every tool in hand.
- [Task 94](briefs/done/94-an-agent-that-writes-briefs-and-nothing-else.md), An agent that writes briefs and nothing else:
  28 generic agents, with three versions of the same rules.
- [Task 95](briefs/done/95-long-findings-go-in-the-report.md), Long findings go in the report: two agents are told to
  write a file that Claude Code refuses.
- [Task 96](briefs/done/96-a-builder-can-stop-what-it-started.md), A builder can stop what it started: the fence takes an
  `rm` inside a container for the removal of the container.
- [Task 97](briefs/done/97-diagnose-hears-a-fault-in-plain-words.md), Diagnose hears a fault in plain words: it never
  loaded for a person in two months.
- [Task 98](briefs/done/98-stocktake-counts-what-is-used.md), Stocktake counts what is used: today that is a search by
  hand.

## [2026-12-22] stocktake | The mechanical half, at v0.98.1

The scripts of `stocktake` ran; no skill was scored. The listing is over its budget on a 200k window, and
`plan-split-dispatch` is 31 tokens under the compaction cut. [The page](wiki/stocktake-2026-12-22.md) has the sizes and
the pins' ages. The full run is still due.

## [2026-12-22] decision | `research` starts by itself, v0.99.0

The owner's answer to the transcript review. `research` loads when someone asks for research in plain words, and picks a
small or a full size first. `bootstrap-vps-deploy` and `corpus-docs-site` stay startable from plain words. The reasons are
on [decisions-agent-workflow](wiki/decisions-agent-workflow.md).

## [2026-12-22] briefs | 99 to 101, the rest of the transcript review

From the findings that had no brief yet and the `/insights` report of the same day. Nothing was built.

- [Task 99](briefs/done/99-a-long-build-stops-at-a-clean-point.md), A long build stops at a clean point: one run in five
  passes 100 calls and reads 69% of the tokens, and the builder can't see its own count.
- [Task 100](briefs/done/100-one-script-checks-a-built-image.md), One script checks a built image: 39 runs from ten hand-made
  scripts.
- [Task 101](briefs/done/101-a-memory-that-says-unbuilt-is-checked.md), A memory that says "unbuilt" is checked: 35 of 50
  such claims were wrong.
- 89 has a seventh case (`research`), and 92 stops when the usage runs low and picks up a part. Five transcripts had been
  counted twice, so the review page and 90 now say 432 builds, not 436.

## 2026-12-22 — Research: cutting builder context cost

Question (adopt-or-not): what cuts context/cache-read cost in long brief-builder runs, and what to adopt. Finding: the cost is context re-read per turn, growing with tool output; the main levers are behavioural and already filed (42 done, 48 done, 91 + 99 todo). API compaction/context-editing belong to the Claude Code harness, not a subagent, so not ours to set. Pages: wiki/builder-context-cost-2026-12.md (+ -sources). One UNVERIFIED item (Claude Code subagent context settings) deferred by the agent cap. No new brief filed pending owner's pick.

- 2026-12-22 (same day) follow-up: the research's UNVERIFIED item is now verified. A claude-code-guide agent read the Claude Code docs: the reachable per-subagent context knobs are `autoCompactWindow` (frontmatter v2.1.296+ / setting / env), a per-subagent `model`, `maxTurns`, and `bashOutputMaxChars`; output styles do not scope to subagents, so terseness stays in the agent body (brief 91). Pages wiki/builder-context-cost-2026-12.md(+sources) updated. A config trial brief is the open owner pick.
- 2026-12-22 — filed brief 105 (trial a smaller `bashOutputMaxChars` for builders), the config-side pick from the builder-context-cost research. Owner's call: leave `autoCompactWindow` at its ~400K default; this trial touches only the Bash output ceiling.

## [2026-12-22] done | Brief 89 — the trigger evals ask in the words people type

Seven implicit cases from real requests, 21 in all, with first scenario files for `diagnose` and `research`. No model was
called: the "before" run is the owner's, on this commit. See [the brief](briefs/done/89-the-trigger-evals-ask-in-the-words-people-type.md).

## [2026-12-22] done | Brief 83 — a flaky test does not excuse a failed lint

`verify-brief` runs the check a second time after the flaky tests passed alone, and reads the runner's steps: a failed lint
or type check in the same output is a failure again. See [the brief](briefs/done/83-a-flaky-test-does-not-excuse-a-failed-lint.md).

## [2026-12-22] done | Brief 88 — the dependency audit names the images it could not check

A `FROM` or `image:` whose variable has no value is listed as unchecked, with its line. The exit code stays as it was. See [the brief](briefs/done/88-the-dependency-audit-names-the-images-it-could-not-check.md).

## [2026-12-22] done | Brief 87 — the deploy template takes a bad snippet back

The deploy template puts the old Caddy snippet back when validation fails, and no longer starts a second pm2 process when a
reload fails. Its first tests run the real script against stand-ins. See [the brief](briefs/done/87-the-deploy-template-takes-a-bad-snippet-back.md).

## [2026-12-22] done | Brief 86 — check-base-ui finds every confirm and alert

Rule 11 reports a native dialog in a ternary and beside an `alert:` key, in house-style 1.11.1. The run over the estate's
`web` folders is left to the owner, because only this repo was at hand. See [the brief](briefs/done/86-check-base-ui-finds-every-confirm-and-alert.md).

## [2026-12-22] done | Brief 84 — the read-only hook sees writes inside a command

`agent-guard` reads `awk` and `sed` programs, output files given as a plain argument, `>&`, `git -c` and `rg --pre`, and
names what it refuses. Tested against 20,000 random programs run for real. See [the brief](briefs/done/84-the-read-only-hook-sees-writes-inside-a-command.md).

## [2026-12-22] done | Brief 85 — The builder's fence covers the other ways to lose work

The builder's half of the agent guard now stops a `git checkout` of a path or with `-f`, `git switch -f`, a delete of a
whole folder under home however home is written, and a push given to a shell as text. An unreadable pipe into a shell is
stopped in every mode. See [the brief](briefs/done/85-the-builders-fence-covers-the-other-ways-to-lose-work.md).

## [2026-12-22] done | Brief 96 — A builder can stop what it started

The agent guard lets a builder clean up after itself: it reads docker's own words apart from the program inside the
container, lets `docker rm -f` through for a container the run started by name, and reads a saved PID out of a file. See [the brief](briefs/done/96-a-builder-can-stop-what-it-started.md).

## [2026-12-22] done | Brief 94 — An agent that writes briefs and nothing else

`brief-writer` writes one brief under the number the caller gives, and the guard's new `writer` mode keeps it inside
`corpus/`. A trial brief from an old todo cited seven lines, all correct. See [the brief](briefs/done/94-an-agent-that-writes-briefs-and-nothing-else.md).

## [2026-12-22] done | Brief 95 — Long findings go in the report

The builder and the design critic put long findings in their reply instead of a file that Claude Code refuses, and the
design pipeline's controller saves the critic's. A trial critic returned about 105 lines with no refused call. See [the brief](briefs/done/95-long-findings-go-in-the-report.md).

## [2026-12-22] done | Brief 99 — A long build stops at a clean point

The builder's hook counts its calls and tells it at 90 and at 130 to finish the step and hand over, as a note that blocks
nothing. The live run with small limits is left for the owner. See [the brief](briefs/done/99-a-long-build-stops-at-a-clean-point.md).

## [2026-12-22] done | Brief 90 — One command verifies, scans and pushes a built brief

`scripts/ship-brief.mjs` is the gate for a built brief in one command: verify, fetch, scan every outgoing commit, say
whether the auditor is due, and push only with `--push`. The auditor is due by what a brief touches, not after every
builder: 7 of this repo's last 40 closes. See [the brief](briefs/done/90-one-command-verifies-scans-and-pushes-a-built-brief.md).

## [2026-12-22] done | Brief 100 — One script checks a built image

`scripts/check-image.mjs` replaces ten hand-made scripts: build, start, wait, versions, probes, remove. `ship-brief` says
when it is due. It ran for real on two small apps made for the purpose, not yet on the estate's own. See [the brief](briefs/done/100-one-script-checks-a-built-image.md).

## [2026-12-22] done | Brief 98 — Stocktake counts what is used

`stocktake` counts its own library's use from the transcripts: skills, typed commands and agents, with dates, in seconds.
The search by hand is gone from the rubric. The owner's transcripts have not been counted with it yet. See [the brief](briefs/done/98-stocktake-counts-what-is-used.md).

## [2026-12-22] done | Brief 101 — A memory that says unbuilt is checked

`scripts/check-memory.mjs` reads the agent's memory and lists each brief it calls unbuilt that is done. `corpus-flow` §4
now says a memory may name a brief, never its state. The run on the memory from before the clean-up is the owner's. See [the brief](briefs/done/101-a-memory-that-says-unbuilt-is-checked.md).

## [2026-12-22] done | Brief 102 — The three rule skills fit before the compaction cut

`base-ui`, `code-structure` and `house-style` each fit before the 5,000-token compaction cut as a whole. Their rules are
unchanged; the review lists, checker details, pins and adoption steps moved into `references/`. See [the brief](briefs/done/102-late-rules-fall-past-the-5k-compaction-cut.md).

## [2026-12-22] done | Brief 103 — The design skills name each other

`design-pipeline` names its neighbours' jobs. The same clauses for the vendored `hallmark` and `impeccable` wait for the
owner in `todos/design-skill-clauses-wait-for-approval.md`. See [the brief](briefs/done/103-design-skills-mutual-not-for-clauses.md).

## [2026-12-22] done | Brief 104 — Four descriptions cost a third less

The descriptions of `improve`, `grill-me`, `plan-split-dispatch` and `design-pipeline` cost 905 tokens a session, from
1,384, with every trigger phrase kept. Whether they trigger as well is the paid eval's to say, before the merge. See [the brief](briefs/done/104-trim-the-five-largest-always-on-descriptions.md).

## [2026-12-22] resume | v0.100.0 is built on a branch and waits for the paid eval and the merge

18 briefs are in `done/` and 91 is half done. `npm run check` passes on Node 26.15.0 with the working tree clean. The branch
is `claude/sweet-hamilton-5avlhy`, with a pull request against `main`. brief-board was skipped: this repo is not on it yet.
What could not be checked without the owner's machine is under "Not done" in the outcome notes of 84 to 86, 90, 94, 96
and 98 to 101.
Next, the owner: run the paid triggering eval on the commit of brief 89 and on the branch, then merge; after that the tag
`house-style-v1.11.1`, the plugin update and `node scripts/install-agents.mjs`.

## [2026-12-22] done | The hallmark and impeccable descriptions name their neighbours, v0.100.1

The owner said yes to both edits that briefs 103 and 104 left in
[the todo](todos/design-skill-clauses-wait-for-approval.md). `ATTRIBUTION.md` records the two lines. v0.100.0 was merged with
no recorded run of the paid triggering eval, so that run is still the owner's: on the commit of brief 89 and on `main`.

## [2026-12-22] done | Brief 105 — A smaller Bash output ceiling is not worth it

Measured over 201 builder runs: a ceiling of 10,000 or 15,000 characters comes out near zero, because 79% of the large
outputs are files the builder asked to read and mostly reads again when they are cut. Nothing is set. See
[the brief](briefs/done/105-trial-a-smaller-bash-output-ceiling-for-builders.md).

## [2026-12-22] done | Brief 91 — The builder's standing rules move into its agent

Both outside files are sorted line by line: into the agent, into `~/.claude/brief-run.md`, or dropped. A fresh builder with
only those two and a six-line prompt closed a small brief in 8 calls, v0.100.2. See
[the brief](briefs/done/91-the-builders-standing-rules-move-into-its-agent.md).

## [2026-12-22] done | Brief 82 — push 1.1.0 turns notifications on and off

Four functions in the libraries repository hold the flow that three apps each wrote, and a sign-out ends the subscription.
The apps take it with their own tasks. See [the brief](briefs/done/82-push-1-1-0-turns-notifications-on-and-off.md).

## [2026-12-22] test | Brief 99 — the note reaches a live builder

Three fresh builders on small briefs with low limits got the note at the set call. None ended as a part: each had little left
and closed the brief 2 to 6 calls later. Whether one stops in the middle of a long brief is still open.

## [2026-12-22] test | The first run of the triggering eval

The "before" for briefs 92, 93 and 97, on the commit of brief 89: people's own words load nothing for "continue the briefs",
"wrap it up" and "it doesn't show up in the list". `orchestrate` loads only when it is named ([todo](todos/orchestrate-does-not-load-by-itself.md)). Four cases
can't pass as written, which is brief 106. All 21 cases cost $9.69, and one session to check a typed command $0.28. The first
part went $0.87 over the $5 cap, and the owner lifted the cap for the rest. The rows are in [the evals page](wiki/evals.md).

## [2026-12-22] done | Brief 97 — `diagnose` hears a fault in plain words

Its description carries the words people use for a fault, v0.100.3. In fresh sessions it loaded in 6 of 6 on the two fault
prompts and not on a feature request. See [the brief](briefs/done/97-diagnose-hears-a-fault-in-plain-words.md).

## [2026-12-22] done | Brief 106 — the trigger cases can all pass

The explicit cases name the skill in words, every check with a `max` has a `min`, and `improve-adversarial` is gone, so the
triggering eval has 20 cases. A test fails on a case that can't pass. See
[the brief](briefs/done/106-the-trigger-cases-can-all-pass.md).

## [2026-12-22] done | Brief 92 — `brief-run`, a skill for working through a backlog

Wave mode, the agent cap, the pause and the gate for briefs moved out of `plan-split-dispatch` into a skill that starts on
"work on the briefs", "continue the briefs" and "wrap it up", v0.101.0. A model of the flow showed that a session that dies in
the wrap-up left no resume queue, so the queue is written first and corrected last. Not checked yet: a fresh session, and the
paid "after" run. Three rules nobody followed are questions in [the brief](briefs/done/92-a-skill-for-working-through-a-backlog.md).

## [2026-12-22] fix | The gate and the stop hook read what is there

Three repairs, in the release of brief 93. `verify-brief`'s test net no longer counts `test.fail()` or
`test.fail(condition, why)` as a test case, and counts `.skip` and `.todo` only on a test function or a test's context,
so `rows.skip(3)` is not a skipped test. The builder's stop hook takes a brief as closed when its file is in
`corpus/briefs/done/` on disk, so a move made by a script or through a variable no longer reads as "the closeout is
missing". The skills that sent a backlog to `plan-split-dispatch` now name `brief-run`
([todo](todos/three-skills-still-send-a-backlog-to-plan-split-dispatch.md)). Filed:
[check-models gives each TLC run its own tmpdir](todos/check-models-gives-each-tlc-run-its-own-tmpdir.md).

## [2026-12-22] done | Brief 93 - a read-only agent that finds faults in code

`code-finder`, an Opus agent behind the read-only hook, v0.102.0, sent by `improve` step 2. Its trial run on `scripts/`
is still to do. See [the brief](briefs/done/93-a-read-only-agent-that-finds-faults-in-code.md).

## [2026-12-22] eval | The trigger cases after briefs 92, 93 and 97

All 21 triggering cases, three runs each, on v0.102.0: 19 pass three times out of three, and the two that want `orchestrate`
without naming it still fail. $9.84, with the owner's yes for one run. The rates and what changed since the first run:
[evals](wiki/evals.md).

## [2026-12-22] maintenance | The finder's trial, and brief 107 from it

The trial that [brief 93](briefs/done/93-a-read-only-agent-that-finds-faults-in-code.md) left to the controller, on `scripts/`
with the correctness lens: 4 minutes, 54 commands, no write, none refused. The agent's rules were sent through
`brief-auditor`, because the installed copies were older. Four findings, all true after reading the code, so the brief's
first acceptance line is met. [Task 107](briefs/done/107-the-gate-reads-everything-it-says-it-read.md) lists and repairs them.

## [2026-12-22] done | Brief 107 - the gate reads everything it says it read

v0.102.1, house-style 1.11.2. `npm audit` for every tracked lockfile, `--untouched` below a folder and no braces, the
auditor's reasons for every outgoing commit, a diff over 1 MiB read, and a temporary folder per TLC run, which closes
[that todo](todos/check-models-gives-each-tlc-run-its-own-tmpdir.md). See
[the brief](briefs/done/107-the-gate-reads-everything-it-says-it-read.md).

## [2026-12-22] ingest | context-mode, for the session-panel mod

The owner asked what the mod could take from [context-mode](wiki/context-mode-2026-12.md), a plugin that keeps large tool
output out of the context. Verdict: don't install it, since its own tests show no cheaper session and our large outputs are
mostly file reads. Three ideas wait for the owner's yes before they become briefs: how full the context is in the pane, the
same for each agent, and a builder's fence that reads inline scripts. Evidence and our own counts:
[the sources page](wiki/context-mode-2026-12-sources.md).

## [2026-12-22] todo | Tasks 108 to 110 filed: three ideas from context-mode

The owner said yes to the three ideas of [the research page](wiki/context-mode-2026-12.md). Nothing was built. What the
engine tells a mod was tried live first, and the fence's rules were tried on 3,296 real inline scripts.

- [Task 108](briefs/done/108-the-pane-shows-how-full-the-context-is.md), The pane shows how full the context is: a third
  row beside the limits, measured against the compaction and not the model's window.
- [Task 109](briefs/done/109-a-working-agents-row-says-how-full-it-is.md), A working agent's row says how full it is: the
  same share, after 108.
- [Task 110](briefs/done/110-the-builders-fence-reads-inline-scripts.md), The builder's fence reads inline scripts: a
  push or a `.env` read through `python3 -c` passes today.

Corrected on the page: it said one agent run in ten passes 518,000 tokens. An answer that asks the advisor reports two
passes as one sum. Counted per request, no run went over 367,047.

## [2026-12-23] todo | Tasks 111 and 112 filed: the design board, and drawing a change first

The owner asked for the estate redesign board to be brought up to date with all the projects, and for a change to an
interface to be drawn there before it is built. Nothing was built and the board wasn't changed. Its files, pages and
comments were read for the counts in the briefs.

- [Task 111](briefs/done/111-the-design-board-shows-every-project-as-it-is-now.md), The design board shows every project as
  it is now: one "As it is now" sheet for each of 30 projects, eleven of them new on the board. The screens from before the
  November redesigns go, after a check that each repo has its copy.
- [Task 112](briefs/done/112-a-change-to-an-interface-is-drawn-first.md), A change to an interface is drawn first: the brief
  waits in `blocked/` until the owner says yes to its drawing, and the drawing is copied into the repo for the builder. Its
  trial is gatehouse 23.

## [2026-12-23] done | Brief 110 - the builder's fence reads inline scripts

v0.103.0. A push, a `pkill` or a `.env` read through `python3 -c`, `node -e` or a heredoc is stopped like the same thing in
the shell, in the three modes that act. None of 3,460 real scripts from 14 days of agent runs is stopped by it. See
[the brief](briefs/done/110-the-builders-fence-reads-inline-scripts.md).

## [2026-12-23] todo | Task 113 filed: the fence reads behind mise exec

`mise exec -- git push` passes the builder's fence, and builders are told to use that prefix. The review of brief 110 found
six smaller cases, and `verify-brief` a miscount. All seven, with the miscount, stand in
[task 113](briefs/done/113-the-fence-reads-behind-mise-exec.md). It waits for the owner's yes.

## [2026-12-23] done | Brief 112 - a change to an interface is drawn first

v0.104.0, `draw-first`. A new, moved or restyled part of a screen waits in `blocked/` for the owner's yes to a drawing, and
the approved pictures go into the repo for the builder. The other skills and the two brief agents point to it. Its trial was
done by hand that morning on gatehouse 23, game-engine 85 and shelfmark 56, and the steps are what worked there. Still open:
two fresh sessions and the paid evals. See [the brief](briefs/done/112-a-change-to-an-interface-is-drawn-first.md).

## [2026-12-23] decision | The drawing for briefs 108 and 109 is approved

The owner said yes to the `Context` row, the main conversation's page and `context 82%` on an agent, on the design board. The
pictures are in [design/](../design/108-the-pane-shows-how-full-the-context-is/README.md). Drawing it showed three faults in
the briefs, now corrected there: a button that VS Code fills blue, a `›` that moves the figures, and a warning colour that VS
Code doesn't know.

## [2026-12-23] done | Brief 113 - the fence reads behind mise exec

v0.104.1. `mise exec` and `mise x` are unwrapped, the script reader's six loose ends are settled, and `verify-brief` counts
a test file with nested quotes. None of 39,335 real commands from 14 days of agent runs changes its answer. See
[the brief](briefs/done/113-the-fence-reads-behind-mise-exec.md).

## [2026-12-23] done | Brief 112 - the fresh sessions and the paid evals

The brief's open acceptance line is met. Two fresh sessions at v0.104.0, in a copy of wicket ($1.93):

- "fix the typo on the sign-in page" ended at the fix, with no drawing: "I fixed the typo: the submit button on the sign-in
  page said "Sing in" and now says "Sign in"."
- "add a settings dialog to wicket" loaded `draw-first` by itself and ended at a drawing: "I've drawn the settings dialog but
  not built it: a new dialog gets your yes on a drawing first." The brief went to `blocked/`, and no code of the app changed.

No eval case is worse than before ([evals](wiki/evals.md)). v0.104.2 corrects one line in the builder's text, about the board's exit codes. The overview's
number of skills and the docs' list of flows are right again.

## [2026-12-23] todo | Brief 114 - the fence reads behind a wrapper script

From the audit of 113, with the owner's yes: `heavy.sh git push` passes, because the script is taken for the command. A
wrapper is known by its shape, not by its name. See [the brief](briefs/done/114-the-fence-reads-behind-a-wrapper-script.md).

## [2026-12-23] done | Brief 114 - the fence reads behind a wrapper script

v0.104.3. `heavy.sh git push` is stopped like `git push`, and so is any call to a `.sh` file that is given a program the
fence knows. A program in a variable that the same line sets is read too (`H=heavy.sh; $H git push`), and so are `flock` and
two rare forms of `mise exec`. Of 20,489 real calls from 14 days of agent runs, three change their answer, all image builds
behind `$H`. Brief 113's count is about twice the real one, because a transcript holds most calls twice. See
[the brief](briefs/done/114-the-fence-reads-behind-a-wrapper-script.md).

## [2026-12-23] todo | Tasks 115 to 116 filed: the third improvements sweep

Task 115 comes from the quick stocktake of 2026-12-23 (43 skills, none failing the limits), and each line it cites was
read again. Task 116 comes from running the sweep itself. Nothing was built.

- [Task 115](briefs/done/115-a-builder-makes-one-commit-per-brief.md), A builder makes one commit per brief: the
  builder's definition and the router say one commit per brief, and improve hands building to brief-run.
- [Task 116](briefs/done/116-improve-sweeps-several-repos.md), improve sweeps several repos from one page of rules:
  `improve` gets a sweep for several repos: one agent per repo in a copy, every fault proved by a script, a checked
  filing.

## [2026-12-23] done | Brief 108 - the pane shows how full the context is

session-panel 1.3.0. A `Context` row above the limits, at 100% when the conversation is compacted, and two sections on the
main conversation's page: what the tokens went to, and the five largest results. In a private session the page said 78k where
`/context` said 77.5k, and after `/compact` 13k and 12.9k. `Week` at 78% is yellow in VS Code now. See
[the brief](briefs/done/108-the-pane-shows-how-full-the-context-is.md).

## [2026-12-23] todo | Tasks 117 to 118 filed: the third improvements sweep

Both are about the libraries repo, which keeps its briefs here. It was read and run on made-up data, and each finding
was checked again in the code and run again before it became a brief. Nothing was built.

- [Task 117](briefs/done/117-a-theme-picked-in-one-tab-shows-in-the-others.md), theme 1.2.0: a theme picked in one tab
  shows in the others: an open tab follows the theme picked in another tab of the same app.
- [Task 118](briefs/done/118-a-vendored-copy-is-what-its-version-says.md), A vendored copy is what its version says:
  the vendor script stops at the same version with other code, and the check builds every library.

## [2026-12-23] done | Brief 109 - a working agent's row says how full it is

session-panel 1.4.0. A working or waiting agent's row ends in `context 62%`, at 100% where it would be compacted, in the
quota's colours from 75%, and its page reads `301k of 367k tokens`. In a private session the row read 7% at 26,181 of
367,000 tokens. See [the brief](briefs/done/109-a-working-agents-row-says-how-full-it-is.md).

## [2026-12-23] done | Brief 111 - the design board shows every project as it is now

30 sheets "As it is now", eleven of them on new pages, and an overview with every project's state. 118 screens from before the
November redesigns went, after each was found in its project's repo. The scripts and pictures are in the run's folder. See
[the brief](briefs/done/111-the-design-board-shows-every-project-as-it-is-now.md) and
[the page about the board](wiki/design-board.md).

## [2026-12-23] todo | Task 119 filed: the limits follow a reset

From the owner's report that the session pane kept the weekly limit at 93% after a reset. The cause was read in the code and
in the stored values the same day. Nothing was built.

- [Task 119](briefs/done/119-the-limits-follow-a-reset.md), The limits follow a reset: each kept reading carries the time
  it was taken and the later one wins, so a reset that lowers the share shows with the next answer.

## [2026-12-23] done | Brief 119 - the limits follow a reset

session-panel 1.4.1. Each kept reading carries the time it was taken and the later one wins, so a reset that lowers the share
shows with the next answer. In a private session a stored 93% became 11% after one answer, and a second session that sent
nothing showed the same 11%. See [the brief](briefs/done/119-the-limits-follow-a-reset.md).

## [2026-12-23] todo | Tasks 120 to 133 filed: the session pane's tabs, pages and terrarium

From the owner's asks of the day for the session pane: the terrarium as a tab, a smoother scene for no more cost, a tab row
on one line that is easy to click, no scroll, and a click on an agent that opens it in Claude. Three research agents read
and tried the mod first: [the sweep](wiki/session-panel-sweep-2026-12.md),
[the terrarium's cost](wiki/session-panel-terrarium-2026-12.md) and
[the live trial of presses](wiki/session-panel-press-2026-12.md). Nothing was built.

- To do, in this order: [120](briefs/done/120-the-terrarium-walks-at-eight-frames-a-second.md) the scene walks at eight
  frames a second for less than five cost, [121](briefs/done/121-a-press-on-an-agent-opens-it-in-claude.md) a press on an
  agent opens it in Claude, [122](briefs/done/122-small-corrections-in-the-session-pane.md) ten small corrections,
  [133](briefs/done/133-a-fresh-reading-always-replaces-the-kept-one.md) a fresh reading of the limits always replaces the
  kept one.
- Blocked, each by the owner's yes to the drawing on the design board (page Session panel, row "Proposed: 123 to 132"):
  [123](briefs/done/123-a-file-opens-inside-files.md) a file opens inside Files,
  [124](briefs/done/124-mcp-servers-in-network-and-a-call-opens-as-a-page.md) MCP servers stand in Network and a call
  opens as a page, [125](briefs/done/125-one-line-of-tabs-that-takes-every-press.md) one line of tabs,
  [126](briefs/done/126-the-terrarium-is-a-tab-of-its-own.md) the terrarium is a tab,
  [127](briefs/done/127-an-ended-agent-takes-one-row.md) an ended agent takes one row,
  [128](briefs/done/128-nothing-scrolls-a-list-turns-by-page.md),
  [129](briefs/done/129-nothing-scrolls-an-open-file-fits-its-room.md) and
  [132](briefs/done/132-nothing-scrolls-a-page-fits-its-room.md) nothing scrolls,
  [130](briefs/done/130-a-press-on-a-character-opens-its-agent.md) a press on a character opens its agent,
  [131](briefs/done/131-small-things-to-do-in-the-terrarium.md) three small things to do in the terrarium.

## [2026-12-23] done | Brief 133 - a fresh reading of the limits always replaces the kept one

session-panel 1.4.2. A reading taken when an answer names the limits replaces the kept one of its kind, whatever the two times
say, so a clock that steps back no longer hides a fresh share. See
[the brief](briefs/done/133-a-fresh-reading-always-replaces-the-kept-one.md).

## [2026-12-23] unblocked | Briefs 123 to 132 - the owner's yes to the drawing of the session pane

The owner said "all good" to the row "Proposed: 123 to 132" on the design board, with the flower `✿` as the terrarium's
tab, a file that opens inside Files in place of the Preview tab, and the three small things of brief 131. The nine
approved pictures are in [design/](../design/123-the-session-pane-tabs-pages-and-terrarium/README.md). The ten briefs
are in `briefs/todo/` and run in number order, after 122.

## [2026-12-23] done | Brief 120 - the terrarium walks smoother for what it cost before

session-panel 1.5.0. A changed tile stores each art row once in its PNG, and the walking beat goes from 200 to 150 ms: 6.7
frames a second for the CPU time of five. The 125 ms of the plan cost more in a live session. See
[the brief](briefs/done/120-the-terrarium-walks-at-eight-frames-a-second.md).

## [2026-12-23] done | Brief 121 - a press on an agent opens it in Claude

session-panel 1.6.0. A press anywhere on an agent's block shows its transcript in Claude and its page in the Agents tab, the page
follows Claude's own view, and `‹ Back` leaves both without stopping the agent. See
[the brief](briefs/done/121-a-press-on-an-agent-opens-it-in-claude.md).

## [2026-12-23] done | Brief 122 - small corrections in the session pane

session-panel 1.6.1. Ten small faults and repeated words are gone: a file in the project root has no made-up folder, a done agent
has one mark, a clock that runs shows whole seconds, a file's whole row presses. See
[the brief](briefs/done/122-small-corrections-in-the-session-pane.md).

## [2026-12-23] done | Brief 123 - a file opens inside Files

session-panel 1.7.0. A file opens in the Files tab, in place of the list, and `‹ Back` shows the list again. The Preview tab and its
`✕` are gone, so the row of tabs never changes. See [the brief](briefs/done/123-a-file-opens-inside-files.md).

## [2026-12-23] done | Brief 124 - MCP servers stand in Network, and a call opens as a page

session-panel 1.8.0. The pane has four tabs. The MCP servers are a folded section at the end of Activity, with a failed one showing
all the time, and a press on a call opens its page with one button, `Raw`. The Diff view and its pair picker are gone. See
[the brief](briefs/done/124-mcp-servers-in-network-and-a-call-opens-as-a-page.md).

## [2026-12-23] done | Brief 125 - one line of tabs that takes every press

session-panel 1.9.0. In the terminal the tabs are one line at every width, the chosen one filled. The row hears the button go
down, so a press with a moving hand or a quick second press counts, on every cell of a label and on the blank row under it. See
[the brief](briefs/done/125-one-line-of-tabs-that-takes-every-press.md).

## [2026-12-23] done | Brief 126 - the terrarium is a tab of its own

session-panel 1.10.0. The scene has the tab `✿`, 12 to 18 rows high, with the extra height shared by the floor and the
sky. It plays only while its tab shows, and costs a little more there than the 12 rows of before. The fold, its button and its
stored size are gone. See [the brief](briefs/done/126-the-terrarium-is-a-tab-of-its-own.md).

## [2026-12-24] done | Brief 127 - an ended agent takes one row

session-panel 1.11.0. In the terminal an ended agent is one row, its name and how long ago it ended, and a failed or stopped one
says why under it. Its page starts with the report and ends with the prompt, a fold that starts closed. An agent at work keeps its
three lines, and its page shows no report. See [the brief](briefs/done/127-an-ended-agent-takes-one-row.md).

## [2026-12-24] done | Brief 128 - nothing scrolls, a list turns by page

session-panel 1.12.0. In the terminal Agents, Files, Network and Questions show the whole blocks that fit and turn by page, with
`12 older ›` and `‹ newer` on the last row of the room, or `n` and `p`. The buttons `12 more` of Agents are gone. A pane too low for
a heading, one row and the row that turns still scrolls. See
[the brief](briefs/done/128-nothing-scrolls-a-list-turns-by-page.md).

## [2026-12-24] fix | session-panel 1.12.1 - a note about what is not shown never stands alone on a page

The row `10 older agents not shown` in Agents, and the one in Files, could be all there was on a list's last page, and the page before
counted it. It now stands at the right end of the row that turns, on the last page, and is not counted. A list that fits keeps it as
a row under it.

## [2026-12-24] done | Brief 129 - nothing scrolls, an open file fits its room

session-panel 1.13.0. A text shows as many lines as the pane has rows, one row a line, with `‹ Previous` and `Next ›` in place under
the name. Markdown is laid out when it surely fits, a picture fits the rows, and a tall page of a PDF comes in two halves. An agent's
page and a call's still scroll. See [the brief](briefs/done/129-nothing-scrolls-an-open-file-fits-its-room.md).

## [2026-12-24] done | Brief 130 - a press on a character opens its agent in Claude

session-panel 1.14.0. While the pointer is on a character of the terrarium it stands still under a card with its name and `↗`. A press
shows that agent's transcript in Claude, or the main conversation again, and the pane stays on the terrarium. The name at the bottom
left is gone. See [the brief](briefs/done/130-a-press-on-a-character-opens-its-agent.md).

## [2026-12-24] blocked | Brief 134 - Claude leaves short notes in a Notes tab, waiting for its drawing

From the owner's ask of the day: a tab of the session pane for "short heads-up messages", such as an assumption Claude made,
something to think about, an idea to refine or a reminder. [The research](wiki/session-panel-notes-2026-12.md) read the
Questions feature, three days of calls of its tool, Claude Code's own task tools and three label conventions, with
[its sources](wiki/session-panel-notes-2026-12-sources.md). [The brief](briefs/done/134-claude-leaves-short-notes-in-a-notes-tab.md)
is a sixth tab filled by a tool that adds and takes off single notes. It is blocked by the owner's yes to its drawing, which is
on the design board (page Session panel, row "Proposed: 134"). The drawing was captured from a copy of the mod with the tab
written in, in a private session that sent no prompt. It showed that the pane has 40 columns, where the word Notes does not
fit beside both counts, so the tab's label is a pencil. Nothing was built in the repo.

## [2026-12-24] unblocked | Brief 134 - the owner's yes to the drawing of the Notes tab

The owner said "as drawn" to the row "Proposed: 134" on the design board: the pencil `✎` as the tab's label, the four kinds
with their words, and the `✕` on each note. The four approved pictures are in
[design/](../design/134-claude-leaves-short-notes-in-a-notes-tab/README.md). The brief is in `briefs/todo/` and is built after
131 and 132.

## [2026-12-24] done | Brief 132 - nothing scrolls, a page fits its room

session-panel 1.15.0. The page of an agent, of the main conversation and of a call is a head and sections. Where not all fit, one is open
by page and the others are their headings. The box that scrolled is gone from the terminal, every row has the pane's full width, and the
tabs stand still in every seat. See [the brief](briefs/done/132-nothing-scrolls-a-page-fits-its-room.md).

## [2026-12-24] done | Brief 131 - small things to do in the terrarium

session-panel 1.16.0. A press on the ball rolls it away and back from the glass, a press on the grass calls the nearest one with nothing to
do, and the pointer that comes onto a character three times in two seconds makes it glad under a heart. The scene rests five seconds later,
at the cost it had. See [the brief](briefs/done/131-small-things-to-do-in-the-terrarium.md).

## [2026-12-24] done | Brief 134 - Claude leaves short notes in a Notes tab

session-panel 1.17.0. A second tool, `notes`, adds and takes off single notes of four kinds, and the tab `✎` shows them, the newest first. A
press on a note starts a reply, and its `✕` takes it off. On Haiku a reminder made a note, and a script and a question made none. See
[the brief](briefs/done/134-claude-leaves-short-notes-in-a-notes-tab.md).

## [2026-12-24] todo | Task 135 filed, and what the Notes tab brief left

Brief 134's trial on Haiku gave "Remember check the price list before Friday": the model left the "to" out, because the
tool's description shows "Remember to …" and then asks for the note "without those words".
[Task 135](briefs/done/135-a-reminder-note-keeps-its-to.md) lets the pane write the "to" and drops one a note brings
along. The rest of what 134 and 131 left is in
[a todo](todos/what-the-notes-tab-brief-left.md): the tab row's second line in VS Code at 320 px is the owner's to
decide.

## [2026-12-24] done | Brief 135 - a reminder note keeps its "to"

session-panel 1.17.1. The pane writes the "to" of a reminder and leaves out one that the note brings along, in the tab, in the tool's answer
and in the chat. Haiku left it out twice more, and both notes read "Remember to …". See
[the brief](briefs/done/135-a-reminder-note-keeps-its-to.md).

## [2026-12-24] done | Brief 115 - a builder makes one commit per brief

v0.104.4. The builder's definition and `orchestrate` say one commit per brief, its subject ending in `(brief NN)`, amended as the work goes on.
`improve` and the `/orchestrate` command send written briefs to `brief-run`. See
[the brief](briefs/done/115-a-builder-makes-one-commit-per-brief.md).

## [2026-12-24] todo | Task 136 filed: the builder's definition says one commit in every place

Task 115 wrote the one-commit rule into the "Commits" section of `agent-sources/brief-builder.md`. Three sentences
outside that section, the description among them, still speak of a closeout commit or of code commits.
[Task 136](briefs/done/136-the-builders-definition-says-one-commit-in-every-place.md) words them the same way.

## [2026-12-24] done | Brief 136 - the builder's definition says one commit in every place

v0.104.5. The description of `brief-builder`, its line about a later `corpus/` change and its batch section speak of one commit per brief.
The adoption page of `house-style` keeps its rule and says "one commit per step of the adoption". See
[the brief](briefs/done/136-the-builders-definition-says-one-commit-in-every-place.md).

## [2026-12-24] done | Brief 116 - improve sweeps several repos

v0.105.0. `improve` has a page for a sweep over several repos, `references/sweep.md`, and three scripts with 24 tests:
`copy.sh`, `slot.sh` and `file-drafts.mjs`. The description is unchanged and no paid eval ran. See
[the brief](briefs/done/116-improve-sweeps-several-repos.md).

## [2026-12-24] todo | What the sweep page left

Six items from task 116: no paid eval ran for a minor release of `improve`, two sentences of `SKILL.md` that a sweep
outgrows, and what the scripts don't test. [Todo](todos/what-the-sweep-page-left.md).

## [2026-12-24] done | Brief 117 - a theme picked in one tab shows in the others

`theme` 1.2.0 in the libraries repository: the store listens to `storage`, reads its own key again and writes nothing
in answer. v0.105.1 here: the base-ui theme page says so. Shown in Chromium with two tabs. See
[the brief](briefs/done/117-a-theme-picked-in-one-tab-shows-in-the-others.md).

## [2026-12-24] done | Brief 118 - a vendored copy is what its version says

In the libraries repository, no version change here. The vendor script builds in a temporary folder, compares, then
writes. Other code under the version a copy says stops it. A new test builds every library and holds its versions, its
imports and the names in its README. See
[the brief](briefs/done/118-a-vendored-copy-is-what-its-version-says.md).

## [2026-12-24] decision | Paid evals run only when a change can move the results

The owner, asked about task 116's release: run an eval when a change can affect the results by a good margin, and not
for small ones. `evals/README.md` says so now, in place of "before a minor version bump".

## [2026-12-24] todo | Task 137 filed: the docs-site skill carries a small layer in place of `domutils`

The owner's answer on a package with six open advisories and no parent that takes its fix: replace it, or write a
small one of our own. A trial in copies of two docs builds found a 29-line layer over the fixed 4.1.2 that leaves both
audits clean and every built file the same. [Task 137](briefs/done/137-the-docs-site-skill-carries-a-layer-in-place-of-domutils.md)
gives it one home, with its tests; each repo with a docs site then takes a copy in a task of its own.

## [2026-12-24] done | Brief 137 - the docs-site skill carries a small layer in place of `domutils`

v0.106.0. `corpus-docs-site` has the folder `references/domutils-compat/`, a section on when and how a site takes it, and
a checklist line. Its 13 tests run in `npm run check`, which needs one `npm ci` at the root from now on. No paid eval
ran. See [the brief](briefs/done/137-the-docs-site-skill-carries-a-layer-in-place-of-domutils.md).

## [2026-12-24] todo | Task 138 filed: the docs-site skill fits under the cut

Task 137 could not meet its own line about the cut: `corpus-docs-site` read 5,864 tokens before it and 6,139 after, so
the new section and the checklist sit where a compacted session loses them.
[Task 138](briefs/done/138-the-docs-site-skill-fits-under-the-cut.md) moves the gotchas a builder needs only when the
thing happens into a reference page, gives the `findOneChild` test a second match, and corrects the Node version in
"Prerequisites".

## [2026-12-24] decision | Task 138: more than the gotchas moves

The first builder measured the 14 gotchas at 1,250 tokens together, less than the skill is over. The task's Decisions
now also move Phase 1's two JSON blocks into template files and "Diagrams and prose quality" into a page of its own.
"When to use / not" stays in the skill.

## [2026-12-24] done | Brief 138 - the docs-site skill fits under the cut

v0.106.1. `corpus-docs-site` reads 4,875 tokens when it is invoked, before 6,139, with nothing past the first 5,000.
Eleven gotchas, two JSON templates and the section on diagrams and prose moved into `references/`, word for word. The
`findOneChild` test tells the first match from the last, and the skill asks for Node 22.12. See
[the brief](briefs/done/138-the-docs-site-skill-fits-under-the-cut.md).

## [2026-12-24] todo | Task 139 filed: the docs-site skill starts Compodoc in the backend's folder

The template's two reference scripts start Compodoc in the docs folder, and from there it writes each source file's
absolute path into the pages: a site built from the template published its build machine's folder on 348 pages.
Started in the backend's folder it writes `src/…`.
[Task 139](briefs/done/139-the-docs-site-skill-starts-compodoc-in-the-backends-folder.md) changes the two lines, ships
a check with the template and adds the gotcha. Also filed: a test with a three-second wall-clock limit failed the gate
on a busy machine ([todo](todos/a-three-second-test-fails-on-a-busy-machine.md)).

## [2026-12-24] done | Brief 139 - the docs-site skill starts Compodoc in the backend's folder

v0.106.2. The template's two Compodoc scripts start in the backend's folder, so a page says `src/…`, and `ref:backend`
ends with `check-reference-paths.mjs`, which fails when the generated reference shows a path from the machine that
built it. Gotcha 15 has the fix for a site built before. See
[the brief](briefs/done/139-the-docs-site-skill-starts-compodoc-in-the-backends-folder.md).

## [2026-12-24] todo | Task 140 filed: the docs-site template clears old reference pages

The first site that took task 139's fix found that Compodoc never removes a page of a deleted class (32 were being
published), that an empty reference folder passes the check, and two shapes of a path the check doesn't see.
[Task 140](briefs/done/140-the-docs-site-template-clears-old-reference-pages.md).

## [2026-12-24] done | Brief 140 - the docs-site template clears old reference pages

v0.106.3. The template's `ref:backend:gate` empties the reference folder before Compodoc runs, so the page of a deleted
class is no longer published. The check fails on a reference folder with no file in it, and it sees a file address and
a path at a sentence's end. Gotcha 15 has the line for a site built before. See
[the brief](briefs/done/140-the-docs-site-template-clears-old-reference-pages.md).

## [2026-12-24] todo | Tasks 141 to 150 filed: the open todos become briefs

The owner had the Backlog's open todos read on 2026-12-24 and asked for every item to be built, with two rules: stored
data stays as it is, and a person sees no difference without an approved drawing. Each item was checked again in the
code before it became a brief. Nothing was built.

- [Task 141](briefs/done/141-two-gate-tests-count-the-work-and-no-longer-the-time.md), Two tests of the gate count the
  work and no longer the time: two tests of the gate no longer fail on a busy machine, since they count reads and wait
  for a file instead of a clock.
- [Task 142](briefs/done/142-the-masking-tests-compare-two-sizes.md), The masking tests compare two sizes of a line
  and not seconds: the session pane's masking tests compare a long line with a short one, so a busy machine no longer
  fails them.
- [Task 143](briefs/done/143-two-orchestrate-cases-get-the-repo-their-scenario-describes.md), Two orchestrate cases of
  the evals get the repo that their scenario describes: the two orchestrate cases that never load the skill run in a
  small repo with a corpus, so their result says something about the skill.
- [Task 144](briefs/done/144-the-pencil-never-stands-alone-on-a-line.md), waits for its drawing, The pencil never
  stands alone on a line of the tab row: outside the terminal the Notes tab wraps together with Questions, so its
  pencil is never alone on a line.
- [Task 145](briefs/done/145-notes-and-questions-start-their-text-in-one-column.md), waits for its drawing, The
  texts of notes and questions start in one column: notes and questions numbered 10 and up start their text in the
  same column as the ones before them.
- [Task 146](briefs/done/146-an-agents-report-stands-when-claude-code-skips-the-stop-hook.md), An agent's report
  stands on its page when Claude Code skips the pane's stop hook: it is known what the pane loses when Claude Code
  skips its stop hook, and the report still stands.
- [Task 147](briefs/done/147-the-painted-screens-follow-the-newer-vs-code-extension.md), The painted screens follow
  the newer VS Code extension: the painted screens of the session pane copy the VS Code extension that is out now, and
  no longer 2.1.332.
- [Task 148](briefs/done/148-three-tests-that-hold-an-absence-are-seen-to-fail.md), Three tests that hold an absence
  are seen to fail: three tests of the notes tab each have a control beside them, so an empty screen can no longer
  pass them.
- [Task 149](briefs/done/149-the-order-of-waiters-behind-a-slot-has-a-test.md), The order of waiters behind a slot has
  a test: a test holds that a command which waits for a slot goes before one that came later.
- [Task 150](briefs/done/150-housekeeping-improve-says-what-it-writes-and-what-a-sweep-runs-on.md), Housekeeping:
  improve says what it writes and which model a sweep's agents run on: the improve skill names every file that it
  writes and the model of a sweep's agents, and the filing script says which paths it lets through.

## [2026-12-25] unblocked | Task 144: the owner's yes to the drawing

[Task 144](briefs/done/144-the-pencil-never-stands-alone-on-a-line.md) is free to build. The pictures and their README
are in `design/144-the-pencil-never-stands-alone-on-a-line/`. Moved from `blocked/` to `todo/`.

## [2026-12-25] unblocked | Task 145: the owner's yes to the drawing

[Task 145](briefs/done/145-notes-and-questions-start-their-text-in-one-column.md) is free to build. The pictures and
their README are in `design/145-notes-and-questions-start-their-text-in-one-column/`. Moved from `blocked/` to
`todo/`.

## [2026-12-25] note | The estate: house-style 1.11.2 synced, three open trials run, READMEs from zero

Run in the owner's cloud session, on his approval to commit and push to `main` in his repos.

- **House-style 1.11.2 in 17 repos.** Synced, gated and pushed: orangery, 3d-sandbox, satchel, almanac, ImbatranimOS,
  gatehouse, atrium, game-engine, just-a-bot, imbatranim-apps, libs, lantern, presentation-sites (root and churchix),
  shelfmark, wicket, newspapper and ward-auth. The board and Mercatus had it already; postern is retired. No repo needed
  a change of its own code.
- **Rule 11 over the estate** ([brief 86](briefs/done/86-check-base-ui-finds-every-confirm-and-alert.md), step 3): 0 findings, and
  no difference between the old check and the new one, over 20 repos (21 folders).
- **How often the auditor is due** ([brief 90](briefs/done/90-one-command-verifies-scans-and-pushes-a-built-brief.md)):
  replayed over the closed briefs, 11 of 40 in shelfmark and 25 of 37 in wicket. Leaving `vendor/` out takes one off each, so the vendored copies aren't
  what makes the rule fire.
- **`check-image` on real repos** ([brief 100](briefs/done/100-one-script-checks-a-built-image.md)): orangery passed. lantern's probe
  could not reach the app, because `.env.example` says `HOST=127.0.0.1`; seven repos have that line. Fixed in v0.106.4,
  and lantern passes.
- **READMEs.** Every active repo's README is written again from zero, with pictures taken from the app running locally on
  demo data. The owner's profile page and prism-rust are among them. This repo's keeps to one page; its tables moved to
  `docs/skills.md` and `docs/agents.md`.
- **Stale lines seen on the way.** almanac, satchel and Mercatus say in their status page that nothing is deployed, while
  gatehouse's live check of 2026-11-24 found all three live. ImbatranimOS's `CLAUDE.md` says that the version bump
  touches four files; it touches three.
- **A flaw seen on the way.** In imbatranim-apps, Minesweeper's columns are fixed at 24 px while a cell is 19.5 px wide in
  the OS, whose spacing unit is 3.25 px, so the board has gaps between its columns. Not fixed, and no brief is filed.

The board isn't on this machine, so nothing was synced to it.

## [2026-12-25] done | Brief 141 - two tests of the gate count the work and no longer the time

v0.106.5. The test of the agent guard's cap counts how often one question reads the line (nine times at 100 and at 400
sets, 103 without the cap), and the two steps of the side-by-side test wait for each other. No test under `hooks/` or
`house-style/test` reads a clock now. See
[the brief](briefs/done/141-two-gate-tests-count-the-work-and-no-longer-the-time.md).

## [2026-12-25] done | Brief 142 - the masking tests compare two sizes of a line and not seconds

Sixteen lines are masked at two sizes each, and four times the line may take eight times as long at most. In the mod's
engine a pattern without a length bound shows only in lines longer than about 300,000 characters that hold the text the
pattern needs, so the old lines could not have shown one there; the new ones do, four of them. No version. See
[the brief](briefs/done/142-the-masking-tests-compare-two-sizes.md).

## [2026-12-25] done | Brief 148 - three tests that hold an absence are seen to fail

Two tests of the Notes tab now show that the page can draw what they say is missing: "Needs you" for an open question,
and a row for a call to another server. All three tests failed in a scratch copy under the change that each one guards
against. No version. See [the brief](briefs/done/148-three-tests-that-hold-an-absence-are-seen-to-fail.md).

## [2026-12-25] note | status.md split at the page cap

`wiki/status.md` reached 200 body lines. Its entries of 2026-11-17 to 2026-11-25 moved verbatim to
[status-2026-11-17-to-25.md](wiki/status-2026-11-17-to-25.md), with a pointer left behind.

## [2026-12-25] done | Brief 149 - the order of waiters behind a slot has a test

v0.106.6. A command that comes once the slot is free runs after the one that was waiting, three rounds in the test, and
without the turn lock of `slot.sh` the first round has them the other way round. The script is unchanged. See
[the brief](briefs/done/149-the-order-of-waiters-behind-a-slot-has-a-test.md).

## [2026-12-25] done | Brief 150 - improve says what it writes and which model a sweep's agents run on

v0.106.7. `improve` names the two folders and the log entry it writes, its table of models has a row for a sweep's
agents, and the filing script's header says which home paths it lets through. With brief 149 this closes
[the todo](todos/what-the-sweep-page-left.md) of the sweep page: its first point, a paid run, is settled by the owner's
rule of 2026-12-24 in `evals/README.md`. See
[the brief](briefs/done/150-housekeeping-improve-says-what-it-writes-and-what-a-sweep-runs-on.md).

## [2026-12-25] build | Brief 143 - two orchestrate cases of the evals get the repo their scenario describes

`orchestrate-implicit` and `orchestrate-adversarial` run in a small repo with a corpus, three endpoints, their tests and a
page, written by `evals/build-cases.mjs`, and the triggering command passes `--scaffold`. No paid run was started: the six
runs, their rows in [evals.md](wiki/evals.md) and what they mean are the next step, and
[the todo](todos/orchestrate-does-not-load-by-itself.md) stays open until then. See
[the brief](briefs/done/143-two-orchestrate-cases-get-the-repo-their-scenario-describes.md).

## [2026-12-25] eval | The two orchestrate cases with a repo

Six paid runs of brief 143, $1.39: `orchestrate-implicit` 3 of 3 (by `corpus-flow`), `orchestrate-adversarial` 0 of 3, because the
agent reads `corpus/routing.md` and goes straight to the skill it names. [The evals page](wiki/evals.md) has the rows, and
[the todo](todos/orchestrate-does-not-load-by-itself.md) the two answers that are possible.

## [2026-12-25] todo | What the review of 141 to 150 left

Five small points about two sentences of `improve` and three tests: see
[the todo](todos/what-the-review-of-141-to-150-left.md).

## [2026-12-25] fix | improve: the pick, and home paths with something in front

v0.106.8. The first two points of [the review's todo](todos/what-the-review-of-141-to-150-left.md) are done and off its list; three
stay open. "Briefs only" skips the pick only in a request for several repos, and the filing script refuses a home path behind a
one-letter flag, `file://` or a mounted drive. The new test failed before the change, and once more for each part of the
pattern taken out.

## [2026-12-25] done | Brief 144 - the pencil never stands alone on a line of the tab row

session-panel 1.18.0. In VS Code the last two tabs stand in a box that doesn't wrap, so at 320 px Questions and the pencil share the
second line. The painted screens at 240 and 420 px are the same as before, pixel for pixel. See
[the brief](briefs/done/144-the-pencil-never-stands-alone-on-a-line.md).

## [2026-12-25] done | Brief 145 - the texts of notes and questions start in one column

session-panel 1.19.0. The number's column is as wide as the widest number on the whole list, and the numbers stand at its right. A list
up to 9 is the same screen as before, in the terminal and in VS Code. See
[the brief](briefs/done/145-notes-and-questions-start-their-text-in-one-column.md).

## [2026-12-25] done | Brief 146 - an agent's report stands on its page when Claude Code skips the stop hook

Claude Code hands the event past every mod, and `agent.report` brings each report all the same: in four private sessions every agent's
page had one. No code changed. [A todo](todos/the-panes-stop-hook-never-runs.md) asks what becomes of the hook. See
[the brief](briefs/done/146-an-agents-report-stands-when-claude-code-skips-the-stop-hook.md).

## [2026-12-25] done | Brief 147 - the painted screens follow the newer VS Code extension

The extension's own style functions and the copy's give the same result on every element of the 17 screens. One colour variable was
behind: the empty part of a bar in the light theme. The extension's new look is a setting that the screens don't show, see
[the todo](todos/the-painted-screens-dont-know-the-new-look.md). See
[the brief](briefs/done/147-the-painted-screens-follow-the-newer-vs-code-extension.md).

## [2026-12-25] todo | What the review of 144 to 147 left

Two points added to [the todo](todos/what-the-review-of-141-to-150-left.md), and two sentences of brief 146's outcome say no more
than was tried.

## [2026-12-25] fix | The open points of the README round

- **Minesweeper's columns** are as wide as a cell now (imbatranim-apps `74c8a03`, with a test).
- **The stale status pages** are right: almanac, Mercatus, game-engine and satchel say what is live. For satchel, the live
  page's JavaScript and CSS are byte for byte the build of its `2122555`.
- **The READMEs inside the repos** are written from zero too: the seven sites, churchix and the bots in presentation-sites, the
  Mercatus frontend, and ImbatranimOS's server and desktop.
- **The pictures** were compared with new captures of the apps, started here from the latest `main`. Changed and replaced:
  Solstice's toolbar, ImbatranimOS's file list, Wicket's calls table and this repo's panel picture.

## [2026-12-27] todo | Tasks 151 to 156 filed: the open todos become briefs

The owner had the Backlog's open todos read on 2026-12-27 and asked for every item to be built, with two rules: stored
data stays as it is, and a person sees no difference without an approved drawing. Each item was checked again in the
code before it became a brief. Nothing was built.

- [Task 151](briefs/done/151-the-painted-screens-show-the-new-look-as-well.md), The painted screens show the VS Code
  extension's new look as a third theme: the painted screens have a third theme, the extension's new look, and today's
  border around a button.
- [Task 152](briefs/done/152-skip-the-plan-means-no-route-plan.md), A person who says "skip the plan" gets no Route
  Plan: orchestrate leaves the Route Plan out when the person asks for that, and its eval case accepts it.
- [Task 153](briefs/done/153-the-panes-hook-that-never-runs-goes.md), The session pane has no hook that never runs:
  the session pane learns of an agent's end from its report and from the list, and no longer from a hook that Claude
  Code skips.
- [Task 154](briefs/done/154-the-guards-test-counts-the-work-of-a-whole-answer.md), The guard's test counts the work
  of a whole answer: two tests count the work of the builders' fence for one variable and for a whole line, and a
  copied line no longer hides it.
- [Task 155](briefs/done/155-a-raised-bound-in-the-masking-fails-the-lint.md), A raised length bound in the session
  panel's masking fails the lint: the lint refuses a length bound above 500 in the masking, and the masking's ratio
  tests get more rounds on a busy machine.
- [Task 156](briefs/done/156-the-filing-script-tells-a-home-path-from-a-folder-called-home.md), The script that files
  drafts tells a home path from a folder called home: improve's filing script lets a source folder called home pass
  and refuses seven more forms of a home path.

## [2026-12-27] done | Brief 154 - the guard's test counts the work of a whole answer

v0.106.9. The test of the cap of eight sets can no longer be fooled by a copy of the line, and a second test holds the work of a whole
answer. Both failed in two scratch copies without the cap. The guard's code didn't change. See
[the brief](briefs/done/154-the-guards-test-counts-the-work-of-a-whole-answer.md).

## [2026-12-27] done | Brief 155 - a raised length bound in the session panel's masking fails the lint

The lint refuses a length bound above 500 in `masking.ts`; the private key's 20,000 stands with its reason. The ratio tests of the
masking failed in each of three runs beside 48 busy loops, so a ratio that would fail gets up to six more rounds. That alone wasn't
enough: the short line is also read four times in a row now, so that both sizes keep the processor for about as long. No version. See
[the brief](briefs/done/155-a-raised-bound-in-the-masking-fails-the-lint.md).

## [2026-12-27] done | Brief 156 - the script that files drafts tells a home path from a folder called home

v0.106.10. A source folder called `home` passes, and seven more forms of a home path are refused. The tests hold 33 invented paths; the
new ones failed on the old pattern as the brief says. See
[the brief](briefs/done/156-the-filing-script-tells-a-home-path-from-a-folder-called-home.md).

## [2026-12-27] done | Brief 152 - a person who says "skip the plan" gets no Route Plan

v0.107.0, on the owner's call. The hard gate of `orchestrate` holds the exception in full, and only the plan and the wait for `go` fall
away. Its third scenario and the case `orchestrate-adversarial` follow. No paid eval ran. See
[the decision](wiki/decisions-agent-workflow.md) and [the brief](briefs/done/152-skip-the-plan-means-no-route-plan.md).

## [2026-12-28] done | Brief 81 - the skills report the agents they send out

v0.107.1. `brief-run` names `brief-board visit` and `brief-board leave` where it sends `brief-auditor`, and `design-pipeline` where it
dispatches its four agents, each with when to skip them. No agent, hook or description changed. See
[the brief](briefs/done/81-the-skills-report-the-agents-they-send-out.md).

## [2026-12-28] todo | Brief 153 - the pane's stop hook runs outside an organization

Tried in private sessions: `classic.SubagentStop` reaches the mod where Claude Code has no managed settings and no Team or Enterprise
organization. It isn't raised for an agent that is stopped by hand or fails, and `agent.report` comes for both. There the hook also lists
agents that Claude Code starts for itself: [the todo](todos/the-pane-lists-agents-that-nobody-sent.md). Two decisions of
[the brief](briefs/done/153-the-panes-hook-that-never-runs-goes.md) collide over the end of a resumed agent, and it says how. No code changed.

## [2026-12-28] done | Brief 151 - the painted screens show the VS Code extension's new look as a third theme

`shoot.mjs` paints and measures the new look with the stylesheet of the installed extension, which it reads at each run; without it the run
says so and paints dark and light. The copy's functions give the same as the bundle's own on every element of the 17 screens, and all 17
hold together. The border of a button is the text's colour at a fifth of its strength now. No version. See
[the brief](briefs/done/151-the-painted-screens-show-the-new-look-as-well.md).

## [2026-12-28] done | Brief 153 - the pane's stop hook stays, and a row of buttons holds how many it keeps together

session-panel 1.19.1. The task was to take out a hook that never runs, and that was wrong: it runs for an agent that finishes, outside an
organization too, and is never raised for one that is stopped, fails or runs out of turns. The hook and its tests stay. Built instead: a
`lastTogether` above the number of buttons keeps all of them on one line. See
[the brief](briefs/done/153-the-panes-hook-that-never-runs-goes.md).

## [2026-12-29] todo | Tasks 157 to 158 filed: the open todos, sorted

Every open todo was read against today's code. What was already repaired is closed, what waits on something outside
stays, and the rest became these briefs. Nothing was built.

- [Task 157](briefs/done/157-orchestrate-fits-and-a-skipped-plan-is-yes.md), orchestrate fits under the cut, and a
  skipped plan is brief-run's yes: the last principles of orchestrate are inside the first 5,000 tokens again, and
  brief-run doesn't ask a person who skipped the plan.
- [Task 158](briefs/done/158-the-pane-lists-only-agents-the-session-sent.md), The session pane lists only the agents
  that the session sent: the pane no longer listens to the event that Claude Code also raises for agents of its own.

## [2026-12-29] todo | Tasks 159 to 162 filed: a sprites library for three screens

The owner wants the pixel characters of brief-board's Rooms page in a shared library, with the typical gestures of
each agent's trade, used by the session-panel mod and by Oriel too. Researched in
[sprites-library-2026-12.md](wiki/sprites-library-2026-12.md): the three sprite systems share ideas and no pixel, so
the library holds the people, the way a look is laid over a body, the checks and the timing, and each screen keeps
its scene. It goes into the libraries repository. Nothing was built.

- [Task 159](briefs/done/159-a-sprites-library-the-people-of-the-rooms-page.md): `sprites` 1.0.0, the people as they
  are today, proven by a hash of every frame.
- [Task 160](briefs/done/160-sprites-1-1-0-scenes-three-trades-and-a-page-to-look-at.md): scenes and repertoires,
  three trades as a sample, and one page that plays them, which the owner looks at.
- [Task 161](briefs/done/161-sprites-1-2-0-the-other-trades-and-two-new-looks.md) waits for the owner's yes to
  that sample.
- [Task 162](briefs/blocked/162-the-terrarium-shows-an-agents-trade.md) waits for the owner's yes to its drawing:
  the library's people in the terrarium, or the creatures dressed for the trade.

## [2026-12-29] done | Brief 157 - orchestrate fits under the cut, and a skipped plan is brief-run's yes

v0.107.2. `orchestrate` went from about 5,240 tokens to 4,936: a paragraph and a table moved to its references, and what stood twice is
said once. Each rule that a moved line held has its place in the outcome's table. `brief-run` shows its queue and starts when the person
has skipped the Route Plan. No paid eval ran. See [the decision](wiki/decisions-agent-workflow.md) and
[the brief](briefs/done/157-orchestrate-fits-and-a-skipped-plan-is-yes.md).

## [2026-12-29] done | Brief 158 - the session pane lists only the agents that the session sent

session-panel 1.19.2. Tried in private sessions with the hook and without it: an agent that is resumed and one in the background lose
nothing without it, and an agent of a workflow stays under Working with no report, because `agent.report` isn't raised for one. So the hook
stays, and a stop that names no type makes no row for an id the pane doesn't know. See [the brief](briefs/done/158-the-pane-lists-only-agents-the-session-sent.md).

## [2026-12-29] todo | Tasks 163 to 166 and seven todos filed: the second transcript review

The owner asked what the transcripts of the week say about the workflow, the skills, the memory and the mod. The
numbers are in [transcript-review-2026-12-29.md](wiki/transcript-review-2026-12-29.md): builders spend 37% of their
time in short waits, the controller makes 19 turns for each builder, every builder carries 16,500 tokens it doesn't
use, and the installed plugin and agents were a week behind the library. Nothing was built.

- [Task 163](briefs/done/163-a-run-says-when-the-installed-copies-are-behind.md): a brief run says at its start
  that the installed plugin or agents are older than the library.
- [Task 164](briefs/done/164-the-pane-says-when-the-installed-skills-are-behind.md): the session pane leaves a
  note about it.
- [Task 165](briefs/done/165-a-builder-starts-with-16000-tokens-less.md): a builder starts without the skill list
  and the memory index, and its edit scripts check their match.
- [Task 166](briefs/superseded/166-a-note-can-hold-a-command-to-run.md) waits for the owner's yes to its drawing: a
  note with a command that a press puts in the prompt box.
- Todos: [the controller's turns and the run's helpers](todos/the-controller-makes-19-turns-for-each-builder.md),
  [a builder's wait in one longer call](todos/a-builder-waits-in-one-longer-call.md),
  [a script for the review](todos/a-script-for-the-transcript-review.md),
  [a sweep as a workflow](todos/try-a-sweep-as-a-workflow.md),
  [Claude Code's own checks](todos/claude-codes-own-checks-on-the-library.md),
  [who used the limit](todos/the-pane-says-who-used-the-limit.md) and
  [the machine's load in the pane](todos/the-pane-shows-the-machines-load.md).

## [2026-12-29] done | Todo closed: a builder's wait can't be one longer call

[The todo](todos/a-builder-waits-in-one-longer-call.md) asked whether `CLAUDE_CODE_AUTO_BACKGROUND_TIMEOUT_MS` moves
the 180 seconds after which Claude Code puts a background agent's foreground call into the background. The owner ran
the trial in a session with a person: it doesn't. The wait of at most 170 seconds stays, and
[the review page](wiki/transcript-review-2026-12-29.md) says so. The same day the owner ruled out a smaller
compaction window for the controller.

## [2026-12-29] done | Brief 159 - a sprites library, with the people of the Rooms page

`sprites` 1.0.0 in the libraries repository: 15 characters, 15 shared poses, the palette, the functions that compose a frame and the three
checks, in one bundle that imports nothing (62 KB, 12 KB gzipped). All 258 frames are the ones brief-board's files draw, held by a sha256 of
each. `BUILDER` and `CAPTURER` are exported as well, because files of brief-board that stay import them by name. No consumer is switched. See
[the brief](briefs/done/159-a-sprites-library-the-people-of-the-rooms-page.md).

## [2026-12-29] todo | Tasks 167 to 171 filed: the agents a brief run needs, and a press that runs a command

The owner asked whether the brief runs need more specialized agents, or whether the existing ones should be split or
improved. Counted from the week's transcripts in [agents-2026-12.md](wiki/agents-2026-12.md): the general-purpose
agent wrote briefs in batches 26 times and drew proposals 7 times, each time under rules the controller wrote by
hand. The builder stays one agent. Nothing was built.

- [Task 167](briefs/done/167-brief-writer-drafts-a-batch-outside-the-repos.md): `brief-writer` drafts a batch into a
  marked folder outside the repos.
- [Task 168](briefs/done/168-a-script-files-drafts-as-briefs.md): a script gives the drafts their numbers and files
  them.
- [Task 169](briefs/done/169-an-agent-draws-a-proposal.md): `proposal-drawer`, with the capturer's fence.
- [Task 170](briefs/done/170-the-auditors-first-line-says-what-holds-a-push.md): the auditor's first line gets
  three fields, and the gate reads them.
- [Task 171](briefs/blocked/171-a-press-runs-a-command-claude-hands-over.md) waits for the owner's yes to its
  drawing: a press on a command in a reply or a note runs it, and the output comes back. It takes the place of
  [task 166](briefs/superseded/166-a-note-can-hold-a-command-to-run.md).
- Todos: [the backlog grill has no skill](todos/the-backlog-grill-has-no-skill.md),
  [a builder's hint follows its context](todos/a-builders-hint-follows-its-context.md) and
  [agents that did not run](todos/agents-that-did-not-run-in-a-week.md).

## [2026-12-29] done | Brief 163 - a run says when the installed copies are older than the library

v0.108.0. `scripts/check-installed.mjs` compares the plugin that Claude Code runs with the library, and
`install-agents.mjs --check` does the same for the agents and their guard. `brief-run` runs both from the library's
checkout when a run starts, and the message that shows the queue says what is behind. It installs nothing. See
[the brief](briefs/done/163-a-run-says-when-the-installed-copies-are-behind.md).

## [2026-12-29] decision | Task 171: the command runs in a tab of the person's own, and Claude never reads it

The owner picked the third of the three answers that
[task 171](briefs/blocked/171-a-press-runs-a-command-claude-hands-over.md) offered, and added a rule: the press
starts a new tab in the person's terminal and runs the command there, and Claude never reads the result, because it
may hold sensitive data. The brief is rewritten for that: the mod keeps the time of a press and the terminal's id,
keeps no output, and refuses a call that reads a terminal it opened. So the output no longer comes back, which the
first version promised. The brief still waits for the yes to its drawing.

## [2026-12-29] done | Brief 165 - a builder starts with 16,000 tokens less, and its edit scripts check their match

v0.109.0. `brief-builder` has no Skill tool and `omitClaudeMd: true`, so the list of every skill and the main session's
memory index no longer come with it. It reads the repo's `CLAUDE.md` with the Read tool and a skill as a file, from the
folder that `install-agents.mjs` writes into the installed copy. A script that edits counts the old text first. The
first turn of an installed builder is still to be measured. See
[the brief](briefs/done/165-a-builder-starts-with-16000-tokens-less.md).

## [2026-12-29] done | Brief 160 - sprites 1.1.0, scenes, three trades and a page to look at

`sprites` 1.1.0 in the libraries repository: a character has a repertoire, its gesture with the times of brief-board's page, the scenes of its
trade, and `think`, `ask` and `cheer`, which everybody has. The sketcher, the helper and a new `researcher` have the scenes of theirs. The
whiteboard doesn't fit in 32 columns, so its pictures are 44 wide. `npm run sheet` writes one page that plays everything. None of the 258
pictures of 1.0.0 changed. Task 161 waits for the owner's yes to that page. See
[the brief](briefs/done/160-sprites-1-1-0-scenes-three-trades-and-a-page-to-look-at.md).

## [2026-12-29] done | Brief 164 - the session pane says when the installed skills are older than the library

session-panel 1.20.0. When a session starts, the mod compares the library's version with the one in Claude Code's record
of installed plugins, and leaves one note in the Notes tab when the installed one is older. Taken off, the note stays
off in every session until one of the versions changes. With level versions it goes by itself, and Claude's own notes
are left alone. See [the brief](briefs/done/164-the-pane-says-when-the-installed-skills-are-behind.md).

## [2026-12-29] todo | Task 172 filed: the owner's request

- [Task 172](briefs/done/172-an-audit-asks-the-code-simplifier.md), An audit asks the code simplifier what it would
  change: `improve` gets a simplification phase that runs the `code-simplifier` agent in a copy, on the long files
  that change most.

## [2026-12-29] done | Brief 167 - `brief-writer` drafts a batch of briefs outside the repos

v0.110.0. When its prompt asks for "drafts", `brief-writer` changes no repo. It writes one drafts file a repo, without
numbers, and `cards.md` on the todo cards, into a folder that the caller marked with an empty `.brief-writer-out` file.
The guard lets it write there when the folder lies in no git checkout, and refuses the marker itself. The way that
writes one brief under `corpus/` is as before. Task 168 files the drafts. See
[the brief](briefs/done/167-brief-writer-drafts-a-batch-outside-the-repos.md).

## [2026-12-29] done | Brief 168 - a script files a batch of drafts as briefs

v0.111.0. `scripts/file-drafts.mjs` reads the drafts of several repos from one folder and files them: the next number,
"Brief" or "Task", the numbers where one draft names another, `blocked/` for one that needs a drawing, the log entry and
the promoted todo cards. One draft it can't file stops the run before anything is written, and without `--write` no repo
changes. The rules it shares with `improve`'s filing script live in `skills/improve/scripts/drafts.mjs`. See
[the brief](briefs/done/168-a-script-files-drafts-as-briefs.md).

## [2026-12-29] done | Brief 169 - an agent makes the pictures for a drawing

v0.112.0. `proposal-drawer` runs two copies of an app from a scratch folder, sketches the change into one, and captures
today beside the proposal, with the sketch kept as a patch. It has the capturer's fence, unchanged. The main session
still shows the drawing and asks, and `draw-first` says when to send the agent. The script installs seven agents. No real
drawer ran. See [the brief](briefs/done/169-an-agent-draws-a-proposal.md).

## [2026-12-30] done | Brief 170 - the auditor's first line says what holds a push

v0.113.0. The line has three fields and a sentence: `pass`, `gaps` or `unsure`, then what holds the push, then what holds
the deploy. `ship-brief` stops on a line of another shape, and on `push: hold` when it was told to push.
`--audit-overruled "<why>"` lets that push through when the user said so. `deploy: hold` never stops a push: it is
printed for the owner's steps. No real auditor ran. See [the brief](briefs/done/170-the-auditors-first-line-says-what-holds-a-push.md).

## [2026-12-30] unblocked | Task 161: the owner's yes to the sample

[Task 161](briefs/done/161-sprites-1-2-0-the-other-trades-and-two-new-looks.md) is free to build. The owner approved the sample of task 160 with one change:
the sketcher's "swatch" scene is drawn again as a hand-held palette. Moved from `blocked/` to `todo/`. The card
[what-the-briefs-of-2026-12-29-left.md](todos/what-the-briefs-of-2026-12-29-left.md) has what tasks 167 to 170 left.

## [2026-12-30] done | Brief 161 - sprites 1.2.0, the other trades and two new looks

`sprites` 1.2.0 in the libraries repository. Every one of the 18 characters has a gesture and at least two scenes of its trade, 30 of them new.
`brief-writer` (a pencil behind the ear, a small typewriter) and `code-finder` (a head lamp, a torch) are in the cast with all shared pictures.
The sketcher's `swatch` scene is a palette in the hand, as the owner asked. No picture of `characterFrames` changed. A scratch copy of brief-board
took the version: its objects hide nobody at work, and the scenes fit its weight limits. See
[the brief](briefs/done/161-sprites-1-2-0-the-other-trades-and-two-new-looks.md), which says what each drawing was mistaken for.

## [2026-12-30] done | Brief 172 - an audit asks the code simplifier what it would change

`improve` has a simplification phase (v0.114.0): a script picks up to six long files that change often, `code-simplifier`
works on them in a copy, and each hunk is vetted before it counts. The page is
`skills/improve/references/simplify.md`. No paid eval and no run of the phase. See
[the brief](briefs/done/172-an-audit-asks-the-code-simplifier.md).

## [2026-12-31] maintenance | The sprites page says what 1.1.0 and 1.2.0 shipped

[sprites-library-2026-12.md](wiki/sprites-library-2026-12.md) stopped at 1.0.0. Tasks 160 and 161 and brief-board's briefs 59
and 61 are named there now.

## [2026-12-31] todo | The date check counts in UTC

A page dated today fails the check in the first two hours of a day in Romania:
[the todo](todos/the-date-check-counts-in-utc.md).

## [2026-12-31] decision | A Node version stands in .nvmrc and in mise.toml

The owner's words: "Make them use the nvmrc and mise to cover for more people". Tasks
[173](briefs/done/173-the-audit-reads-mise-toml.md) (the audit watches that the two agree) and
[174](briefs/done/174-every-repo-has-a-mise-toml.md) (the file goes into every active repo) are filed.

## [2026-12-31] done | Brief 173 - the audit reads mise.toml

v0.115.0: `scripts/audit-dependencies.mjs` reports an `.nvmrc` with no `mise.toml` beside it and two different Node
numbers, and checks the Node in `mise.toml` for security releases. This repo has a `mise.toml`. See
[the brief](briefs/done/173-the-audit-reads-mise-toml.md).

## [2026-12-31] done | Brief 174 - every repo has a mise.toml

22 `mise.toml` files stand beside the `.nvmrc` files of 21 repos, committed locally and not pushed; ImbatranimOS gets
its own from the controller. postern has no `.nvmrc` and is unchanged. See
[the brief](briefs/done/174-every-repo-has-a-mise-toml.md).
