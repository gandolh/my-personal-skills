# Task 59: a theme library, and wicket on it

**Depends on:** 58 (the libraries repository, its build and its vendor script).

**Builder:** opus. A small library with its tests, one consumer switched, a skill reference pointing at it, and five
short switch briefs filed in other repos.

**Before you start:** run `brief-board guide`.

## Context

Filed 2026-12-02 by task 54, the one library its survey put under Now
([shared-libraries-2026-12.md](../../wiki/shared-libraries-2026-12.md), row 1; the repository is on
[shared-libraries-2026-12-repo.md](../../wiki/shared-libraries-2026-12-repo.md)).

The Light / Dark / System store (base-ui rule 14) and its inline boot script are copied into 16 web apps. The canonical
text is `skills/base-ui/references/theme.md` ("The boot script", "The store"). The copies agree on the mechanism and
differ in what surrounds it:

| Repo | Store file | Key today | Extra |
|---|---|---|---|
| wicket | `web/src/lib/theme.ts` | `wicket.theme`, bare-key carry-over | none: the skill's text, line for line |
| brief-board | `web/src/lib/theme.ts` | `brief-board.theme`, carry-over | none |
| gazette | `web/src/lib/theme.ts` | `gazette.theme`, carry-over | `THEME_COLOR` `#f4f5f8` / `#121418` on `<meta name="theme-color">` |
| lantern | `web/src/theme.ts` | `lantern.theme`, carry-over | `THEME_COLOR` `#eceef1` / `#111316` |
| ro-housing | `web/src/theme.ts` | `ro-housing.theme`, carry-over | other function names (`readTheme`, `saveTheme`, `applyTheme`) |
| shelfmark | `web/src/theme/theme.ts` | `shelfmark.theme` | storage passed in for tests; `THEMES` list |
| almanac | `web/src/layout/theme.ts` | `almanac.theme` | `THEME_COLORS`, `useColorScheme()`, and rewrites `<meta name="color-scheme">` |
| satchel | `web/src/settings/theme.ts` | bare `theme` | `THEME_COLOR`, and rewrites `<meta name="color-scheme">` |
| sports-app | `client/src/ui/components/theme.ts` | `sports-app.theme` | an accent setting kept beside the theme |
| mini-projects' todo app | `literally-a-todo-app/frontend/src/lib/theme.ts` | bare `theme` | not deployed |
| SocialEvents, comercial-website | `client/src/lib/theme.ts`, `frontend/src/core/lib/theme.ts` | | resolve System into `data-theme` (the skill's second form) |
| postern | `web/src/theme/` | | a context with other display settings; boot script served as `theme-boot.js` |
| public-resource-map | `ui/app/lib/theme.ts` | | React Router framework mode, a `ThemeProvider` |
| atrium, 3D-sandbox, Ward's UI | | | per-profile sync and sepia; a dark default inside the app store; a dark-only console |

Version 1 covers the first six rows. The rest keep their stores until a later version covers their form or they
next rework their theme; this brief files nothing for them.

## Decisions

All settled. None of them is open.

- **The package** is `packages/theme/`, `@libraries/theme`, version 1.0.0, with `CHANGELOG.md` (the 1.0.0 entry) and a
  `README.md` holding the contract below. Peer dependencies: `react` `>=18`, and `vite` `>=6` marked optional. Its
  development dependencies (React, `@types/react`, jsdom, Vite for the plugin's type, Testing Library if a hook test
  uses it) at the exact versions wicket's `web/package.json` pins.
- **Two bundles**, from the `library` field:
  - `theme.js` from `src/index.ts`, "Browser bundle: the theme store, its React hooks and the boot script";
  - `theme-vite.js` from `src/vite.ts`, "Vite plugin: puts the boot script in the page's head".
  - `provides`: "React 18 or newer", "Vite 6 or newer, for theme-vite.js only".
- **The API, exactly:**

  ```ts
  export type Theme = "light" | "dark" | "system";
  export type ResolvedTheme = "light" | "dark";
  export interface ThemeOptions {
    app: string;
    themeColor?: { light: string; dark: string };
    carryOverBareKey?: boolean;
  }
  export interface ThemeStore {
    getTheme(): Theme;
    setTheme(theme: Theme): void;
    subscribe(listener: () => void): () => void;
    useTheme(): Theme;
    useResolvedTheme(): ResolvedTheme;
  }
  export function isTheme(value: unknown): value is Theme;
  export function createThemeStore(options: ThemeOptions): ThemeStore;
  export function themeBootScript(options: ThemeOptions): string;
  export function themeBoot(options: ThemeOptions): Plugin;
  ```

  `themeBoot` is the only export of `theme-vite.js`; `Plugin` is Vite's type. The store's methods are closures, so a
  consumer may destructure them.
- **Behaviour is the skill's text.** The choice is kept under `<app>.theme` and put on `<html data-theme>`; a first
  visit is light; storage that throws gives light and the choice lasts for the tab; with no `window` (a test or server
  import) the store reads light and touches nothing.
- **The options:**
  - `app` must match `^[a-z0-9][a-z0-9-]*$`, or `createThemeStore`, `themeBootScript` and `themeBoot` throw. The key is
    built from it, so no consumer can write a bare `theme` key.
  - `carryOverBareKey` (default `false`) adds the skill's carry-over: when `<app>.theme` is empty and the bare `theme`
    holds a valid value, that value is written to `<app>.theme` and used; the bare key is never written or deleted.
    Off by default, because an app that never used the bare key would otherwise pick up another app's choice from the
    shared origin. Apps that carry over today pass `true`.
  - `themeColor`, when given (two `#rrggbb` values, or the functions throw), makes the store and the boot script set
    the first `<meta name="theme-color">`'s `content` to the dark colour when the resolved theme is dark and the light
    one otherwise, and keeps it current while System follows a `prefers-color-scheme` change. Without it the tag is
    never touched.
- **`useResolvedTheme()`** returns `dark` for Dark, or for System while `prefers-color-scheme: dark` matches, and
  re-renders on either change: for code that must know the theme in force (a canvas, a map style), which the skill's
  store section resolves by hand today.
- **The boot script** is a string of plain ES5 (no arrow functions, no `let`), the skill's script with the app's key
  inserted through `JSON.stringify`, the carry-over only when asked, and the meta update only when `themeColor` is set.
  It is inline in the built page, as every app's is today; the estate's Content-Security-Policy allows that.
- **`themeBoot(options)`** returns a Vite plugin named `libraries-theme-boot` whose `transformIndexHtml` adds
  `{ tag: "script", children: themeBootScript(options), injectTo: "head" }`. A blocking script anywhere in `<head>` runs
  before the first paint, so its place among the head's tags doesn't matter. Apps that don't build with Vite's
  `index.html` (public-resource-map) would inline `themeBootScript` themselves; none is switched now.
- **The switch stays in each app.** The library ships no markup and no class strings; each app keeps its `RadioGroup`
  switch (rule 16) and its labels.
- **check-base-ui needs no change.** It skips `vendor/`, and the library can't produce a bare key. Step 3 confirms
  wicket's `check:conventions` passes.
- **The skill points at the library.** `skills/base-ui/references/theme.md` gains a section "The theme library" after
  "How it fits together": where a repo vendors `theme` (`vendor/theme/`), its store module is
  `createThemeStore({ app, themeColor?, carryOverBareKey? })` and `themeBoot({ ... })` sits in `vite.config.ts` in place
  of the inline script; the copy-ready store and script below stay for the forms version 1 doesn't cover (System
  resolved into `data-theme`, a store holding other display settings, per-profile sync, a dark default) and for apps
  not yet switched. Rule 14's line in `SKILL.md` names the library in one clause. A minor version bump, the way
  `corpus/CLAUDE.md` says; base-ui is not a front-door skill, so no evals.
- **Wicket switches.** `npm run vendor -- theme wicket/web` writes `web/vendor/theme/`. `web/src/lib/theme.ts`
  becomes a module that creates the store with `{ app: "wicket", carryOverBareKey: true }`, re-exports
  `getTheme`, `setTheme` and `useTheme`, and re-exports the `Theme` type, so `ThemeSwitch.tsx` and the tests keep their
  imports. `web/index.html` loses its inline script; `web/vite.config.ts` adds `themeBoot({ app: "wicket",
  carryOverBareKey: true })` to its plugins. `web/src/lib/theme.test.tsx` and `web/e2e/theme.spec.ts` stay as they are
  and must pass without edits: the unit test re-imports wicket's module after `vi.resetModules()` for each stored
  state and checks that a carry-over writes only `wicket.theme`, so the store must be created when that module loads
  and must write nothing else.
- **The five switch briefs** go into brief-board, gazette, lantern, ro-housing and shelfmark, one each, at that
  repo's next free number (the max across its four brief folders plus one), with a board ticket created from inside
  the repo (`--tag feature --tag web`). Each brief: title "The theme store comes from the vendored theme library";
  **Depends on:** my-personal-skills task 59 (named in text, no link); its table row above as the context; the steps
  of wicket's switch with that row's options (gazette and lantern pass their `themeColor`; brief-board, gazette,
  lantern and ro-housing pass `carryOverBareKey: true`; ro-housing renames its call sites; shelfmark's tests move from
  the passed-in storage to `localStorage`); its Acceptance: the repo's `npm run check` and its theme e2e spec pass, and the old inline script is
  gone; its owner step: `node cli.ts <stack> deploy` from the vps-deploy checkout, the stack named after the app
  (`brief-board`, `gazette`, `lantern`, `ro-housing`, `shelfmark`). Pull each repo first (`--ff-only`,
  except gazette, which has no remote); in a repo whose tree is dirty or whose ticket list shows a run in progress,
  file nothing and name it in the hand-back.

## Files you OWN

- In the libraries repository: `packages/theme/` (new), the README's library table row, the lockfile.
- In wicket: `web/vendor/theme/` (generated), `web/src/lib/theme.ts`, `web/index.html`, `web/vite.config.ts`, the
  lockfile if it changes; its corpus for a one-line `log.md` entry if wicket keeps one for vendored changes.
- In my-personal-skills: `skills/base-ui/references/theme.md`, `skills/base-ui/SKILL.md` (rule 14's line), the plugin
  version (`.claude-plugin/plugin.json`, both places in `.claude-plugin/marketplace.json`), the version line in
  `README.md`, `docs/history.md`, this brief's outcome, `corpus/log.md`, `corpus/wiki/status.md` (one line), and row 1
  of `corpus/wiki/shared-libraries-2026-12.md` if what shipped differs.
- In brief-board, gazette, lantern, ro-housing and shelfmark: one new file in `corpus/briefs/todo/` each and its board
  ticket.

## Files you must NOT touch

- Any other file in those five repos; their stores switch in their own briefs.
- house-style, and every other skill.
- wzd_auth and `ward/`.

## Steps

1. Write the package with its tests (vitest, jsdom): a first visit is light even with the system dark; the carry-over
   copies a valid bare value, never writes or deletes the bare key, and is off unless asked; an own key wins over the
   bare one; picking a theme writes `<app>.theme` and sets `data-theme`; storage that throws gives light and still
   applies; an invalid `app` or colour throws; `themeColor` sets the meta on a pick and on a system change under
   System, and is ignored when absent; `useResolvedTheme` follows both; the boot script, run in jsdom with
   `new Function(script)()`, leaves the same `data-theme` (and meta) as a fresh store for each stored state (light,
   dark, system, a bare value with and without the carry-over, nothing, garbage); `themeBoot` returns the tag
   described above.
2. `npm run check` in the libraries repository; commit there.
3. Switch wicket as decided; run `npm run check`, `npm run test:e2e -w @wicket/web -- theme.spec.ts`, and
   `npm run build -w @wicket/web`, then confirm `web/dist/index.html` has the boot script inside `<head>` and the
   source `web/index.html` has none. Commit in wicket.
4. Write the skill changes and the version bump; `node scripts/check-skills.mjs`; commit in my-personal-skills with the
   version at the end of the message.
5. File the five switch briefs and their tickets; commit in each repo.

## Acceptance

- [ ] `npm run check` exits 0 in the libraries repository, the tests in step 1 included.
- [ ] In wicket, `npm run check` exits 0 (`check:conventions` included), the theme e2e spec passes unchanged, the built
      page carries the boot script in `<head>`, and `web/index.html` has no inline script.
- [ ] `web/vendor/theme/README.md` names `theme 1.0.0`, the `libraries` repository and folder `packages/theme/`, both
      bundles, and the `provides` line.
- [ ] `theme.md` has "The theme library" section and rule 14 names the library; the plugin version, the README line and
      `docs/history.md` agree; `node scripts/check-skills.mjs` exits 0.
- [ ] Five switch briefs exist with tickets, or the hand-back names each repo skipped and why.
- [ ] `bash corpus/lint.sh` exits 0 in my-personal-skills.

## Commits and end move

Commits go in each repo touched, in its own message style, each ending with the co-author line. The board ticket is
my-personal-skills-59, moved from inside my-personal-skills. Wicket's web client changes, so the end move is
`ready_for_deploy` with the owner steps below; the closeout commit in my-personal-skills follows it.

## Owner steps

- `node cli.ts wicket deploy` from the vps-deploy checkout (web only).
- Update the plugin to the new version.

## Owner decisions

- Asked 2026-12-02 (owner): shared code gathered as libraries in one repository, vendored as compiled copies with a
  markdown file linking the source. Task 54 picked the theme store as the first library (16 copies, one canonical text,
  an estate-wide change due), version 1's scope, the off-by-default carry-over, the Vite plugin in place of a
  hand-copied script, wicket as the first consumer, and the five follow-up repos.

## Outcome (2026-12-04)

Built as decided, in three repositories, and the five switch briefs filed. All local; nothing pushed. Ready for
deploy on the board (wicket's web client).

- **libraries** (`8f9360d`): `packages/theme/`, `@libraries/theme` 1.0.0, with `README.md` (the contract) and
  `CHANGELOG.md`. The source is 233 lines in five files (`options.ts`, `boot.ts`, `store.ts`, `vite.ts`, `index.ts`)
  against the survey's "about 120 lines", the doc comments on the exported API included; 99 tests in jsdom
  (`store.test.ts`, `boot.test.ts`), among them the boot script against a fresh store for nine stored states, four
  option sets and both system settings. `theme-vite.js` holds the boot script and the option checks only: it imports
  neither React nor the store, so `vite.config.ts` never loads React. `npm run check` exits 0 with 123 tests.
- **wicket** (`aaff3c6`): `web/vendor/theme/` from `npm run vendor -- theme wicket/web`; `web/src/lib/theme.ts` is 5
  lines; `web/index.html` has no script; `themeBoot` sits in `web/vite.config.ts`. `npm run check` exits 0,
  `check:conventions` included; `theme.test.tsx` and `e2e/theme.spec.ts` pass unchanged (4 of 4); the built
  `web/dist/index.html` carries the script in `<head>`. A one-paragraph `log.md` entry records the switch.
- **my-personal-skills** (`427cbd3`, v0.76.0): `theme.md` gains "The theme library", rule 14's line names it.
- **Switch briefs**, each with its ticket (`--tag feature --tag web`): brief-board 31 (`eab0c92`), gazette 24
  (`a7da932`), lantern 30 (`7386220`), ro-housing 47 (`98d5d82`), shelfmark 29 (`4a546df`). No repo was dirty or had
  a run in progress.

Where the build differs from the decisions above:

- `createThemeStore` also sets `<html data-theme>` (and the meta, with `themeColor`) when it is created in a browser,
  repeating what the boot script did, as Gazette's and Lantern's stores do today. It writes storage only for a
  carry-over. This is what makes "the boot script leaves the same `data-theme` and meta as a fresh store" testable.
- The store reads `localStorage`, `document` and `matchMedia` as globals and works where `matchMedia` is missing
  (jsdom has none; System then resolves to light). brief-board's tests stub those globals, so they keep working.
- `themeColor` accepts `#rrggbb` in either case; the boot script's meta update skips a page with no theme-color meta.
- Outside the OWN list, from brief 58's hand-off: `knip.config.js` gets the packages' entries,
  `scripts/conventions.json` names `packages/*/src` as web code, and `packages/.gitkeep` goes.
- The switch briefs name each repo's real theme e2e test (only Lantern has a `theme.spec.ts`; Gazette has no e2e, so
  its Acceptance is the unit tests and the built page), retarget the unit tests that read the script out of
  `index.html` to `themeBootScript`, and give Gazette and Lantern a `theme-options.ts` with no imports so the store and
  the plugin share one set of colours.
- The first e2e run in wicket failed before any test ran: Playwright 1.62.0 looked for a browser revision that is not
  installed. The rerun with `CHROME` set to the installed Playwright Chromium (the way wicket's rules say) passed.
- Wicket's `corpus/wiki/decisions-web.md` still says the boot script is in `web/index.html`; it was outside the OWN
  list and is left for wicket's next corpus pass.
