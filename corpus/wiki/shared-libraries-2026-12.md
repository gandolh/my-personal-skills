---
summary: Which code the estate's repos duplicate and which of it should become a vendored library, surveyed read-only on 2026-12-02 (task 54) - the three sharing patterns that exist, every candidate group with its repos and files, drift, size, extraction cost and verdict (Now, Later with its trigger, No with its reason), the notes for briefs filed in other repos, and the Ward findings. The libraries repository's design is on shared-libraries-2026-12-repo.md.
updated: 2026-12-21
---

# Shared code across the estate: the survey of 2026-12-02

Looked at again on 2026-12-21: [shared-libraries-2026-12-21.md](shared-libraries-2026-12-21.md) (ward-auth 1.3.0 and house-style's fast check). Re-checked on 2026-12-18: [shared-libraries-2026-12-18.md](shared-libraries-2026-12-18.md) has each "Later" row's
trigger as it stands, the new candidates and the briefs filed then (74 `push`, 75 `theme` 1.1.0).

The owner asked on 2026-12-02 for a look at shared functionality and for more libraries, gathered in one repository
and vendored into the repos that need them as compiled copies with a markdown file linking the source. Task 54 read
every repo in the apps, games, imbatranim, platform and websites groups and vps-deploy at their committed state, with
grep and reads. Nothing was built, installed or changed outside this corpus. The repository it plans is on
[shared-libraries-2026-12-repo.md](shared-libraries-2026-12-repo.md).

## Short answer

- **Now: one library, `theme`.** The Light / Dark / System store is copied into 15 apps' store files (atrium and
  3D-sandbox keep it inside their app stores), and 16 `index.html` files carry its 12-line inline boot script; each
  script must agree with its store on the key and the carry-over.
  An estate-wide change is already due: the bare-key carry-over comes out once no deployed build writes it. Brief 59
  builds it and switches wicket, whose copy is the base-ui skill's text, line for line. Version 1 also fits
  brief-board, gazette, lantern, ro-housing and shelfmark, which get switch briefs; the other stores keep their own
  form until a later version covers it.
- **The libraries repository itself** is brief 58: workspaces, the build, the `vendor` and `versions` scripts, Ward's
  compiled copy and its link file.
- **The biggest duplicate belongs to Ward, not to the new repository.** The sign-in screen's form state, the gate and
  the auth messages are copied into 11 apps over Ward's hooks. Ward's source stays in wzd_auth, so that move is a
  wzd_auth brief (see [Ward](#ward)).
- **Only headless code is Now.** A library that ships Tailwind class strings needs each consumer's build to scan the
  vendored bundle for classes. Nobody has measured that, so every styled candidate waits on a spike.
- **Most duplication is already shared the right way.** Base UI is the component library, and the base-ui and
  code-structure skills hold the copy-ready wrappers and skeletons. The copies differ where each app's approved design
  and wire format differ.

## How code is shared today

| Pattern | What travels | How | Consumers |
|---|---|---|---|
| Ward's library | wzd_auth's `shared-library/`, built to `ward-auth.js`, `ward-auth-react.js` and their `.d.ts` | its `npm run vendor -- <dir>` writes the bundles, `LICENSE` and a README naming version, source folder and upgrade notes | 26 copies in 14 repos: 24 at 1.1.0, gatehouse at 1.2.0, comercial-website at 0.4.0; the source is at 1.2.0 |
| house-style | this repo's `house-style/` folder, source, tagged `house-style-v<version>` | `npm run house-style:sync` in each repo copies it into `vendor/house-style/` | 24 repos |
| imbatranim kit | imbatranimOS `packages/ui/src`, source, byte for byte | imbatranim-apps' `npm run kit:sync` writes `vendor/imbatranim-ui/` with a `COMMIT` file pinning the OS commit | imbatranim-apps |

The kit travels as source on purpose: the apps' CSS build reads its theme file and its class names. It stays as it
is. Packages inside one monorepo (game-engine's `engine/`, 3D-sandbox's `packages/`, presentation-sites' `site-kit`,
churchix's `packages/ui`, atrium's `packages/typeset`) stay inside it.

## The qualifying rule

A candidate qualifies when two or more repos use it, or a filed brief is about to build a second copy; its contract
fits in a few lines; and it carries no app's data model. Now goes to the few with the most consumers and the clearest
contract. Drift is how far the copies have moved apart; cost is what an extraction moves (consumers to switch, tests to
carry over).

## The candidates

| # | Group | Where (repo: file) | Drift | Size | Extraction cost | Verdict |
|---|---|---|---|---|---|---|
| 1 | Theme store and boot script | `theme.ts` and an inline script in `index.html` in wicket, brief-board, gazette, lantern, ro-housing, satchel, almanac, shelfmark, sports-app, mini-projects' todo app, SocialEvents, comercial-website, public-resource-map, Ward's UI; postern's `theme/`; atrium and 3D-sandbox inside their app stores | Wicket and brief-board are the skill's text; gazette and lantern add `theme-color`; satchel, mini-projects and Ward's UI still use the bare `theme` key; almanac and satchel also rewrite `<meta name="color-scheme">`; almanac, shelfmark and sports-app wrap it in more state; SocialEvents and comercial-website resolve System into `data-theme`; postern keeps it with other display settings | 24 to 93 lines a store, 938 in all, plus 16 boot scripts | library about 120 lines with the store's tests; each consumer swaps its store for a 3-line module and its inline script for a Vite plugin, keeps its switch and e2e, one web deploy | **Now** (brief 59) |
| 2 | Ward sign-in, gate and messages | `LoginPage.tsx` in 10 apps (77 to 192 lines), `AuthGate.tsx` in 9 (49 to 123), the auth `messages.ts` in 11 (46 to 107), account forms on Ward's hooks in 13 | The logic and the messages match with the app's name swapped in; the markup is each app's own | about 3,000 lines in all | headless hooks and a messages function in `ward-auth-react`; each app keeps its markup | **Ward**: a wzd_auth brief, not this repository |
| 3 | Base UI wrappers | 139 files under `components/ui/`: RadioGroup in 18 repos, Button 14, Dialog 11, Tabs 9, Menu 8, Popover 8, Checkbox 8, Toast 6 | Two API shapes (props-based and composite parts); every file carries its app's approved redesign | 50 to 110 lines each | would undo 23 approved redesigns | **No**: Base UI is the shared library; the base-ui skill holds the copy-ready wrappers |
| 4 | Fastify error plugin | `plugins/errors.ts` in 17 servers, `lib/api-error.ts` in 7 | Two wire shapes (`{ error: { code, message } }` and `{ code, message }`), messages name the app | 25 to 73 lines | every web client reads its own body shape | **No**: the code-structure skill is the source |
| 5 | SQLite open and `user_version` runner | almanac `db/open.ts` and `db/migrations.ts`, satchel and shelfmark the same, brief-board `db.ts`, gazette `db/index.ts`, lantern `db.ts`, newspapper `core/src/storage/db.ts`, wicket `db/open.ts` | Lantern, gazette and wicket match; almanac runs every migration in one transaction with Ward's `migrateSqlite` (which keeps its own versions in `auth_migrations`), satchel one per migration; almanac, satchel and shelfmark set `busy_timeout`, the others don't | 15 to 30 lines | eight server deploys to change how a failed migration rolls back on live data | **Later**: when a fault found in one copy is shared by the others, or the code-structure skill changes the runner |
| 6 | Web Push | almanac and satchel: `features/push/sender.ts`, the VAPID config, `web/src/push/subscription.ts`, the service worker's push handler | The senders differ only in TTL and urgency; the browser helpers (iOS Home Screen detection, key compare, subscription body) match | about 250 lines that qualify | the stores and routes carry each app's data model and stay | **Later**: when a third app adds push. Postern's is JMAP push, a different protocol |
| 7 | Headless Chromium | newspapper `core/src/render/browser.ts`, gazette `server/src/features/exports/printer.ts` | Same idea (launch on demand, close when idle); gazette queues jobs and blocks service workers | 70 to 75 lines | two server deploys | **Later**: when a third server launches Chromium. ro-housing's `lib/playwright.ts` leaves the server with its scrapers (ro-housing 46) |
| 8 | Polling hook | brief-board `web/src/usePolling.ts`, wicket `web/src/usePolling.ts`, satchel `web/src/polling.ts`; almanac 14 is about to build a fourth | brief-board and wicket match except the interval argument; satchel's is a different shape | 49 to 77 lines | small | **Later**: with a second headless web hook worth sharing |
| 9 | Image processing (sharp) | newspapper `core/src/uploads/image.ts` and `publish/optimize.ts`, atrium `apps/api/src/lib/sharp.ts`; shelfmark 27 is about to add resized cover variants | newspapper normalises uploads; shelfmark 27 resizes to three WebP widths in a cache database; lantern 26 stores two upstream sizes as files and resizes nothing | 6 to 120 lines | the stores differ (files, BLOBs, a cache database) | **Later**: when a second server resizes images; note on shelfmark 27 |
| 10 | `claude -p` runner | newspapper 25 is about to build one; this repo's `evals/` spawns `claude` as tooling | none yet | about 100 lines expected | none yet | **Later**: when a second app calls `claude -p`; note on newspapper 25. ro-housing 41 rejected a `claude -p` script for a copied prompt |
| 11 | Notification centre | almanac 14 (a stored list with routes, a bell and a panel), atrium 31 (compile diagnostics in a popover) | They share a bell, a count badge and a popover, nothing more | the shared part is a few lines on Base UI's Popover | not worth one | **No**: different data; later a second stored list would make almanac 14's server half a candidate |
| 12 | Settings page and user menu | atrium 17 (built), almanac 13; `AccountMenu.tsx` in shelfmark, almanac, postern, SocialEvents | Each page holds its app's own cards | 31 to 132 lines a menu | none | **No**: app content; the Ward account card is row 2 |
| 13 | Photo gallery | trips 15 is about to build `src/ui/Gallery.tsx`; comercial-website `ListingGallery.tsx`; postern's single-image `ImageViewer.tsx` | trips' steps through pictures; the others show one | 56 to 119 lines | styled | **Later**: when a second app wants a stepping gallery, after the styling spike |
| 14 | Swipe gestures | lantern `SwipeCard.tsx` (lantern 29 builds a deck on it), almanac `layout/swipe.ts`, atrium `apps/web/src/reader/chrome/swipe.ts` | three different gestures | 18 to 105 lines | none | **No** |
| 15 | Self-contained folders being built | atrium 21 (the note-writing kit), newspapper 22 (the editor view), atrium 34 (research on a light embedded browser, on imbatranimOS's `apps/add-ons/browser`) | one consumer each | | each brief already builds its folder | **Later**: when a second app wants one; the extraction names that brief under Depends on |
| 16 | Hand-made routers | `router.ts` or `route.ts` in almanac, brief-board, gazette, lantern, newspapper, postern, ro-housing, satchel, shelfmark, wicket | the history store is about 25 lines; the route tables are each app's own | 37 to 236 lines | | **No**: apps that wanted a router took react-router |
| 17 | API fetch wrapper | `api.ts` in 18 web apps | each parses its app's error body | 12 to 213 lines, mostly endpoints | | **No** |
| 18 | Contrast math | `contrast.test.ts` or `tokens.test.ts` in lantern, ro-housing, satchel, shelfmark, sports-app, wicket, comercial-website, imbatranimOS; `scripts/contrast.mjs` in almanac, newspapper, SocialEvents; trips `palette-check.ts`; imbatranim-apps `tools/contrast.ts` | the same luminance and ratio functions, each reading its own `light-dark()` tokens | 64 to 317 lines | | **Later, in house-style**: test tooling, not a runtime library |
| 19 | Service worker and PWA setup | `vite-plugin-pwa` in atrium, postern, satchel, shelfmark, sports-app; almanac's hand-written `public/sw.js` | per-app caches and routes | | | **No**: configuration; the push handler is row 6 |
| 20 | Multipart uploads | atrium `apps/api/src/plugins/multipart.ts`, newspapper `features/uploads/routes.ts`, comercial-website `features/images/` and `assets/` | limits and storage are each app's policy | | | **No**: `@fastify/multipart` is the library |
| 21 | i18n | public-resource-map's own `ui/app/lib/i18n.tsx`, comercial-website on i18next; scoala-ramna is PHP | two approaches, one app each | | | **No** |
| 22 | Small server plugins | `plugins/json-body.ts` and `lib/id-params.ts` in almanac, satchel, shelfmark; graceful shutdown in every `server.ts` | match the code-structure skeleton | under 20 lines | | **No**: skill snippets |
| 23 | One-liners | `cn.ts` in 17 apps, `base.ts` (`appBase()`) in 9, relative time in 3 | | 1 to 6 lines | | **No** |
| 24 | Outbound fetch guard | ro-housing `api/src/lib/fetch.ts`, imbatranimOS `modules/browser/egress.ts` | Fastify against NestJS | 100 to 253 lines | | **No**: ro-housing's leaves the server with its scrapers |
| 25 | Wicket client | ro-housing `api/src/lib/wicket.ts`, just-a-bot `bots/discord/src/wicket/client.ts` | | | | **No**: just-a-bot is the only caller once ro-housing 45 lands (wicket 24) |
| 26 | Checkout finder | house-style `bin/sync.mjs`, vps-deploy `lib/constructs/source-repo.ts` | same rule (`PROJECTS_DIR`, one group folder down) | about 25 lines | | **No**: tooling; brief 58's vendor script copies house-style's |
| 27 | Playwright fixtures | `e2e/fixtures.ts` in 15 apps | app data | | | **No**; the Ward session stub is a Ward note |
| 28 | presentation-sites' kits | `packages/site-kit`, churchix `packages/ui`, `Drawer.tsx` in six sites | | | | **No**: shared inside that repo already |
| 29 | 3D camera and render | game-engine's own renderer (`engine/core/src/render3d/`), 3D-sandbox on three.js | different engines | | | **No** |

## Notes for briefs filed in other repos

The controller adds these; builders may be at work in those repos. Board states at 14:59 on 2026-12-02: newspapper 25
and shelfmark 27 To Do, almanac 14 In Progress.

- **newspapper 25** (the `claude -p` CLI): build the runner in a self-contained folder, one entry file, no newspapper
  imports.
- **shelfmark 27** (resized covers): build the resize-and-store code in a self-contained folder, one entry file, with
  no Shelfmark types in its API.
- **almanac 14** (the notification centre): build the 60-second poll as a self-contained hook with no almanac
  imports. It was already being built when this was written, so the note may only reach a later change.

Atrium 21, newspapper 22 and trips 15 already build self-contained folders or components. Atrium 17, almanac 13 and
lantern 26 are built (Ready for deploy); lantern 26 is not a second copy of shelfmark 27's cache.

## Ward

- **The sign-in and account logic belongs in `ward-auth-react`.** A `useSignInForm` hook (fields, missing-field
  focus, submit, clearing the password on a refusal) and an `authMessages(appName)` function would replace the logic
  half of 10 `LoginPage.tsx` files and 11 `messages.ts` files; account forms on `useChangePassword`, `useRenameUser`,
  `useSetLocalPassword` and `useWardLink` would follow. Each app keeps its markup. Ward's source stays in wzd_auth, so
  this is a wzd_auth brief, and every consumer then re-vendors.
- **A Playwright session stub.** `shared-library/src/testing/ward-harness.ts` exists in source but is not vendored;
  apps stub `/auth/session` by hand in their e2e fixtures.
- **Version drift.** 24 copies are at 1.1.0, gatehouse's at 1.2.0 and comercial-website's at 0.4.0, against 1.2.0 in
  the source. Brief 58's `versions` script lists them.
