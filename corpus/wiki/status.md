---
summary: Snapshot of the skills library - on 2026-11-09 version 0.35.0 and the 26 briefs filed that day (02-27) with what each is for; after the grilling of 2026-11-10, the trackers, brief 27's library half at version 0.36.0 (the house-style skill and the plugin's hooks), brief 02's base-ui skill at version 0.37.0, brief 03's code-structure skill at version 0.38.0, house-style 1.0.0 at version 0.39.0, brief 24's Hallmark at version 0.40.0 (2026-11-11), the server wave's lessons folded into code-structure at version 0.43.0, and the UI wave's lessons folded into base-ui at version 0.44.0 with trackers 15 and 16 closed (2026-11-12), and the four history-driven releases of 2026-11-17 (briefs 32-35, v0.55.0 to v0.58.0) with three briefs waiting on the owner's pick (36-38). Then the model-routing review of the same day: review runs on Opus (brief 39, v0.59.0), with the follow-up briefs listed in the last section.
updated: 2026-12-25
---

# Status

As of 2026-11-09 the library is at v0.35.0, with 26 skills. Brief 01 is
done. Briefs 02-27 were filed on 2026-11-09 and are **specs only**: the
owner asked for research and briefs, with a grilling on 2026-11-10 before
anything is built. The questions for it are in
[open-questions.md](open-questions.md).

| Brief | What it is for | State |
|---|---|---|
| 01 The corpus skills learn blocked briefs and todos | | built, v0.34.0 |
| 02 A base-ui skill, styled with Tailwind | conventions, patterns, checker | built, v0.37.0 |
| 03 A code-structure skill for Fastify + React | layout, zod route schemas, boundaries | built, v0.38.0 |
| 04 Every repo on Base UI 1.9.0 | version bump across the estate | done 2026-11-12 (trips pinned last) |
| 05-14 Whole apps to Tailwind | Shelfmark, Almanac, Postern, Newspapper, ward-auth, Satchel, wicket, the-board, lantern, the mini todo app | superseded by each repo's Tailwind brief, all done |
| 15 Enforce the two skills in every repo | checkers, rules files, gates | done, 71 repo briefs in 23 repos |
| 16 Fastify servers adopt the structure | 16 servers, smallest first | done, 17 servers, v0.43.0 |
| 17 Review comments and finishing a branch | from obra/superpowers | superseded 2026-11-13 (rule folded into 20) |
| 18 A diagnose skill and the skill-writing rules | from mattpocock/skills | done, v0.51.0 (wizard dropped) |
| 19 A skills stocktake and MCP pin review | from affaan-m/ecc | done, v0.48.0 |
| 20 Surgical changes in the chunk contract | from andrej-karpathy-skills | done, v0.50.0 |
| 21 The Agent Skills format | from anomalyco/opencode | built, v0.35.0 |
| 22 A second model in the review gate | from stablyai/orca | todo |
| 23 A session-start hook on the corpus | from thedotmack/claude-mem | todo |
| 24 Vendor Hallmark, adopt taste-skill 2.5's ideas | nutlope/hallmark, leonxlnx/taste-skill 2.5.1 | built, v0.40.0 |
| 25 Cloudflare's security audit, on ward-auth first | cloudflare/security-audit-skill | done, v0.54.0; ward-auth run 2026-11-17 (9 needs_validation, no report: owner) |
| 26 Model evals for the library's prompts | pingdotgg/t3code, `claude plugin eval` | done, v0.52.0 (first paid run is an owner step) |
| 27 A house style and a quality harness | the measured style, lint, format, hooks | built, v0.39.0 |
| 28 The estate redesign board | Hallmark, the owner's approvals | done 2026-11-19: all 23 redesigns approved (2026-11-13) and built; 20 Ready for deploy, 3 Done |

Other repos got their own briefs on the same day:

- **Shelfmark 04:** book recommendations.
- **Newspapper 06:** a post as a video (heygen-com/hyperframes).
- **public-resource-map 01:** a source registry and map links that can be
  shared (bilawalsidhu/gods-eye-view).
- **presentation-sites 01:** Hallmark against taste-skill on one site
  (nutlope/hallmark).

Where things stand: the research is in the briefs, each with its sources
and dates. The measurements are in brief 27 (style, Prettier churn) and
brief 19 (the plugin's token cost: about 5,322 tokens always-on). The
spikes (Base UI 1.9.0 types; Fastify with the zod provider) are recorded
in briefs 02 and 03.

Owner steps: the grilling on 2026-11-10, then review the PRs. Nothing is
deployed.

## 2026-11-10 and 2026-11-11

The six entries of these two days (the grilling and the trackers, and the
releases v0.36.0 to v0.40.0) are in
[status-2026-11-10-and-11.md](status-2026-11-10-and-11.md).

## 2026-11-12 and 2026-11-13

The 7 entries of these two days (the server and UI waves folded into the skills, the workflow agents,
the design team, the stocktake, the evals and house-style 1.3.0; v0.43.0 to v0.53.0) are in
[status-2026-11-12-and-13.md](status-2026-11-12-and-13.md).

## 2026-11-17: briefs 32-35 from the session history, v0.58.0

The library is at v0.58.0, with 33 skills. Four briefs came from reading the
session history against the stocktake of 2026-11-13: `grill-me` asks one
explained question at a time (32), `orchestrate` holds its gate under the
5,000-token cut (33, closing F5, F8 and F9), `plan-split-dispatch` has an agent
cap and status lines and reads `routing.md`'s `Branching` and `Worktrees` (34),
and the five largest listings are shorter (35, closing F2). Always-on is about
6,600 tokens. Blocked on the owner's pick: 36 (the unused Vercel skills, F1), 37
(the workflow agents listed twice) and 38 (`brief-auditor` still a draft). Owner
steps: the paid evals for the three front-door skills, the plugin update, the
push. Still open from the stocktake: F3, F4, F6, F7 and F11 to F13.

## 2026-11-17: the model-routing review, from v0.59.0

A month of the owner's subagent runs (2026-10-19 to 2026-11-17, 624 runs) was
read against the library's routing rules, and the owner answered three
questions: review runs on Opus, the advisor model stays, effort follows the
session ([decisions.md](decisions.md)). What follows from it:

| Brief | What it is for | State |
|---|---|---|
| 39 Review runs on Opus | every finder and `brief-auditor` on opus, a completion line on step 7 | built, v0.59.0 |
| 40 An opus dispatch names its reason, and the trivial tier goes | the senior list is binding, two tiers | built, v0.60.0 |
| 41 The design pipeline dispatches its agents by type | no definition pasted into `general-purpose` | built, v0.61.0 |
| 38 brief-auditor leaves draft, or goes | the owner picked the five-brief trial, on opus | todo, trial not run |
| 42 A builder hands back before its run gets long | a trial on three long briefs, no budget number yet | todo |
| 43 Builders edit files through the shell | cause found (the model batches in the shell; one line does not change it), a recommendation waits for the owner's pick | todo, findings in the brief |

Owner steps: the paid evals for `plan-split-dispatch`, the plugin update to
0.61.1, a re-run of `scripts/install-agents.mjs`, the push. One question is on
ticket 41: whether five `effort: high` lines in the library's agent
definitions stay, now that effort follows the session. Briefs 38 and 42 need
real builds, so they run inside the next brief run of any repo.

## 2026-11-19: brief 36, the unused Vercel skills pruned, v0.62.0

The library is at v0.62.0, with 29 skills. Brief 36 is done on the owner's pick: the four unused Vercel skills are removed (about 620 tokens a session). Owner step: the plugin update to 0.62.0.

## 2026-11-19: brief 37, the workflow agents listed once, v0.63.0

The library is at v0.63.0, with 29 skills and 8 registered agents. Brief 37 is done on the owner's pick: the four workflow agents' sources sit in `agent-sources/`. Owner steps: the plugin update to 0.63.0, then re-run `scripts/install-agents.mjs` (a machine that has not run it has no workflow agents; one that ran it earlier keeps its guarded copies, and the plugin update removes the duplicates).

## 2026-11-19: brief 43 closed

Brief 43 is done with no change to a shipped file: the owner chose no rule for the builder. Brief 36 and 37 are built (v0.62.0, v0.63.0). Brief 38 and 42 still need real builds.

- 2026-11-19: brief 38 done, `brief-auditor` kept after its five-brief trial (found a miss every time, nothing wrong), v0.64.0.
- 2026-11-19: brief 42 done, long briefs split at their steps by the controller (wave mode 3b; the builder's hand-off note), v0.65.0.
- 2026-11-20: pstack's `no-comments` vendored with the `comment-sicko` agent, `poteto-mode`, `why` and `architect` on the owner's ask, v0.66.0: 33 skills and 9 registered agents. Owner step: the plugin update to 0.66.0 and a restart. The same day's research kept anidoodle for later ([anidoodle.md](anidoodle.md)) and dropped statechart and the EGM ideas ([skill-sources-2026-11-20.md](skill-sources-2026-11-20.md)).
- 2026-11-24: brief 44 done, the `web-platform` skill (the browser policy, 20 guides vendored from GoogleChrome/modern-web-guidance at `2b4aa13` by `scripts/vendor-modern-web-guidance.mjs`), v0.67.0: 34 skills. Owner step: the plugin update to 0.67.0. Briefs 45 and 46 are next.
- 2026-11-24: brief 45 done, `docs/vendoring.md` (vendoring and re-pinning procedure), pin ages in stocktake's full mode, the two Vercel fetches pinned, v0.68.0. Owner step: the plugin update to 0.68.0. Brief 46 is next.
- 2026-11-24: brief 46 done, the browser line in 15 repos' web.md and house-style's template, v0.68.1 (imbatranimOS pending the owner's pause). Owner step: the plugin update to 0.68.1.
- 2026-11-24: v0.68.2, CC BY 4.0 named in the README's licence line and the manifest's `license` (owner's answer). Owner step: the plugin update to 0.68.2.
- 2026-11-24: briefs 47-51 filed from the open todos (the owner's ask): the gate runner in house-style, the builder rhythm, a stale-page lint measured first, and the oxlint and TypeScript 7 spikes.
- 2026-11-24: brief 49 done, not built: the stale-page lint measured over Wicket, brief-board and almanac found 1 stale of 13 warnings, under the more-than-half threshold. No version change.
- 2026-11-25: brief 52 done, each app keeps its own theme key: `theme.md` and rule 14 use `<app>.theme` with a one-time carry-over, `check-base-ui` reports a bare `"theme"` key (house-style 1.5.0, since 1.4.0 was the gate runner), v0.71.0. The seven apps' renames are their own briefs. Owner steps: the plugin update to 0.71.0, the push with the tag `house-style-v1.5.0`.
- 2026-11-25: brief 50 done, the oxlint spike on a game-engine clone: parity on the promise and switch rules, two assertion shapes missed, lint 55 s to 16 s (4.3 s cached). Recommendation: adopt with conditions as house-style 2.0.0 ([oxlint-spike.md](oxlint-spike.md)). Owner step: the adopt-or-not answer. No version change.
- 2026-11-25: brief 51 done, the TypeScript 7 spike on a game-engine clone: the gate passes with `tsc` on 7 (one docs tsconfig fix), typecheck 32.5 s to 7.2 s, gate 233 s to 213 s. Recommendation: adopt with conditions, TypeScript 7 as a `ts7` alias beside 6 ([typescript-7-spike.md](typescript-7-spike.md)). Owner step: the adopt-or-not answer. No version change.
- 2026-12-01: house-style rule 24 is now no comments (pstack's no-comments rule, after the estate cleanup), house-style 1.6.0 without comments, v0.72.0. Owner steps: the plugin update to 0.72.0, the tag `house-style-v1.6.0` (pushed with this commit), each repo's `house-style:sync` to 1.6.0 when convenient.
- 2026-12-04: brief 55 done, base-ui rule 7 names the motion tokens (fast, normal, slow, ease-out, ease-in) and rule 4 the `data-popup-open:` look of an open trigger; references use the tokens, v0.73.0. No app changed. Owner steps: the plugin update to 0.73.0.
- 2026-12-02: brief 53 done, juxtopposed's design work judged ([juxtopposed-2026-12.md](juxtopposed-2026-12.md)): 15 patterns, the Satchel and Postern motion briefs confirmed, three skill changes filed as briefs 55-57 for the owner's pick. No version change.
- 2026-12-02: brief 54 done, the estate's shared code surveyed ([shared-libraries-2026-12.md](shared-libraries-2026-12.md)): one library Now (`theme`), the `libraries` repository planned, briefs 58 (skeleton) and 59 (theme, wicket first) filed for the owner's pick. No version change.
- 2026-12-04: brief 60 done, viby-toolkit judged ([viby-toolkit-2026-12.md](viby-toolkit-2026-12.md)): 14 ideas, six filed as briefs 61-66 (version check, test net, quote-checked review findings, listing budget, hidden text in vendored files, live breakage in `diagnose`) for the owner's pick. No version change.
- 2026-12-04: brief 56 done, the design director lists today's faults beside its strengths and every direction answers each one; the critic does not see them, v0.74.0. Owner steps: the plugin update to 0.74.0.
- 2026-12-04: brief 57 done, design-md-library checks the adapted palette on a real screen in both themes before the hand-off, v0.75.0. Owner steps: the plugin update to 0.75.0.
- 2026-12-04: brief 58 done, the local `libraries` repository built ([shared-libraries-2026-12-repo.md](shared-libraries-2026-12-repo.md)): workspaces, the build on Ward's recipe, `vendor` and `versions`, Ward's copy at 1.2.0 with `ward.md`, the house-style harness. Brief 59 (the theme library) builds on it. No version change. Owner steps: a GitHub remote for `libraries`, if wanted.
- 2026-12-04: brief 59 done, `@libraries/theme` 1.0.0 built in the `libraries` repository and wicket switched to it; base-ui's theme reference points at it, v0.76.0. Switch briefs filed in brief-board (31), gazette (24), lantern (30), ro-housing (47) and shelfmark (29). Owner steps: `node cli.ts wicket deploy` from vps-deploy, the plugin update to 0.76.0.
- 2026-12-05: briefs 61-66 done, the six ideas taken from viby-toolkit ([viby-toolkit-2026-12.md](viby-toolkit-2026-12.md)): the corpus lint checks the plugin version in its five places (61); `verify-brief` checks the test net and `brief-builder` never weakens a check (62, v0.77.0); `plan-split-dispatch` step 7 findings carry a checked quote and say what was not checked (63, v0.78.0); stocktake totals the model-visible listing, 25 skills in 15,736 characters, over the 200k-window estimate of 8,000 (64, v0.79.0); vendoring checks for invisible characters, long base64 runs and a decode that runs (65); `diagnose` restores service before the root cause (66, v0.80.0). Owner steps: the plugin update to 0.80.0, `node scripts/install-agents.mjs`, the `plan-split-dispatch` evals; the next stocktake names the descriptions to trim.
- 2026-12-06: twelve skill plugins read ([skill-plugins-2026-12.md](skill-plugins-2026-12.md)), v0.81.0 to v0.91.0: `agent-guard` blocks a builder's destructive commands, `brief-builder` gets a stop hook, test rules and a Traps line, `verify-brief` a gate scan, `check-skills` a hook-path check, plus `diagnose`, `code-structure` rule 12, `stocktake`, `web-design-guidelines`, the new `research` and `post-mortem`, the vendored `wait-what` and `to-questionnaire`, the front-door rules and `security-audit` by name. Brief 67 (install scripts) filed. Owner steps: the plugin update to 0.91.1, `node scripts/install-agents.mjs`.
- 2026-12-11: brief 67 done, install scripts counted ([install-scripts-2026-12.md](install-scripts-2026-12.md)): 20 packages in 44 lockfiles, three need theirs on Linux (`better-sqlite3` up to 12.x, `node-pty`, `electron`); house-style 1.7.0 blocks the rest by default with `strict-allow-scripts` and `allowScripts`, v0.92.1. Owner steps: the plugin update to 0.92.1; each repo takes 1.7.0 in a brief of its own.
- 2026-12-14: brief 69 done, `check-base-ui` rule 18 (house-style 1.8.0) and base-ui's rule 18: `outline-none` or `outline-hidden` beside a focus variant of an outline width hides the ring, v0.93.0. 35 places across the apps, the 33 their briefs list and two more in 3D-sandbox (commented on 3D-sandbox-36). Owner steps: the plugin update to 0.93.0.
- 2026-12-14: brief 70 done, house-style 1.9.0: `eslint` 10.17.0 and `typescript-eslint` 8.75.0, `npm audit` in `house-style/` from 10 to 0, v0.93.1. Five repos synced on scratch copies lint with no new finding. Owner steps: the plugin update to 0.93.1; each repo takes 1.9.0 as the first step of its own security brief.
- 2026-12-14: brief 72 done, security updates in libraries (a608fb0, house-style 1.9.0, `npm audit` 8 to 0, check passes) and uni-master's DWH project (3710b08, `mongodb` 7.9.1 and the rest, `npm audit` 14 to 0). The DWH build and tests still fail as before: no `tsconfig.json`, no tests. No version change. Owner steps: none.
- 2026-12-14: brief 73 done, Node 26.15.0 and npm 11.21.3 in this repo (3d9ea48), libraries (ad54fdb; Vitest runs with `--no-experimental-webstorage`, 123 tests as before) and the DWH project (6695984). No version change. Owner steps: none; the laptop's default Node moves last, with vps-deploy 66.
- 2026-12-14: brief 71 done, `scripts/audit-dependencies.mjs` audits npm, Rust and Python lockfiles, the Node and base-image releases, Electron and Playwright's Chromium in a repo's tracked files, with house-style's dependency-audit reference, v0.94.0. Its run over 29 checkouts matched every npm count of 2026-12-12 in the lockfiles not yet updated ([dependency-audit-2026-12.md](dependency-audit-2026-12.md)). Owner steps: the plugin update to 0.94.0.
- 2026-12-20: brief 74 done, `@libraries/push` 1.0.0 in the libraries repository (`9b616a4`), the browser and server Web Push code of almanac, satchel and orangery as two bundles with no imports. No version change.
- 2026-12-20: brief 75 done, `theme` 1.1.0 with `colorSchemeMeta` (`2fc056b`), and the base-ui theme reference follows, v0.95.0. Owner steps: the plugin update to 0.95.0. The switches (almanac 24 and 25, satchel 20 and 21, orangery 07) are built in their own repos the same day.
- 2026-12-21: shared code looked at a third time ([shared-libraries-2026-12-21.md](shared-libraries-2026-12-21.md)): the owner chose one set of sign-in words, so ward-auth 1.3.0 is wzd_auth's brief 15 with ten app switches; brief 76 (house-style 1.10.0, the fast check) filed here. A second round the same day settled the rest with the owner: satchel, atrium and newspapper take the shared sign-in form, comercial-website gets its own Ward upgrade (55), and every repo has a brief switching to house-style's gate scripts (77 here for the libraries repository). No version change.
- 2026-12-21: brief 76 done, house-style 1.10.0 ships `bin/check-fast.mjs` (`8cfc8f9`), the ESLint half of `check:fast`; plugin v0.96.0, tag `house-style-v1.10.0`. Owner steps: the plugin update to 0.96.0; each repo switches in its own brief.
- 2026-12-21: the text audit, v0.97.0: `npm run check` holds this repo's mechanical rules, and the prose that restated them is cut.
- 2026-12-22: brief 78 done, the text ablation ([text-ablation-2026-12-22.md](text-ablation-2026-12-22.md)): no layer of text raised a score on two detailed briefs, so `corpus/CLAUDE.md` and `docs/writing-skills.md` are deleted; the plugin stays on here. house-style 1.10.1 fixes `check-base-ui` missing what follows an apostrophe on a line; plugin v0.97.1. Owner steps: the tag `house-style-v1.10.1` on the merged commit, the plugin update to 0.97.1, then each repo's sync.
- 2026-12-22: brief 79 done, verified state machines and charted user flows ([state-machines-2026-12-22.md](state-machines-2026-12-22.md)): three vendored skills, the rules page, house-style 1.11.0 with `check-models.mjs`, v0.98.0. The pilot found three bugs in this repo's Stop hook, filed as brief 80. Twelve repos have a brief on a `claude/state-machines-brief` branch. Owner steps: the tag `house-style-v1.11.0` on the merged commit, the plugin update, the brief branches.
- 2026-12-22: brief 80 done, the Stop hook loses no failing check (four fixes, 9 new tests), v0.98.1. Owner steps: the plugin update to 0.98.1.
- 2026-12-22: brief 81 filed, not built: `plan-split-dispatch` and `design-pipeline` tell the session to report the auditor and the design agents it sends out, with brief-board's `visit` and `leave`. It waits for brief-board 42 to be deployed.
- 2026-12-22: briefs 89 to 98 filed, not built, from a count of two months of session transcripts ([transcript-review-2026-12-22.md](transcript-review-2026-12-22.md)). The largest finding: working through a backlog is the library's main use, no skill loads for it, and the verify gate ran after none of the last 432 builds. Order: 89 and 95, then 90, 91, 92.
- 2026-12-22: `research` starts by itself, with a small and a full size, v0.99.0 (the owner's answer to the transcript review). Owner steps: the plugin update to 0.99.0.
- 2026-12-22: briefs 99 to 101 filed, not built, from the rest of the transcript review and Claude Code's own `/insights` report: a builder hears when its run gets long, one script for the image check, and a check on what the agent's memory says about briefs. 89, 90 and 92 gained a case, a corrected count and two stops.
- 2026-12-22: 18 briefs done in one release, v0.100.0: 83 to 90, 94 to 96 and 98 to 104, with house-style 1.11.1. 91 is half done and stays in `todo/`. Each outcome note names what the machine that built it could not check: the owner's transcripts, memory, repos and a live builder were not there. Owner steps: the paid triggering eval before the merge (the "before" run on the commit of brief 89), the tag `house-style-v1.11.1`, the plugin update to 0.100.0, then `node scripts/install-agents.mjs`.
- 2026-12-22: still in `todo/`: 81 waits for brief-board 42, 82 is built in the libraries repository, 92, 93 and 97 wait for the paid "before" run of 89, 105 needs the owner's builder transcripts, and 91 needs the owner's run files. The `hallmark` and `impeccable` descriptions wait for a yes ([the todo](../todos/design-skill-clauses-wait-for-approval.md)).
- 2026-12-22: the `hallmark` and `impeccable` descriptions are edited on the owner's yes, v0.100.1; the todo is done. Owner step left from v0.100.0: the paid triggering eval, on the commit of brief 89 and on `main`.
- 2026-12-22: the first paid run of the triggering eval is recorded ([evals.md](evals.md)), so 97, 92 and 93 can be built, after brief 106, which repairs four cases that can't pass. 81 waits for brief-board 42.
- 2026-12-22: brief 105 done, no setting changed: a smaller `bashOutputMaxChars` saves about nothing for builders ([the numbers](../briefs/done/105-trial-a-smaller-bash-output-ceiling-for-builders.md)). File reads over 10,000 characters are 12% of a builder's cache reads; count them again after a few weeks with the ranged-read rule of brief 91.
- 2026-12-22: brief 91 done, v0.100.2: a builder reads its agent, `~/.claude/brief-run.md` and a short prompt, and nothing else. Owner steps: the plugin update to 0.100.2 and `node scripts/install-agents.mjs`.
- 2026-12-22: brief 82 done: push 1.1.0 in the libraries repository ([the outcome](../briefs/done/82-push-1-1-0-turns-notifications-on-and-off.md)). Next are the three apps' own tasks. Brief 99's note was seen by live builders, but no long brief has been stopped by it yet.
- 2026-12-22: still in `todo/`: 81 waits for brief-board 42; 92, 93 and 97 wait for the paid "before" run of brief 89.
- 2026-12-22: brief 97 done, v0.100.3: `diagnose` loads on a fault told in plain words, in 6 of 6 fresh sessions ([the outcome](../briefs/done/97-diagnose-hears-a-fault-in-plain-words.md)).
- 2026-12-22: brief 106 done: the triggering eval's 20 cases can all pass, so the "after" run for 92, 93 and 97 can measure the skills ([the outcome](../briefs/done/106-the-trigger-cases-can-all-pass.md)).
- 2026-12-22: brief 92 done, v0.101.0: `brief-run`, a skill for working through a backlog ([the outcome](../briefs/done/92-a-skill-for-working-through-a-backlog.md)). 42 skills, 26 of them in the listing, 14,814 characters. Owner steps: the one paid triggering run after brief 93, then the plugin update to 0.101.0.
- 2026-12-22: brief 93 done, v0.102.0: `code-finder`, a read-only agent that looks for faults, sent by `improve` ([the outcome](../briefs/done/93-a-read-only-agent-that-finds-faults-in-code.md)). Its trial run on `scripts/` is still to do. Owner steps: the one paid triggering run, the plugin update to 0.102.0, then `node scripts/install-agents.mjs`.
- 2026-12-22: brief 107 done, v0.102.1 and house-style 1.11.2: the audit, the push gate, the hygiene step and `--untouched` no longer pass what they have not read ([the outcome](../briefs/done/107-the-gate-reads-everything-it-says-it-read.md)). Owner steps: the plugin update, `node scripts/install-agents.mjs`, and the push of `house-style-v1.11.2`.
- 2026-12-22: briefs 108 to 110 filed, not built, from the context-mode research ([context-mode-2026-12.md](context-mode-2026-12.md)): the pane shows how full the context is, the same for each working agent (after 108), and the builder's fence reads inline scripts. None waits for anything outside.
- 2026-12-23: briefs 111 and 112 filed, not built, at the owner's word: the estate redesign board shows every project as it is now, and a change to an interface is drawn on it before it is built. 112 needs the paid evals before its release, and its trial is gatehouse 23.
- 2026-12-23: brief 110 done, v0.103.0: the builder's fence reads the string literals of inline scripts, and stops none of 3,460 real ones ([the outcome](../briefs/done/110-the-builders-fence-reads-inline-scripts.md)). Owner steps: 112's.
- 2026-12-23: brief 113 done, v0.104.1: the fence reads behind `mise exec`, and the loose ends that the review of 110 found are settled ([the outcome](../briefs/done/113-the-fence-reads-behind-mise-exec.md)). Owner steps: the plugin update and `node scripts/install-agents.mjs`.
- 2026-12-23: brief 112 done, v0.104.0: `draw-first`, a change to a screen is drawn and approved before it is built ([the outcome](../briefs/done/112-a-change-to-an-interface-is-drawn-first.md)). 43 skills, 27 of them in the listing, 15,072 characters. The two fresh sessions and the paid evals ran the same day and passed as before. Owner steps: the plugin update to 0.104.2, then `node scripts/install-agents.mjs`.
- 2026-12-23: brief 114 done, v0.104.3: the fence reads behind a wrapper script (`heavy.sh git push`), known by its shape, behind a variable (`$H git push`) and behind `flock` ([the outcome](../briefs/done/114-the-fence-reads-behind-a-wrapper-script.md)). Owner steps: the plugin update to 0.104.3 and `node scripts/install-agents.mjs`.
- 2026-12-23: brief 108 done, session-panel 1.3.0: the pane shows how full the context is, with the five largest results on the main conversation's page ([the outcome](../briefs/done/108-the-pane-shows-how-full-the-context-is.md)). 109 can start. Owner steps: `/reload-plugins` in the sessions that are open.
- 2026-12-23: brief 109 done, session-panel 1.4.0: a working agent's row says how full its context is ([the outcome](../briefs/done/109-a-working-agents-row-says-how-full-it-is.md)). Owner steps: `/reload-plugins` in the sessions that are open.
- 2026-12-23: brief 111 done: the estate redesign board shows 30 projects as they are now, and its overview says what each one is and whether it is live ([the outcome](../briefs/done/111-the-design-board-shows-every-project-as-it-is-now.md)). How a sheet is made and retaken is in [design-board.md](design-board.md). Gatehouse 24 uses the pictures. Owner step: look at the board once.
- 2026-12-23: brief 119 done, session-panel 1.4.1: a limit that was reset shows its new share after the next answer ([the outcome](../briefs/done/119-the-limits-follow-a-reset.md)). Owner steps: `/reload-plugins` in the sessions that are open.
- 2026-12-23: brief 133 done, session-panel 1.4.2: a fresh reading of the limits always replaces the kept one ([the outcome](../briefs/done/133-a-fresh-reading-always-replaces-the-kept-one.md)). Owner steps: `/reload-plugins` in the sessions that are open.
- 2026-12-23: brief 120 done, session-panel 1.5.0: the terrarium walks at 6.7 frames a second for what five cost before ([the outcome](../briefs/done/120-the-terrarium-walks-at-eight-frames-a-second.md)). Owner steps: `/reload-plugins` in the sessions that are open, then look at somebody walking.
- 2026-12-23: brief 121 done, session-panel 1.6.0: a press on an agent opens it in Claude, and the Agents tab follows Claude's view ([the outcome](../briefs/done/121-a-press-on-an-agent-opens-it-in-claude.md)). Owner steps: `/reload-plugins` in the sessions that are open, then press an agent.
- 2026-12-23: brief 122 done, session-panel 1.6.1: ten small corrections in the session pane ([the outcome](../briefs/done/122-small-corrections-in-the-session-pane.md)). Owner steps: `/reload-plugins` in the sessions that are open.
- 2026-12-23: brief 123 done, session-panel 1.7.0: a file opens inside the Files tab, and the Preview tab is gone ([the outcome](../briefs/done/123-a-file-opens-inside-files.md)). Owner steps: `/reload-plugins` in the sessions that are open, then click a file's name.
- 2026-12-23: brief 124 done, session-panel 1.8.0: the MCP servers stand at the end of Network, and a call opens as a page ([the outcome](../briefs/done/124-mcp-servers-in-network-and-a-call-opens-as-a-page.md)). Owner steps: `/reload-plugins` in the sessions that are open.
- 2026-12-23: brief 125 done, session-panel 1.9.0: one line of tabs that takes every press ([the outcome](../briefs/done/125-one-line-of-tabs-that-takes-every-press.md)). Owner steps: `/reload-plugins` in the sessions that are open, then press the tabs fast.
- 2026-12-23: brief 126 done, session-panel 1.10.0: the terrarium is a tab of its own, up to 18 rows high ([the outcome](../briefs/done/126-the-terrarium-is-a-tab-of-its-own.md)). Owner steps: `/reload-plugins` in the sessions that are open, then open the tab `✿`.
- 2026-12-24: brief 127 done, session-panel 1.11.0: an ended agent takes one row, and its page starts with the report ([the outcome](../briefs/done/127-an-ended-agent-takes-one-row.md)). Owner steps: `/reload-plugins` in the sessions that are open.
- 2026-12-24: brief 128 done, session-panel 1.12.0: in the terminal a list turns by page and does not scroll ([the outcome](../briefs/done/128-nothing-scrolls-a-list-turns-by-page.md)). Owner steps: `/reload-plugins` in the sessions that are open.
- 2026-12-24: brief 129 done, session-panel 1.13.0: an open file is cut to pages of the pane and does not scroll ([the outcome](../briefs/done/129-nothing-scrolls-an-open-file-fits-its-room.md)). Owner steps: `/reload-plugins` in the sessions that are open, then open a long file.
- 2026-12-24: brief 130 done, session-panel 1.14.0: a press on a character of the terrarium shows its agent in Claude ([the outcome](../briefs/done/130-a-press-on-a-character-opens-its-agent.md)). Owner steps: `/reload-plugins` in the sessions that are open, then press a character.
- 2026-12-24: brief 132 done, session-panel 1.15.0: a long page opens one section at a time and nothing in the pane scrolls ([the outcome](../briefs/done/132-nothing-scrolls-a-page-fits-its-room.md)). Owner steps: `/reload-plugins` in the sessions that are open, then turn the wheel over the pane.
- 2026-12-24: brief 131 done, session-panel 1.16.0: the ball, the grass and a pat in the terrarium answer the pointer ([the outcome](../briefs/done/131-small-things-to-do-in-the-terrarium.md)). Owner steps: `/reload-plugins` in the sessions that are open, then press the ball.
- 2026-12-24: brief 134 done, session-panel 1.17.0: Claude leaves short notes in the tab `✎` ([the outcome](../briefs/done/134-claude-leaves-short-notes-in-a-notes-tab.md)). Owner steps: `/reload-plugins` in the sessions that are open, use it for a day, then say whether the notes are too many, too few or the wrong ones.
- 2026-12-24: brief 135 done, session-panel 1.17.1: a reminder in the Notes tab always reads "Remember to …" ([the outcome](../briefs/done/135-a-reminder-note-keeps-its-to.md)). Owner steps: `/reload-plugins` in the sessions that are open.
- 2026-12-24: brief 115 done, v0.104.4: one commit per brief is the library's rule ([the outcome](../briefs/done/115-a-builder-makes-one-commit-per-brief.md)). Owner steps: update the plugin, then `node scripts/install-agents.mjs`.
- 2026-12-24: brief 136 done, v0.104.5: the builder's definition says one commit per brief in every place ([the outcome](../briefs/done/136-the-builders-definition-says-one-commit-in-every-place.md)). Owner steps: update the plugin, then `node scripts/install-agents.mjs`.
- 2026-12-24: brief 116 done, v0.105.0: `improve` sweeps several repos from one page of rules and three scripts ([the outcome](../briefs/done/116-improve-sweeps-several-repos.md)). Owner steps: update the plugin; say whether the paid triggering run comes before the push.
- 2026-12-24: brief 117 done, `theme` 1.2.0 in the libraries repository (the commit ending in "(brief 117)") and v0.105.1 here: a theme picked in one tab shows in the others ([the outcome](../briefs/done/117-a-theme-picked-in-one-tab-shows-in-the-others.md)). Owner steps: push libraries, update the plugin. The eight apps take the library with their next web change.
- 2026-12-24: brief 118 done in the libraries repository (the commit ending in "(brief 118)"): the vendor script builds in a temporary folder and refuses other code under the version a copy says, and `npm run check` builds every library ([the outcome](../briefs/done/118-a-vendored-copy-is-what-its-version-says.md)). No version change here. Owner steps: push libraries.
- 2026-12-24: brief 137 done, v0.106.0: `corpus-docs-site` carries `domutils-compat`, a small layer over the fixed `domutils` ([the outcome](../briefs/done/137-the-docs-site-skill-carries-a-layer-in-place-of-domutils.md)). Owner steps: update the plugin; run `npm ci` once at the root of a checkout before its next full check. Each repo with a docs site takes its copy in a task of its own.
- 2026-12-24: brief 138 done, v0.106.1: `corpus-docs-site` fits under the first 5,000 tokens, with its gotchas, two templates and the page on diagrams and prose in `references/` ([the outcome](../briefs/done/138-the-docs-site-skill-fits-under-the-cut.md)). Owner step: update the plugin.
- 2026-12-24: brief 139 done, v0.106.2: `corpus-docs-site` starts Compodoc in the backend's folder and ships a check for paths from the build machine ([the outcome](../briefs/done/139-the-docs-site-skill-starts-compodoc-in-the-backends-folder.md)). Owner step: update the plugin. A docs site built from the older template takes the fix in a task of its own.
- 2026-12-24: brief 140 done, v0.106.3: `corpus-docs-site` empties the backend reference before Compodoc runs, and its check fails on an empty reference and sees two more shapes of a path ([the outcome](../briefs/done/140-the-docs-site-template-clears-old-reference-pages.md)). Owner step: update the plugin. A docs site built from an older template takes the line and the check in a task of its own.
- 2026-12-25: v0.106.4: `check-image` starts an app whose `.env.example` says `HOST=127.0.0.1` so that a probe reaches it. House-style 1.11.2 is synced and pushed in 17 repos, the open trials of briefs 86, 90 and 100 are run, and every active repo has a README written again from zero with pictures of today's app ([the log](../log.md), 2026-12-25). Owner steps: update the plugin; in each repo, bring in `origin/main` before the next push.
- 2026-12-25: brief 141 done, v0.106.5: two tests of the gate count work instead of time, so a busy machine no longer fails them ([the outcome](../briefs/done/141-two-gate-tests-count-the-work-and-no-longer-the-time.md)). Owner step: update the plugin.
- 2026-12-25: brief 142 done: the session panel's masking tests compare two sizes of a line instead of seconds, with lines long enough to show a missing bound in the mod's engine ([the outcome](../briefs/done/142-the-masking-tests-compare-two-sizes.md)). No version.
