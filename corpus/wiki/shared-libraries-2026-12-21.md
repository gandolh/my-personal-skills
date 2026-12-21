---
summary: The third look at shared code across the estate, 2026-12-21 - an exact-copy and a near-copy scan of every checkout, each "Later" row re-checked, the new candidates with their verdicts, the owner's answer on Ward's sign-in words, and the briefs it filed (wzd_auth 15 for ward-auth 1.3.0, its ten switches and Mercatus' upgrade, 76 for house-style's fast check and its 19 switches).
updated: 2026-12-21
---

# Shared code across the estate: the third look, 2026-12-21

The owner asked on 2026-12-21 to "see if we can extract some shared code as libraries", research and briefs only.
This page starts from [the survey of 2026-12-02](shared-libraries-2026-12.md) and
[the second look of 2026-12-18](shared-libraries-2026-12-18.md). It keeps their qualifying rule: two or more repos
use the code, its contract fits in a few lines, and it carries no app's data model. Nothing was built.

This time the reading started from two scans of every checkout's source (TypeScript, JavaScript, CSS, shell; no
`node_modules`, `vendor/`, `dist/`, Readarr or the PHP theme). The first grouped files that are byte-identical once
whitespace is ignored. The second paired files across repos by the distinctive lines they share, at least half of
the smaller file. Each group the scans found was then read by hand.

## Short answer

- **Now: ward-auth 1.3.0, not a new library.** What still qualifies sits around Ward, on both sides of the wire. The
  owner settled the question the 12-18 look left open: one set of sign-in words for every app. Ward's library gains
  `authMessages(appName)`, a `useSignInForm` hook and its own origin check, `sameOrigin`, exported. wzd_auth 15 builds
  it, and ten apps switch, one brief each.
- **Now: house-style 1.10.0 ships the fast check.** `scripts/check-fast.mjs` is in 23 checkouts, 20 of them in two
  shared forms. Task 76 ships it beside the gate runner, and one brief per repo (19) switches both scripts.
- **The libraries repository gets nothing new.** `push` 1.0.0 and `theme` 1.1.0 landed on 2026-12-20 and the three
  apps switched the same day. No other candidate qualifies.

## What changed since 2026-12-18

- Briefs 74 (`push` 1.0.0) and 75 (`theme` 1.1.0) were built, and almanac 24/25, satchel 20/21 and orangery 07
  switched on 2026-12-20. `npm run versions` lists six `push` copies at 1.0.0, and eight `theme` copies: almanac and
  satchel at 1.1.0, the other six at 1.0.0 (1.1.0 only adds an option, so they stay).
- The owner answered the Ward question on 2026-12-21: one shared set of words, with "Sign-in cancelled." for a
  sign-in cancelled at Ward.

## The "Later" rows, re-checked

| Row | Group | Today | Verdict |
|---|---|---|---|
| 12-02 #5 | SQLite open and the `user_version` runner | the four `db/open.ts` of almanac, orangery, satchel and shelfmark pair up in the near-copy scan; no runner fault since | **Later**, same trigger |
| 12-02 #7 | Headless Chromium | still gazette's printer and newspapper's renderer | **Later**, same trigger |
| 12-02 #8 | Polling hook | unchanged. A `useMediaQuery` hook (15 lines) sits in almanac and shelfmark and inside satchel's `polling.ts`: too small to carry a library | **Later**, same trigger |
| 12-02 #9 | Image processing | shelfmark resizes for display; newspapper normalises uploads; atrium only sets sharp's cache and concurrency | **Later**, same trigger |
| 12-02 #10 | `claude -p` runner | newspapper's CLI is still the only caller | **Later**, same trigger |
| 12-02 #13, #15 | Gallery, self-contained folders | unchanged | **Later**, same triggers |
| 12-02 #18 | Contrast checks | five live scripts, not three: atrium's and brief-board's `check-contrast.mjs` date from 2026-11-13 and the earlier counts missed them | **No**, see below |
| 12-18 C | Push subscription checks | no `shared` workspace has built against a vendored copy | **Later**, same trigger |

**Contrast, now No.** The trigger counted script copies, and the count was already past it. Reading them settles it
the other way. The scripts read four token forms: an `@theme` block of `light-dark()` pairs, `light-dark()` pairs
without `@theme`, separate light and dark blocks, and `:root` and `[data-theme]` selectors. Each follows its own
app's stylesheet. What they share is the WCAG luminance and ratio, about 15 lines, and each app's pair list, which is
its own. A shared parser would have to know four stylesheets.

## New candidates

| # | Group | Where | Drift | Verdict |
|---|---|---|---|---|
| O | The origin check on an app's own writes | Ward's `sameOrigin` is internal to its library; seven servers write it again (in `plugins/auth/guard.ts`, `plugins/auth/index.ts` or a feature's routes) | the same rule, written three ways | **Now**, exported by ward-auth 1.3.0 |
| P | The sign-in words | `messages.ts` in ten apps | two copies match; eight drifted, 20 to 134 lines | **Now**, `authMessages` in ward-auth 1.3.0 |
| Q | The sign-in form's submit | seven `LoginPage.tsx` files | the same 20 lines; three apps (satchel, atrium, newspapper) do less | **Now**, `useSignInForm` in ward-auth 1.3.0, for all ten (the three by the owner's answer) |
| R | The fast check | `scripts/check-fast.mjs` in 23 checkouts | 15 without `--relative`, 5 with, 3 of a repo's own | **Now**, house-style 1.10.0 (task 76) |
| S | Ward's server glue | `plugins/auth/accounts.ts` (13 lines, nearly identical in seven servers), the two start-up warnings in `plugins/auth/index.ts` | | **No**: three calls into Ward with the app's database and role; Ward already exports the parts |
| T | The seed command | `server/src/seed.ts` in seven servers, 48 or 49 lines | 0 to 12 lines apart | **No**: code-structure rule 3's seed command, bound to the app's config and database; the shared part is a 20-line terminal prompt |
| U | The gate, the return path, account actions | `AuthGate.tsx` in two families, `auth/session.ts`, `account/actions.ts`, `LinkWard.tsx` | | **No**: each is bound to its app's hand-made router (12-02 #16) and its API base |
| V | Push leftovers | almanac's `openRequestPath` and `registerWorker`, orangery's `lib/worker.ts` | the message type is each app's | **No**: the other half is each app's static `sw.js` (12-18 D) |
| W | Base-path helpers | `stripApiPrefix` / `stripPrefix`, `pathOf`, `isUnder` in gazette, wicket and gatehouse | | **No**: one-liners (12-02 #23) |
| X | Configuration and skeletons | `vite.config.ts` in six web apps, `server.ts` in eight servers, `plugins/errors.ts`, `json-body.ts`, `env-file.ts` | | **No**: 12-02 #4 and #22, 12-18 I |
| Y | Tooling copies | `corpus/lint.sh` in eleven corpora, docs-site `Diagram.tsx` and `build-diagrams.mjs`, the router `Link.tsx` | | **No**: the corpus-flow and corpus-docs-site skills' templates (12-18 J), 12-02 #16 |

## Ward 1.3.0

wzd_auth 15 adds three things and changes nothing that exists.

- **`sameOrigin(request, publicOrigin)`** in the server bundle: Ward's own check, as its routes use it. Each app
  keeps its own refusal: its error body and its words.
- **`authMessages(appName)`** in the React bundle: `waitText`, `loginMessage`, `wardSignInMessage`,
  `sessionReasonMessage` and `accountMessage`, with almanac's sentences and the app's name in them. Two changes:
  `cancelled` reads "Sign-in cancelled.", and `no_local_password` says "your {App} password" so the article fits every
  name. The brief holds the whole table.
- **`useSignInForm({ pending, login, onSignedIn })`** in the React bundle: the form's state and its submit,
  rendering nothing.

Moving the apps from 1.1.0 also brings 1.2.0's `cancelled`, which no app shows yet.

| App | Words | Form hook | Brief |
|---|---|---|---|
| almanac | shared | yes | almanac 26 |
| orangery | shared | yes | orangery 08 |
| shelfmark | shared | yes | shelfmark 36 |
| brief-board | shared | yes | brief-board 36 |
| lantern | shared | yes | lantern 35 |
| wicket | shared | yes | wicket 31 |
| satchel | shared | yes | satchel 22 |
| gazette | its own, in Romanian, plus a `cancelled` line | yes | gazette 29 |
| atrium | shared | yes | atrium 49 |
| newspapper | shared | yes | newspapper 35 |

Where a server carries its own copy of the origin check, its brief swaps it for Ward's, keeping the app's refusal.
Each app's own brief says which of the three exports it takes.

- **Gazette keeps its words.** Its pages are in Romanian. The owner's answer was about accidental drift between
  English copies, and a language isn't drift.
- **Satchel, atrium and newspapper move to the hook too** (owner, 2026-12-21). Theirs did less (no field focused,
  the password kept or cleared at another moment), so their markup gains the two empty-field hints.
- **Gatehouse is not switched:** its server copy is 1.2.0 and holds none of the three.
- **Mercatus (comercial-website 55) moves from 0.4.0 to 1.3.0.** It uses only the Ward client, and of the changelog's
  notes since 0.4.0 only 1.2.0's `cancelled` reaches it. The two Romanian apps show a quiet line for it (owner,
  2026-12-21): Gazette "Intrarea a fost anulată.", Mercatus "Autentificarea cu Ward a fost anulată."
- Every switch deploys with `node cli.ts <stack> all`: the server's copy changes too.

## The check runner

House-style has shipped `bin/check.mjs` since 1.4.0, and 1.4.0's upgrade steps said to delete each repo's own
`scripts/check.mjs`. Repos that synced later versions skipped those steps, so 18 checkouts still call an older copy
(the shipped one adds `+` groups that run side by side). Task 76 ships the fast check beside it, and its upgrade
note asks for both switches. On the owner's word each repo has its own switch brief, filed with task 76: 18 repos
with a corpus, and the libraries repository's in this corpus (77). Oriel, presentation-sites and Lectern are left out.

## The briefs

| Brief | Repo | What |
|---|---|---|
| 15 | wzd_auth | ward-auth 1.3.0: `authMessages`, `useSignInForm`, `sameOrigin` exported |
| 26, 08, 36, 36, 35, 31, 22, 29, 49, 35 | almanac, orangery, shelfmark, brief-board, lantern, wicket, satchel, gazette, atrium, newspapper | each app on 1.3.0, as the table above says |
| 55 | comercial-website | Mercatus on ward-auth 1.3.0, with its Romanian `cancelled` line |
| [76](../briefs/done/76-house-style-1-10-0-ships-the-fast-check.md) | my-personal-skills | house-style 1.10.0, `bin/check-fast.mjs` |
| 27, 50, 37, 56, 30, 36, 36, 09, 23, 37, 40, 71, 27, 179, 30, 32, 16, 22, [77](../briefs/todo/77-house-style-1-10-0-the-vendored-fast-check.md) | almanac, atrium, brief-board, comercial-website, gazette, lantern, newspapper, orangery, satchel, shelfmark, 3D-sandbox, game-engine, imbatranim-apps, imbatranimOS, just-a-bot, wicket, wzd_auth, gatehouse, libraries | each repo on house-style 1.10.0's check and fast check |
