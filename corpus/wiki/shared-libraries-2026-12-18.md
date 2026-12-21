---
summary: The second look at shared code across the estate, read-only on 2026-12-18 - what changed since the survey of 2026-12-02 (the theme switches, orangery, Lectern, oriel), each "Later" row re-checked against its trigger, the new candidates with repos, files, drift, size and verdict, the styled-library blocker, the Ward findings' state, and the briefs it filed (74 push, 75 theme 1.1.0 and their switches in almanac, satchel and orangery).
updated: 2026-12-21
---

# Shared code across the estate: the second look, 2026-12-18

Looked at again on 2026-12-21: [shared-libraries-2026-12-21.md](shared-libraries-2026-12-21.md) has the owner's answer on the
sign-in words, ward-auth 1.3.0 and its ten switches, and house-style's fast check.

The owner asked on 2026-12-18 for more libraries, research and briefs only. This page starts from
[the survey of 2026-12-02](shared-libraries-2026-12.md) and the repository's design on
[shared-libraries-2026-12-repo.md](shared-libraries-2026-12-repo.md); it re-checks that survey's "Later" rows and
reads what is new since. Grep, reads and `git log` only, at each repo's committed state; nothing was built or
installed. The qualifying rule is unchanged: two or more repos use it (or a filed brief is about to build a second
copy), the contract fits in a few lines, and it carries no app's data model.

## Short answer

- **Now: `push`, a new library.** Orangery added Web Push in December, the third app after almanac and satchel, which
  was the trigger row 6 set. The browser helpers are the same 65 lines in all three, and the server's sender and its
  "the device is gone" handling are the same with different TTL and urgency. Brief 74 builds it; almanac 24, satchel
  20 and orangery 07 switch.
- **Now: `theme` 1.1.0, one new option.** Almanac and satchel are the two stores left that version 1 almost covers.
  Both also rewrite `<meta name="color-scheme">`, which 1.0.0 doesn't. Brief 75 adds `colorSchemeMeta`; almanac 25 and
  satchel 21 switch.
- **Ward: still open, never filed.** The sign-in form logic and the auth messages are now in 11 apps (orangery added
  one), and 20 of Ward's 22 vendored copies are still at 1.1.0. Moving the messages into Ward changes the words users
  read in most apps, so the wzd_auth brief is drafted and waits on the owner (see [Ward](#ward)).
- **Every other "Later" row's trigger has not fired.** The styled-library spike stays Later: no styled candidate
  qualifies.

## What changed since 2026-12-02

- **The theme library is in six apps.** Brief 59 switched wicket; brief-board 31, gazette 24, lantern 30 and
  shelfmark 29 are built; oriel vendored it on its own. Ro-housing 47 never ran: the repo was paused on 2026-12-14.
  `npm run versions` lists six copies, all 1.0.0.
- **Fewer repos.** Ro-housing, sports-app, SocialEvents, public-resource-map and mini-projects have no checkout now,
  and postern is retired. They drop out of every count below.
- **New repos.** Orangery (a water tracker, started from almanac's scaffold), Lectern (educational-platform: static,
  Pyodide in the browser) and oriel (a terminal viewer, read only here; another session works in it).
- **The libraries repository is public** (the owner's `libs` remote, 2026-12-14). It still holds one library and
  Ward's copy at 1.2.0.

## The "Later" rows, re-checked

| # (12-02) | Group | Trigger | Today | Verdict |
|---|---|---|---|---|
| 5 | SQLite open and `user_version` runner | a fault shared by the copies, or the code-structure skill changes the runner | orangery's `db/open.ts` and `db/migrations.ts` are almanac's form, a ninth copy; no runner fix in any repo since 2026-12-02 | **Later**, same trigger |
| 6 | Web Push | a third app adds push | orangery: `server/src/features/push/`, `web/src/features/reminder/push.ts`, `server/src/vapid-keys.ts` | **Now** (`push`, below) |
| 7 | Headless Chromium | a third server launches it | still gazette's `printer.ts` and newspapper's `render/browser.ts` | **Later**, same trigger |
| 8 | Polling hook | a second headless web hook worth sharing | almanac 14 built its poll inside `notifications/store.ts` (an interval with a visibility gate, not a hook); shelfmark polls an import job in `useRecommendations.ts`; brief-board and wicket unchanged | **Later**, same trigger. The push helpers are not a hook |
| 9 | Image processing | a second server resizes images | shelfmark 27 built `server/src/domain/image-variants/` (sharp plus a cache database, no Shelfmark types); newspapper still only caps an upload's size | **Later**, same trigger |
| 10 | `claude -p` runner | a second app calls `claude -p` | newspapper 25 built `cli/src/claude-print/` (159 lines, no newspapper imports); Shelfmark imports a list Claude wrote, it doesn't call Claude | **Later**, same trigger |
| 13 | Stepping gallery | a second app wants one, after the styling spike | trips 15 built `src/ui/Gallery.tsx` and `gallery-step.ts`; no second | **Later**, same trigger |
| 15 | Self-contained folders | a second app wants one | atrium 21 and newspapper 22 built theirs, atrium 34's research is done; no second consumer | **Later**, same trigger |
| 18 | Contrast math | none named | orangery's `scripts/contrast.mjs` is a third script beside almanac's and newspapper's (almanac's form: the `@theme` block's `light-dark()` pairs, the same luminance and ratio); the test copies are unchanged | **Later, in house-style**: when a fourth script copy is about to be written, or a copy's math is found wrong |

## New candidates

| # | Group | Where (repo: file) | Drift | Size | Extraction cost | Verdict |
|---|---|---|---|---|---|---|
| A | Web Push, browser | almanac `web/src/push/subscription.ts`, satchel `web/src/push/subscription.ts`, orangery `web/src/features/reminder/push.ts` | `pushSupport`, `isIos`, `readEnvironment`, `base64UrlToBytes`, `sameKey`, `subscriptionBody`, `subscribeWith` match line for line; `pushRegistration` matches in almanac and satchel, orangery's also registers a missing worker; almanac adds its worker URL and message routing | 91 to 116 lines a file, about 65 shared | each module re-exports the library and keeps its own part; its tests stay and must pass unchanged | **Now** (brief 74) |
| B | Web Push, server | `server/src/features/push/sender.ts` and the delivery in `service.ts` (almanac, orangery) or `notifier.ts` (satchel) | the sender differs in TTL (1 h, 24 h, per send) and urgency (high, normal); the delivery (404 or 410 forgets the device, anything else is logged with the push service's host) matches | 29 to 35 lines a sender, about 20 a delivery | the stores, routes and payloads are each app's and stay; `web-push` stays the app's dependency, passed in | **Now** (brief 74) |
| C | Push subscription checks | `isPushEndpoint` and the key checks in almanac and orangery `shared/src/push.ts`, satchel `shared/src/api.ts` | identical; each sits in a zod schema | about 30 lines | no `shared` workspace imports a vendored copy today, and each is a composite `tsc -b` project with `rootDir: src` | **Later**: when a `shared` workspace has been shown to build against a vendored copy |
| D | Service worker push handler | almanac and orangery `web/public/sw.js`, satchel `web/src/sw.ts` | each shows its app's payload | | two are static files that can't import an ES module bundle | **No** |
| E | Theme stores left | almanac `web/src/layout/theme.ts` (93 lines), satchel `web/src/settings/theme.ts` (76) and their inline scripts | version 1's behaviour plus the `color-scheme` meta (`light`, `dark`, `light dark`); satchel also carries the bare key over | 169 lines and two scripts | one option in the library; two web deploys | **Now** (brief 75, `theme` 1.1.0) |
| F | Theme forms 1.1.0 won't cover | Lectern `src/lib/theme.ts` on its `device-setting.ts`, with `public/boot.js`; comercial-website's resolved `data-theme`; atrium's per-profile theme | Lectern's CSP refuses inline scripts (`script-src 'self'`) and its boot file also sets the language | | | **No** for now: each would need a form of its own |
| G | Ward sign-in and messages | `LoginPage.tsx` in 10 apps, `AuthGate.tsx` in 9, `messages.ts` in 10 (orangery new in all three) | almanac and orangery's messages match with the name swapped, shelfmark is 20 lines off, brief-board, lantern and wicket 42, satchel, gazette, atrium and newspapper 86 to 134; the missing-field focus and the password cleared after a refusal read the same in almanac, orangery, shelfmark, gazette and wicket, satchel's and atrium's differ | about 2,900 lines | a wzd_auth brief and a re-vendor in every app | **Ward**: drafted, waits on the owner |
| H | The check runner | `scripts/check.mjs` byte-identical in 18 places (`tools/check.mjs` in imbatranim-apps, churchix's inside presentation-sites), `scripts/check-fast.mjs` in 20 in two forms | house-style ships `bin/check.mjs` since 1.4.0; only educational-platform, game-engine and libraries call it | about 60 lines | a `package.json` line and a deleted file per repo | **No**: house-style already ships it; the gap is adoption (below) |
| I | Orangery's scaffold | `lib/env-file.ts`, `seed.ts`, `testing/vapid.ts`, `plugins/errors.ts` byte-identical with almanac; `testing/testApp.ts`, `db/open.ts`, `plugins/auth/guard.ts` nearly | each imports its app's config, app and database | 13 to 132 lines | | **No**: code-structure skeletons, bound to the app |
| J | Docs-site diagrams | `Diagram.tsx` in 8 docs sites, `build-diagrams.mjs` in 5 | identical | | | **No**: the corpus-docs-site skill's template |
| K | Router `Link.tsx` | almanac, satchel, shelfmark, identical | | | | **No**: row 16, hand-made routers |
| L | ui-sdk agent bridge | Lectern `src/agent/`, orangery `web/src/agent/`, oriel | each holds its app's policy | 10 to 87 lines | | **No** |
| M | Reconnecting sockets | satchel `web/src/live.ts`, oriel's viewer connection, imbatranimOS's | different protocols; the backoff is five lines | | | **No** |
| N | Ward session stub in e2e | `/auth/session` mocked in 7 apps' fixtures | about 8 lines inside each app's route table | | | **No**; `ward-harness.ts` is a real Ward in-process, not a stub |

## `push`, the library

`@libraries/push` 1.0.0, two bundles. `push.js` holds the browser half of table row A: support detection, the
key's bytes, the subscription body and the subscribe-with-this-key step, and `pushRegistration(scope, options)`,
which waits for the active worker and registers one only when asked (orangery). `push-server.js` holds row B:
`webPushSender(vapid, { sendNotification, ttlSeconds, urgency })` and `deliverPush`, which returns `sent`, `gone` or
`failed` for the app to act on. The library imports nothing: the app passes `web-push`'s `sendNotification` in, so
the app's pin and its tests' `vi.mock("web-push")` stay as they are. Each app's push modules keep their paths and
re-export what moved, so no importer and no test changes. Brief 74 has the contract.

Not in 1.0.0: the subscription checks (row C), the service worker's handler (row D), the VAPID key script (almanac's
and orangery's `vapid-keys.ts` differ only in their words; satchel has none) and anything with a table behind it.

## `theme` 1.1.0

One option, `colorSchemeMeta`: the store and the boot script set the first `<meta name="color-scheme">` to `light`,
`dark` or `light dark` for System. Almanac switches with `themeColor`; satchel with `themeColor` and
`carryOverBareKey`. Almanac's `useColorScheme` becomes the library's `useResolvedTheme`. Their unit tests that read
the boot script out of `index.html` read `themeBootScript(options)` instead, as brief 59's switches did. Brief 75.

## The styled-library blocker

Nobody has measured it, and the ui-sdk trial doesn't bear on it: ui-sdk is an npm dependency, not a vendored copy,
and neither trial page mentions `vendor/`. The code answers most of it. Tailwind 4 scans every file git doesn't
ignore, and the base-ui skill's stylesheet tells each app to exclude the repo root's `vendor/` (house-style).
Seven apps also exclude the folder a library would land in (brief-board, lantern, newspapper, satchel, wicket and
oriel their web folder's `vendor/`, Lectern its root one), so a styled library would need an `@source` line for its
folder there; the other apps scan it already. A spike would settle whether an `@source` for the library's folder wins over an `@source not` for its
parent. It is about an hour's work, worth writing only when a styled candidate with two consumers is waiting. None
is today: **Later**, with that trigger.

## Ward

- **Sign-in hook and messages:** not built and never filed; the 2026-12-02 note went to that run's controller and
  stopped there. Table row G has today's spread. One `authMessages(appName)` in `ward-auth-react` would change the
  words in 8 of the 10 apps with a `messages.ts`, so the brief waits on the owner's answer.
- **The session stub:** the 2026-12-02 note was wrong. `shared-library/src/testing/ward-harness.ts` is a real Ward
  run in-process over a fresh database, importing Ward's `api/` by path; it can't be vendored, and the apps' stubs
  are a few lines each (row N).
- **Version drift:** 22 copies in 12 repos: 20 at 1.1.0, gatehouse at 1.2.0, comercial-website at 0.4.0, against
  1.2.0 in the source. Moving an app to 1.2.0 means words for a cancelled sign-in (Ward's changelog: "a quiet line
  fits, or none at all"); gatehouse says "Sign-in cancelled.". That is part of the same owner question.

## Notes for the controller

- **The check runner (row H)** is a house-style adoption gap, not a library: 18 repos synced house-style 1.9.0 but
  still call their own `scripts/check.mjs`. House-style 1.4.0's upgrade note says how to move; no brief is filed for
  it. A repo's next house-style brief could carry the one-line switch.
- **Switch later:** no consumer of `push` or `theme` 1.1.0 sits in oriel, Readarr or presentation-sites, so none is
  deferred there.

## The briefs

| Brief | Repo | What |
|---|---|---|
| [74](../briefs/done/74-a-push-library-for-the-three-apps-with-web-push.md) | my-personal-skills (builds in libraries) | `@libraries/push` 1.0.0 |
| [75](../briefs/done/75-theme-1-1-0-sets-the-color-scheme-meta.md) | my-personal-skills (builds in libraries) | `theme` 1.1.0, `colorSchemeMeta` |
| 24, 25 | almanac | the push helpers from the library (`all`); the theme store from the library (`deploy`) |
| 20, 21 | satchel | the same two (`all`; `deploy`) |
| 07 | orangery | the push helpers from the library (`all`) |
