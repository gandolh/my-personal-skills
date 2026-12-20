# Task 75: theme 1.1.0 sets the color-scheme meta

**Depends on:** none. `theme` 1.0.0 (brief 59) is in the libraries repository.

**Builder:** sonnet. One option added to a small library, its tests, and one section of the base-ui skill's theme
reference.

**Before you start:** run `brief-board guide`.

## Context

Filed 2026-12-18 from [shared-libraries-2026-12-18.md](../../wiki/shared-libraries-2026-12-18.md) (row E). Two theme
stores are left that `theme` 1.0.0 almost covers, almanac's `web/src/layout/theme.ts` (93 lines) and satchel's
`web/src/settings/theme.ts` (76), each with an inline boot script in `web/index.html`. Both do what 1.0.0 does with
`themeColor` (satchel also with `carryOverBareKey`), and one thing more: the store and the boot script set
`<meta name="color-scheme">`'s `content` to `light dark` for System and to the choice otherwise. Both pages carry
`<meta name="color-scheme" content="light" />` in `<head>`. The base-ui skill's theme reference lists "a rewritten
`color-scheme` meta" among the forms version 1 doesn't cover.

## Decisions

All settled. None of them is open.

- **A new option, `colorSchemeMeta?: boolean`** (default `false`) on `ThemeOptions`. When true, the store and the boot
  script set the first `<meta name="color-scheme">`'s `content` to `light dark` while the choice is System and to
  the choice (`light` or `dark`) otherwise, with `setAttribute("content", ...)` as the theme-color meta is set
  (satchel's test fakes `document` with only that method); a page with no such meta is skipped without an error. A system change
  doesn't touch it (System's value doesn't depend on the system). Without the option the tag is never touched.
- **The store** sets it wherever it sets `data-theme` today: when it is created in a browser and on every `setTheme`.
  **The boot script** adds the same, in ES5, after `data-theme`, only when the option is on; the script for options
  without it is byte for byte what 1.0.0 writes.
- **`themeBoot`** passes the option through like the others; `theme-vite.js` still imports neither React nor the
  store.
- **Version 1.1.0**, a minor: nothing changes for a consumer that doesn't pass the option. The changelog entry says
  what the option does and how almanac and satchel switch: vendor, `createThemeStore` and `themeBoot` with
  `{ app, themeColor, colorSchemeMeta: true }` (satchel adds `carryOverBareKey: true`), the inline script out of
  `index.html`, the `color-scheme` and `theme-color` metas kept. The README's Options section and API block gain the
  option; the repository README's table says 1.1.0.
- **The skill follows.** In `skills/base-ui/references/theme.md`, section "The theme library": the version reads
  1.1.0; the `createThemeStore({ ... })` line gains `colorSchemeMeta?`; a bullet after the `themeColor` one says to
  pass `colorSchemeMeta: true` only if the page's `color-scheme` meta follows the switch; "a rewritten
  `color-scheme` meta" leaves the list of forms the library doesn't cover, and "version 1" there becomes "the
  library". The plugin's next minor version, the way `corpus/CLAUDE.md` says; base-ui is not a front-door skill, so
  no evals.
- **No consumer here.** Almanac 25 and satchel 21 switch, each in its own repo, after this brief.

## Files you OWN

- In the libraries repository: `packages/theme/` (`src/options.ts`, `src/store.ts`, `src/boot.ts`, their tests,
  `package.json`'s version, `README.md`, `CHANGELOG.md`), the README's table row.
- In my-personal-skills: `skills/base-ui/references/theme.md` (that one section), the plugin version
  (`.claude-plugin/plugin.json`, both places in `.claude-plugin/marketplace.json`), the version line in `README.md`,
  `docs/history.md`, this brief's outcome, `corpus/log.md`, `corpus/wiki/status.md` (one line), and row E of
  `corpus/wiki/shared-libraries-2026-12-18.md` if what shipped differs, and the links to this brief there and in
  `shared-libraries-2026-12-repo.md` (`todo/` becomes `done/` when it moves).

## Files you must NOT touch

- `packages/push/` if brief 74 has built it, `ward/`, `scripts/`, `test/` in the libraries repository.
- Every other repo: the six apps on `theme` 1.0.0 keep their copies; almanac and satchel switch in their own briefs.
- Every other skill, and the rest of `theme.md`.

## Steps

1. Add the option to `options.ts` (its doc comment says what it does), `store.ts` and `boot.ts`.
2. Tests: the store sets the meta when created and on each pick, for all three choices; a system change under System
   leaves it as `light dark`; without the option the meta keeps whatever it held; a page without the meta raises no
   error; the boot script, run with `new Function(script)()` as the existing boot tests do, leaves the same
   `data-theme`, theme-color meta and color-scheme meta as a fresh store for each stored state the existing parity
   test covers, with the option on and with it off; the script without the option equals 1.0.0's for the existing
   option sets.
3. Version, README, changelog, the repository README's row. `npm run check` in the libraries repository; commit
   there ("theme 1.1.0: the color-scheme meta follows the theme").
4. The skill section and the version bump; `node scripts/check-skills.mjs`; commit here with the version at the end
   of the message.
5. The outcome, the log entry and the status line; `bash corpus/lint.sh`; commit.

## Acceptance

- [ ] `npm run check` exits 0 in the libraries repository, with the tests in step 2; `packages/theme/package.json`
      says 1.1.0.
- [ ] With the option off, `themeBootScript` returns the same string as 1.0.0 for the existing test's option sets.
- [ ] `theme.md`'s "The theme library" section names 1.1.0 and `colorSchemeMeta`, and no longer lists the
      `color-scheme` meta as uncovered; the plugin version, the README line and `docs/history.md` agree;
      `node scripts/check-skills.mjs` exits 0.
- [ ] `bash corpus/lint.sh` exits 0 in my-personal-skills.

## Commits and end move

Commits go in each repo touched, in its own message style, each ending with the co-author line. Nothing is deployed:
the board ticket goes to `done` after the closeout commit.

## Owner steps

- Update the plugin to the new version.

## Owner decisions

- Asked 2026-12-18 (owner): "extract some more libs if possible", research and briefs first. Extending `theme` for the
  two stores left is this brief's technical call; no user sees a change.

## Outcome (2026-12-20)

Built as written: the library in the libraries repository (`2fc056b`, "theme 1.1.0: the color-scheme meta follows the
theme"), the skill here (`96a72d4`, v0.95.0), both on branches for the owner's review, from a cloud session on Node
26.15.0 where brief-board was not installed.

- **The option:** `colorSchemeMeta?: boolean` on `ThemeOptions` with its doc comment, `COLOR_SCHEME_META` beside the
  theme-color selector. The store sets the meta in `apply()`, so on creation and on every `setTheme`; a system change
  re-runs `apply()` only when `themeColor` is set, and the value stays `light dark`. The boot script adds two ES5
  lines after `data-theme`, only with the option.
- **1.0.0's script kept:** before touching `boot.ts`, a snapshot of `themeBootScript` for the four option sets 1.0.0's
  tests use was recorded from 1.0.0's code (`src/__snapshots__/boot.test.ts.snap`); it still matches.
- **Tests:** 142 in the theme package. The store sets the meta on creation for each
  saved choice and on each pick; it stays `light dark` under a system change, with and without `themeColor`; it is
  untouched without the option; a page without the meta raises nothing. The boot parity test now also runs with
  `colorSchemeMeta` alone and with every option, and compares the color-scheme meta too.
- **Docs:** version 1.1.0, the README's API block, Options bullet and boot-script paragraph, "Not covered by the
  library" without the meta, the changelog entry with the switch steps, the repository README's row. The skill's
  section names 1.1.0 and `colorSchemeMeta?`, has the bullet, and lists the meta no more; `node
  scripts/check-skills.mjs` and `check-version.mjs` pass.
- **Checks:** `npm run check` in libraries passed; `bash corpus/lint.sh` here. Almanac 25 and Satchel 21, built in
  the same session on 1.1.0, pass their gates and their theme e2e specs unchanged.

**Owner steps:** update the plugin to 0.95.0.
