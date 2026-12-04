# Task 58: the libraries repository skeleton

**Depends on:** none.

**Builder:** opus. A new repository with its build, vendor and versions scripts and their tests, the house-style
harness, Ward's compiled copy, and the README and agent rules.

**Before you start:** run `brief-board guide`.

## Context

Filed 2026-12-02 by task 54. The design is on
[shared-libraries-2026-12-repo.md](../../wiki/shared-libraries-2026-12-repo.md) and the survey behind it on
[shared-libraries-2026-12.md](../../wiki/shared-libraries-2026-12.md). The owner asked for one repository that holds
the estate's shared libraries as source and puts the compiled version into each repo that needs one, with a markdown
file linking the source, the way Ward's library travels today, and that holds Ward's compiled copy with a link to
Ward's source "so every library can be fetched from one place".

What to copy from, read before step 1:

- wzd_auth's `shared-library/scripts/build.mjs` (rollup, `@rollup/plugin-node-resolve`, TypeScript transpiled per
  file, `rollup-plugin-dts`, peers and `node:` external, any rollup warning fails the build) and
  `shared-library/scripts/vendor.mjs` (the vendored README, the refusal of a target holding other files) with its test.
- house-style's `bin/sync.mjs`: `projectsDir()` and `findCheckout()`, which find a checkout by name under
  `PROJECTS_DIR` or its default, the folder itself or one group folder down, and say so when there are none or two.
- The house-style skill's adoption steps (`skills/house-style/references/adoption.md`).

This brief builds no library and switches no consumer. Brief 59 builds the first library, `theme`.

## Decisions

All settled. None of them is open.

- **The repository is `libraries`**, created with `git init -b main` in the folder the controller names. Repo text
  never names a path: it names repositories, and scripts find checkouts by name. No remote, no push, no CI, no
  package registry. Creating a GitHub remote is an owner step.
- **No corpus yet.** Its briefs stay in my-personal-skills' corpus with board tickets until the owner asks for a corpus
  of its own. `CLAUDE.md` says so.
- **Root files:** `package.json` (`"name": "libraries"`, private, `"type": "module"`, `"engines": { "node": ">=24" }`,
  `"workspaces": ["packages/*"]`), `README.md`, `CLAUDE.md`, `LICENSE` (MIT, `Copyright (c) 2026 the libraries
  contributors`: no account name), `.gitignore` (`node_modules/`, `dist/`, `coverage/`), `scripts/`, `packages/` (with a
  `.gitkeep` until brief 59), `ward/`, `ward.md`.
- **Pins:** the build's devDependencies at the exact versions wzd_auth's `shared-library/package.json` pins
  (`rollup`, `@rollup/plugin-node-resolve`, `rollup-plugin-dts`, `typescript`), `vitest` and `@types/node` at the exact
  versions wicket pins, and the house-style harness's own at the versions its adoption reference gives.
- **Scripts:** `build` (`node scripts/build-library.mjs --all`), `test` (`vitest run`), `typecheck`, `lint`, `format`,
  `format:check`, `check` (the house-style one-pass runner, as wicket's `check`), `vendor`
  (`node scripts/vendor.mjs`), `versions` (`node scripts/versions.mjs`), `house-style:sync`.
- **The `library` field.** Each package's `package.json` carries the bundles and the README lines:

  ```json
  "library": {
    "entries": [
      { "entry": "src/index.ts", "out": "example", "describe": "Browser bundle: what it holds" },
      { "entry": "src/server.ts", "out": "example-server", "describe": "Server bundle: what it holds" }
    ],
    "provides": ["React 18 or newer"]
  }
  ```

  The first entry's `out` is the package's short name (`@libraries/<name>` gives `<name>`); a further entry's `out` is
  `<name>-<part>`. `provides` lists what the app must have; it may be empty.
- **`scripts/build-library.mjs`** exports `buildLibrary(packageDir)`: it reads the package's `package.json`, removes
  its `dist/`, and for each entry writes `dist/<out>.js` (ES module) and `dist/<out>.d.ts` with Ward's recipe. External:
  every `peerDependencies` name and anything under it (`react/jsx-runtime`), and every `node:` module. The banner is
  two comment lines: `<name> <version>, built from the libraries repository (packages/<name>/).` and `MIT licensed; see
  LICENSE beside this file. Do not edit a vendored copy: vendor a newer build over it.` It carries no URL and no account
  name. Any rollup warning fails the build (exit 1), as Ward's does. `--all` builds every folder in `packages/`;
  `node scripts/build-library.mjs <name>` builds one.
- **`scripts/vendor.mjs`**: `npm run vendor -- <library> <consumer>[/<folder>]`.
  - `<consumer>` is a checkout name found by house-style's rule (copy `projectsDir()` and `findCheckout()` and make the
    name a parameter); `<folder>` is a path inside it that must exist (`wicket/web`).
  - The target is `<checkout>/<folder>/vendor/<library>/`, created if missing. A target that holds any file outside
    the copy's file list is refused with the list of strays, as Ward's script does.
  - A package library is built, then the target gets each `<out>.js` and `<out>.d.ts`, the root `LICENSE`, and a
    `README.md` generated by an exported `vendorReadme(manifest)` in the shape the design page gives: the heading
    `# <name> <version> (vendored)`, the version, the source (the `libraries` repository, folder `packages/<name>/`),
    the upgrade notes (`packages/<name>/CHANGELOG.md`), the vendor command, the file table from the `describe` lines,
    the `provides` line (left out when the list is empty), and the closing line.
  - `ward` is the one library that is not a package: its six files are copied from `ward/` as they are, Ward's own
    README included.
  - It prints each file written and commits nothing anywhere.
- **`scripts/versions.mjs`**: `npm run versions [-- <library>]` walks every checkout under `PROJECTS_DIR` (a folder
  holding `.git`, directly or one group folder down), looks at most four levels deep for `vendor/<x>/README.md`, skips
  `node_modules`, `dist` and dot folders, and prints `<checkout>/<path to the copy>: <name> <version>` for each README
  whose first line is `# <name> <version> (vendored)`, sorted. The filter matches the folder name `<x>`, not the
  heading's name: Ward's copies sit in `vendor/ward/` but their heading reads `ward-auth`. It writes nothing.
- **Ward's copy:** run wzd_auth's own vendor script once, from the wzd_auth checkout's root:
  `npm run vendor -w @ward/shared-library -- <the libraries checkout>/ward`. It rebuilds wzd_auth's git-ignored
  `shared-library/dist/` and writes the six files, its README naming 1.2.0. This is the only command the brief runs
  in wzd_auth; `git status --short` there must stay empty. If wzd_auth's `node_modules` is missing, stop and report it
  rather than install there.
- **`ward.md`** (beside `ward/`, since Ward's script refuses a folder holding other files) says: `ward/` is Ward's
  compiled copy, version 1.2.0; the source is the `ward-auth` repository (the wzd_auth checkout), folder
  `shared-library/`, and it is edited only there; the upgrade notes are `shared-library/CHANGELOG.md`; refresh `ward/`
  by running the command above in wzd_auth, then commit it here; consumers get it with
  `npm run vendor -- ward <consumer>/<folder>`, or from wzd_auth directly as before.
- **`README.md`**: one paragraph on what the repository is; a table of the libraries (name, version, what it does,
  link to its README; Ward's row links `ward.md`); "Vendoring a library" (the command, where the copy lands, that the
  consumer commits it); "Upgrading a consumer" (the design page's three steps); "Adding a library" (a workspace under
  `packages/` with `package.json` and its `library` field, `CHANGELOG.md`, `README.md` with the contract, tests); the
  rules in short. No machine paths, no domain, no account names.
- **`CLAUDE.md`** for agents: source is edited here and only here, a vendored copy is never edited anywhere; Ward is
  edited only in wzd_auth; one workspace per library, each with its version, `CHANGELOG.md` and contract README; a
  version bump and a changelog entry with every change a consumer sees (a major when a consumer must change code);
  server and browser code ship as separate bundles; a React library follows the base-ui skill and ships no class
  strings until a spike shows consumers' Tailwind builds see them; no remote, push, CI or registry; English, no
  comments (house-style rule 24); its briefs live in my-personal-skills' corpus and run brief-board from there.
- **The harness:** adopt house-style the way its skill's adoption reference says, at the newest `house-style-v*` tag
  in my-personal-skills, with `npm run check` as the gate.

## Files you OWN

- Everything in the new `libraries` repository.
- In my-personal-skills: this brief's outcome, `corpus/log.md`, `corpus/wiki/status.md` (one line), and the design
  page if what was built differs from it.

## Files you must NOT touch

- Any file in wzd_auth (the one vendor command above writes only its ignored `dist/`), and every consumer repo.
- house-style and the skills.

## Steps

1. Create the repository and its root files; install the pinned devDependencies; adopt the house-style harness in its
   own commit.
2. Write `scripts/build-library.mjs` with a fixture package under `test/fixtures/packages/example/` (outside the
   workspaces): a browser entry that imports React and a server entry that imports `node:path`. Test that both bundles
   and `.d.ts` files are written, that React and `node:path` stay imports, that the banner has no URL, and that a
   warning fails the build.
3. Write `scripts/vendor.mjs` with its tests against a temporary `PROJECTS_DIR` holding one checkout at the top and
   one in a group folder: the files and the README text, the refusal of strays, a missing folder, no checkout and two
   checkouts of one name, and the `ward` copy.
4. Write `scripts/versions.mjs` with a test over the same kind of temporary tree.
5. Run Ward's vendor script into `ward/` as decided, check `git status` in wzd_auth is empty, write `ward.md`, and
   commit the copy.
6. Write `README.md` and `CLAUDE.md`. Run `npm run versions -- ward` against the real checkouts and paste its output
   into the outcome note.

## Acceptance

- [ ] `npm run check` exits 0 in the libraries repository, the tests above included.
- [ ] `ward/` holds exactly Ward's six files, its README names 1.2.0, `ward.md` sits beside it, and wzd_auth's
      `git status --short` is empty after the run.
- [ ] `npm run vendor -- ward <a scratch checkout>` and the fixture package's vendor test write the copy with the README
      shape above; a stray file in the target is refused.
- [ ] `npm run versions -- ward` lists the estate's Ward copies with their versions.
- [ ] `grep -rnE "/home/|github\.com|\.ro\b" --exclude-dir=node_modules --exclude-dir=.git --exclude=package-lock.json .`
      in the libraries repository finds only Ward's own banner inside `ward/`; the only home-relative path is the
      finder's default projects folder, copied from house-style's sync.
- [ ] `bash corpus/lint.sh` exits 0 in my-personal-skills.

## Owner steps

- Create a GitHub repository for `libraries` if you want a remote, then add it as `origin`.

## Owner decisions

- Asked 2026-12-02 (owner): "We will gather them in a single repository and put the compilled version into the repos
  they need with a md file linking their source"; earlier the same day: "a libraries repo where we put raw-source of
  the new ones and compilled + link for ward source code". The name, the no-remote start, the workspace layout, the
  vendor and versions scripts, the README shape and the no-corpus start are task 54's calls.

## Outcome (2026-12-04)

Built in the new local `libraries` repository, created with `git init -b main` beside wzd_auth, wicket and
my-personal-skills. No remote, nothing pushed; a plain `git commit` there already uses the other repos' author, so no
local identity was set. Nine commits on its `main`: the root files with every pin, the house-style 1.6.0 harness, the
build, the vendor script, the versions script, Ward's copy with `ward.md`, the README and `CLAUDE.md`, then a fix that
fails the build on a warning rollup gives only while writing (an empty bundle) and `CLAUDE.md`'s rule 24 line.
`npm run check` exits 0 with 24 tests. Ward's own vendor script wrote `ward/` (1.2.0) and left wzd_auth's
`git status --short` empty. The acceptance grep finds only Ward's banner inside `ward/`; Ward's `LICENSE` and
house-style's copy name the owner's account, as they do in every repo that vendors them.

Where the build differs from the decisions above:

- `vendorReadme(manifest, consumer)` takes the consumer as typed, so the copy's "Vendored with" line is the exact
  command that refreshes it (`npm run vendor -- theme wicket/web`). `manifest` is what `readLibrary()` returns.
- `projectsDir()`, `findCheckout(name, root)` and `listCheckouts(root)` live in `scripts/checkouts.mjs`, which the
  vendor and versions scripts share. The copied `catch` comment became an `existsSync` guard (rule 24).
- A warning fails the build before anything is written; one that comes while writing removes `dist/`.
- An import that is neither a peer nor `node:` is bundled when node-resolve finds it, as in Ward's recipe.
- `ward`'s file list is read from `ward/` rather than fixed at six names. The build transpiles `.ts` only, as Ward's.
- "Four levels deep" means the `vendor` folder sits at most four folders below the checkout (`a/b/c/vendor`).
- From the adoption reference, beyond the brief's script list: `check:conventions`, `check:fast` and
  `scripts/conventions.json` (no roots while `packages/` is empty). Adoption steps 1 (measure) and 4 (reformat) had
  nothing to act on in a new repository. `npm install` reported 8 moderate advisories, all in the lint tools at
  house-style's pins.

`npm run versions -- ward` on 2026-12-04:

```
almanac/server/vendor/ward: ward-auth 1.1.0
almanac/web/vendor/ward: ward-auth 1.1.0
atrium/apps/api/vendor/ward: ward-auth 1.1.0
atrium/apps/web/vendor/ward: ward-auth 1.1.0
brief-board/server/vendor/ward: ward-auth 1.1.0
brief-board/web/vendor/ward: ward-auth 1.1.0
comercial-website/backend/app/vendor/ward: ward-auth 0.4.0
gatehouse/server/vendor/ward: ward-auth 1.2.0
gazette/server/vendor/ward: ward-auth 1.1.0
gazette/web/vendor/ward: ward-auth 1.1.0
lantern/server/vendor/ward: ward-auth 1.1.0
lantern/web/vendor/ward: ward-auth 1.1.0
newspapper/api/vendor/ward: ward-auth 1.1.0
newspapper/ui/vendor/ward: ward-auth 1.1.0
public-resource-map/backend/vendor/ward: ward-auth 1.1.0
public-resource-map/ui/vendor/ward: ward-auth 1.1.0
ro-housing/api/vendor/ward: ward-auth 1.1.0
ro-housing/web/vendor/ward: ward-auth 1.1.0
satchel/server/vendor/ward: ward-auth 1.1.0
satchel/web/vendor/ward: ward-auth 1.1.0
shelfmark/server/vendor/ward: ward-auth 1.1.0
shelfmark/web/vendor/ward: ward-auth 1.1.0
sports-app/client/vendor/ward: ward-auth 1.1.0
sports-app/server/vendor/ward: ward-auth 1.1.0
wicket/server/vendor/ward: ward-auth 1.1.0
wicket/web/vendor/ward: ward-auth 1.1.0
```

For brief 59, none of it tried here, since `packages/` held no library:

- The root `tsconfig.json` already typechecks `packages/*/src` (ES2023 and DOM, Node's types, no `jsx`). The package's
  own `tsconfig.json`, extending `../../tsconfig.base.json`, feeds the declaration build, which fails on any type
  error. The fixture's `test/fixtures/packages/example/tsconfig.json` is a self-contained model.
- `vitest.config.ts` includes `packages/*/src/**/*.test.{ts,tsx}` and sets no environment: jsdom needs its pin and a
  `@vitest-environment jsdom` pragma per file (rule 24 keeps tool pragmas) or a config change.
- knip has entries for the root workspace only; add `"packages/*": { entry: ["src/*.ts"] }` to `knip.config.js`, or
  `src/vite.ts` reports as an unused file.
- Set `"web": ["packages/*/src"]` in `scripts/conventions.json` once the folder exists. check-base-ui's rule 14 then
  reads the library: the bare `theme` read must sit in a function or constant whose name contains `legacy`, or carry
  an exception. ESLint already treats `packages/*/src` as web code (the hooks rules).
- `npm run <script> --workspaces` works once the first workspace exists; npm refuses it with none.
- `npm run vendor -- theme wicket/web`, from the libraries checkout, writes `web/vendor/theme/` (`theme.js`,
  `theme.d.ts`, `theme-vite.js`, `theme-vite.d.ts`, `LICENSE`, `README.md`). `provides` becomes one line joined with
  `; `. Add the theme's row to the README table.
