# Adopting the house-style harness

The steps, then each with its commands and the traps the repo briefs of
2026-11-10 found. Each repo's own harness brief holds its measured counts; read
it first. Work on `main`, one commit per step of the adoption,
with the typecheck, tests, lint and build green after each.

## The steps

1. **Measure.** Run the house configs on a scratch copy and record the counts.
   A rule with more than about 20 real findings, or mostly false ones, goes to
   the owner with its counts before it is turned on. Don't loosen it quietly.
   Put the knip preset's config in before the first measurement.
2. **Vendor.** `npm run house-style:sync -- house-style-v<version>`, with the
   newest version in house-style's `CHANGELOG.md`, copies the
   library's `house-style/` folder at that tag into `vendor/house-style/`
   (the first time, before the copy exists, run the library checkout's
   `house-style/bin/sync.mjs house-style-v<version>` from the repo root, or from
   the app's folder in a multi-project repo: the copy goes to the nearest
   `package.json`). Pin the
   devDependencies the house-style README lists; the sync reports any pin that
   differs.
3. **Prettier.** Add the config, `.prettierignore`, `format` and
   `format:check`, and commit that alone.
4. **The reformat.** `npm run format`, committed alone as
   `style: format with Prettier`. Its acceptance is the esbuild bundle compare:
   bundle every file before and after (CSS through esbuild's `css` loader,
   JSON and YAML compared parsed), and list and explain each difference. The expected
   one is JSX text Prettier splits with `{" "}`, which renders the same.
   Then put the commit's full hash in `.git-blame-ignore-revs`, in its own
   commit. `git config blame.ignoreRevsFile .git-blame-ignore-revs` is an
   owner step.
5. **tsconfig.** Extend the vendored base and fix what the new flags find.
6. **ESLint.** Extend the vendored config with the repo's roots, then fix each
   finding or list it in the outcome note with its reason.
7. **The gate.** Add `check`, `check:fast`, `check:conventions`,
   `house-style:sync`, and `test:clean` or `pretest` where needed. Time
   `check:fast` warm with one changed file, and `check` in full. The
   dependency-cruiser preset and `check:conventions` land in one commit: knip
   reports dependency-cruiser as unused until a script runs it.
8. **The Claude Code layer.** The root `CLAUDE.md`, the two rules files, the
   `.gitignore` line.

## 1. Measure

Measure on a scratch copy (`git clone --local`), never in the checkout.

- **Prettier churn** at 120: run `prettier --write` with the vendored config,
  then `git diff --shortstat`. Report the old lines changed and the files.
- **Rule counts:** `npx eslint -f json .` with the house config, counted per
  rule, split into source and tests.
- **tsc counts** for each new flag, one at a time. Delete every
  `*.tsbuildinfo` and `dist/` first: a stale build info hides the errors.
- **The threshold.** A rule with more than about 20 real findings, or mostly
  false ones, goes to the owner with its counts before it is turned on. Never
  loosen it quietly. The answers so far are on the library's
  [house-style.md](../../../corpus/wiki/house-style.md).

## 2. Vendor

- From the repo root: `npm run house-style:sync -- house-style-v1.2.0`. The
  script finds the `my-personal-skills` checkout by name (in the projects
  folder `$PROJECTS_DIR` names, directly or one group folder down) and copies
  its `house-style/` folder from git objects at that ref into the folder of
  the nearest `package.json` at or above where it runs (never above the git
  toplevel), replacing the copy wholesale and writing the header. An app in a
  subfolder of a multi-project repo runs it from its own folder and takes the
  copy there. The first time, `vendor/house-style/bin/sync.mjs` doesn't exist
  yet, so run the library checkout's `house-style/bin/sync.mjs
  house-style-v1.2.0` once from that folder.
- Add `"house-style:sync": "node vendor/house-style/bin/sync.mjs"`.
  `npm run house-style:sync -- --check` writes nothing and exits 1 when the
  copy no longer matches the commit in its header; `-- <ref> --check`
  compares with another ref. A usage error exits 2.
- Pin, exactly, the devDependencies the house-style README lists. Every sync
  and `--check` lists each pin that differs, in the target `package.json`, a
  workspace or (without workspaces) a first-level subfolder's `package.json`,
  without changing anything or the exit code. The sync reports a missing
  `save-exact=true` in `.npmrc`; it doesn't write it, so add the line by hand.
  At 1.9.0 the list (ESLint and `typescript-eslint` moved in 1.9.0) is:

  | Package | Version |
  |---|---|
  | `@eslint/js` | `10.0.1` |
  | `@vitest/eslint-plugin` | `1.6.28` |
  | `dependency-cruiser` | `18.7.2` |
  | `eslint` | `10.17.0` |
  | `eslint-plugin-better-tailwindcss` | `4.10.0` |
  | `eslint-plugin-import-x` | `4.18.1` |
  | `eslint-plugin-n` | `18.5.0` |
  | `eslint-plugin-react-hooks` | `7.1.1` |
  | `knip` | `6.44.2` |
  | `prettier` | `3.9.10` |
  | `typescript` | `6.0.3` |
  | `typescript-eslint` | `8.75.0` |

  The ESLint config imports every plugin, so a repo without React or Tailwind
  pins them too, and dependency-cruiser, which `check:conventions` runs.
- **Install scripts (house-style 1.7.0).** Add `strict-allow-scripts=true` to
  `.npmrc`. With it, npm 11.19.1 fails `npm ci` with `ESTRICTALLOWSCRIPTS` on
  any dependency with an install script that `allowScripts` in the root
  `package.json` doesn't name, and skips the scripts of the ones it names
  `false`. The repo's own `prepare`, `pretest` and root `postinstall` still
  run. Don't use `ignore-scripts=true` instead: it also drops every `pre` and
  `post` script of `npm run`, and 13 estate repos build before their tests in
  a `pretest`. npm reads `.npmrc` from the folder of the nearest
  `package.json` only, so a project in a subfolder with its own
  `package-lock.json` gets its own `.npmrc` line and its own `allowScripts`.
  Done when `npm config get strict-allow-scripts` prints `true` in each folder
  that holds a `package-lock.json`, and `npm ci` and `npm run check` pass there:
  1. `npm ci --ignore-scripts`, then `npm install-scripts ls`. It prints the
     packages with an install script not yet approved or denied, and exits 0
     whether it lists any or not.
  2. `npm install-scripts approve <name>` for each package below that needs
     its script, then `npm install-scripts deny --all` for the rest. Both
     write the root `package.json`, and neither asks anything.
  3. `npm ci`, then `npm run check`. Commit `.npmrc` and `package.json` together.

  | Needs its script on Linux | Why |
  |---|---|
  | `better-sqlite3` 11.x and 12.x | downloads or compiles its native binding (13.x ships prebuilds: deny it) |
  | `node-pty` 1.1.0 | ships no Linux prebuild, so it compiles with node-gyp |
  | `electron` | downloads the Electron binary |

  The rest of the estate's packages work with the script denied. `esbuild`,
  `@swc/core`, `unrs-resolver` and `@parcel/watcher` take their binary from an
  optional dependency. `bcrypt`, `argon2` and `bufferutil` ship prebuilds.
  `core-js`, `es5-ext`, `tesseract.js` and `protobufjs` only print a message.
  `onnxruntime-node` downloads only its CUDA and TensorRT providers, and `ssh2` and
  `cpu-features` build optional speed-ups. `vue-demi` switches its build for
  Vue 2 (the shipped one is Vue 3). `@mercuryworkshop/scramjet` runs `npx
  only-allow pnpm`. `fsevents` is macOS-only and never listed on Linux. A
  package not named here gets the same question: does it work after
  `npm ci --ignore-scripts`? Approvals are pinned (`better-sqlite3@12.11.1`),
  so a bump fails the next `npm ci` with `ESTRICTALLOWSCRIPTS`. Install the new
  version with `--ignore-scripts`, run `npm install-scripts approve <name>`
  (it reads the installed tree and rewrites the pin), then `npm ci`. A
  Dockerfile that runs `npm ci` copies `.npmrc` before it, or the image skips
  the strict check.
- **What the sync can't see.** `sync --check` doesn't read a hand-kept base
  tsconfig (below), so the CHANGELOG names every base-flag change: read it on
  each move. The sync lists a `^` range in a workspace's `package.json` but
  can't fix it: the adopter edits that by hand.
- **Node.** The tools want `^22.13.0 || ^24.0.0 || >=26.0.0`: ESLint 10 skips
  Node 23 and dependency-cruiser 18 skips 25. The sync alone runs on 22.6.
- **TypeScript first.** `erasableSyntaxOnly` needs TypeScript 5.8, and
  `@vitest/eslint-plugin` 1.6.28 wants TypeScript 6 as an optional peer, so
  npm refuses it on 5.x. Bump to the house's TypeScript before anything else.
  TypeScript 6 stops auto-including `@types/*`: a package that uses Node
  globals needs `"types": ["node"]`.
- **The image's size.** Where a Docker image keeps devDependencies, the pins
  grow it (just-a-bot's `node_modules` went from 87 to 197 MB). Install with
  `npm ci --omit=dev` in the image's runtime stage.
- **The Docker image.** The copy needs no git in the build. But a Dockerfile
  that copies only some files before `tsc` must also copy
  `vendor/house-style/tsconfig.base.json` once the repo's base extends it
  (one more `COPY` line), or keep the flags in the repo's own base. A repo
  keeps its own base file, not `extends`, in three cases: its Dockerfile copies
  only that file (extending the vendored one breaks the image build), it
  can't take `noUncheckedIndexedAccess` yet, which the house base turns on, or
  it is a Bundler or extensionless repo (the house base is `NodeNext`, which
  wants real suffixes on relative imports). Its flags are then a hand-kept
  copy that `sync --check` can't see.
- **Two projects in one repo** (an `api/` and a `web/`, one copy). The tool
  pins go in the `package.json` of the folder that holds
  `vendor/house-style/`, because the vendored ESLint config resolves its
  plugins from where it sits. A project inside that folder with its own
  `package.json` whose scripts call the tools needs knip's `ignoreBinaries`
  (`eslint`, `prettier`, `knip`, whichever it calls) for the ones that come
  from the parent; with no such script knip says to remove them. Its own knip
  config spreads the preset, which keeps the `**/vendor/**` ignore. The sync scans subfolder
  `package.json` files for pin drift, so a stale pin there is listed too.
- A Docusaurus workspace stays out of the harness: it breaks the exact-pin
  rule (`^` ranges, `~` TypeScript) and has its own build. Three repos hit
  knip reporting it, so it goes in `ignoreWorkspaces` (a folder or a glob):

  ```js
  export default { ...preset, ignoreWorkspaces: ["docs", "sites/*/docs-site"] };
  ```

## 3. Prettier

- `prettier.config.mjs` in a root without `"type": "module"` (`.js` in one
  with it). The `.js` form in a typeless root warns
  `MODULE_TYPELESS_PACKAGE_JSON` on every run:

  ```js
  import config from "./vendor/house-style/prettier.config.js";
  export default config;
  ```

  The formatter hook walks up from the saved file to the nearest Prettier
  config, which may be the root's, and runs Prettier from that folder, so a
  project below the root without a config of its own is formatted by the
  root's.

- `.prettierignore`: `*.md`, `vendor/house-style/` and other vendored copies,
  `.claude/settings.local.json` (Prettier honours the repo's `.gitignore` but not
  a global excludes file such as `core.excludesFile`, so a file ignored only
  there is still checked), lockfiles, `dist/`, `coverage/`, generated files, frozen test fixtures,
  generated meta JSON, any stylesheet still in `layer(legacy)`, AssemblyScript
  sources (Prettier can't parse their decorators), sources a hash test checks
  against committed binaries, and Docusaurus workspaces. Anchor root folders
  (`/data/`, `/uploads/`, `/output/`): an unanchored `uploads/` also hides
  `src/uploads/`.
- Prettier may be undeclared, present only as a hoisted transitive dependency
  behind a `format` script. Declare it and pin it.
- `format` is `prettier --write .`, `format:check` is
  `prettier --check . --cache --cache-location node_modules/.cache/prettier-check/.prettier-cache`.
  Commit the config and the scripts alone.

## 4. The reformat

- `npm run format`, committed alone as `style: format with Prettier`. Run
  `format` until `format:check` passes: Prettier 3.9.10 sometimes needs a
  second pass on a file.
- Prettier churns code already in house style: it lowercases hex literals and
  drops trailing zeros (`0xA11CE0` to `0xa11ce0`, `0.40` to `0.4`), and
  rewraps hand-wrapped lines. Two thirds of game-engine's files change though
  it already used double quotes and semicolons.
- The outliers move to double quotes and semicolons in this same commit:
  Newspapper, ro-housing, sports-app, imbatranim-apps, just-a-bot, Churchix,
  the todo app and imbatranimOS's web packages.
- **Acceptance: the bundle compare.** Bundle every file with esbuild before
  and after the reformat and compare the output; Vite repos already have
  esbuild. CSS goes through esbuild's `css` loader, and JSON and YAML are
  compared parsed, not as text (Prettier reorders nothing but rewraps and
  requotes them). `git diff -w` is no substitute: rewrapped lines show up under it.
  List every difference with its reason (4 of 1,476 in game-engine: two
  generated glyph files, a docs component and a test). The expected one is JSX
  text that Prettier splits with `{" "}`, which renders the same.

  ```js
  // node minify-all.mjs <out-dir>, before and after; then diff -r the two
  import { transformSync } from "esbuild";
  import { execFileSync } from "node:child_process";
  import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
  import { dirname, join } from "node:path";
  const files = execFileSync("git", ["ls-files", "*.ts", "*.tsx", "*.js", "*.jsx", "*.mjs"], { encoding: "utf8" });
  for (const file of files.split("\n").filter(Boolean)) {
    const loader = /\.tsx$/.test(file) ? "tsx" : /\.ts$/.test(file) ? "ts" : "jsx";
    const out = join(process.argv[2], file);
    mkdirSync(dirname(out), { recursive: true });
    try { writeFileSync(out, transformSync(readFileSync(file, "utf8"), { loader, minify: true }).code); }
    catch (e) { writeFileSync(out, `unparseable: ${e.message}`); }
  }
  ```

- Put the commit's full hash in `.git-blame-ignore-revs`, in its own commit.
  `git config blame.ignoreRevsFile .git-blame-ignore-revs` is an owner step.

## 5. tsconfig

- The repo's base extends the copy: `"extends": "./vendor/house-style/tsconfig.base.json"`,
  and every package extends the repo's base. An orphan base nothing extends
  (imbatranimOS has one, beside four unrelated bases) is merged into one.
- **Parameter properties become declared fields**, assigned in the
  constructor, keeping `readonly` and `private` (Satchel 10, game-engine 168).
  Where key order can matter (`JSON.stringify`, `Object.keys`), put the new
  fields at the **top** of the class, in parameter order, before the
  initialised fields. At ES2022 TypeScript and esbuild emit a parameter
  property's field before every initialised field, so that keeps each
  instance's key order. Checked with both:

  ```ts
  class A {
    x = 1;
    constructor(readonly a: number, private b: string) {}
  }
  // emitted by tsc and esbuild at ES2022: field a, field b, field x = 1
  // (instance keys: a, b, x), so the declared-field form is
  class A {
    readonly a: number;
    private b: string;
    x = 1;
    constructor(a: number, b: string) {
      this.a = a;
      this.b = b;
    }
  }
  ```
- **Don't delete a call with a side effect.** An "unused"
  `const x = rng.next()` shifts every later random draw: keep the call as a
  bare statement.
- Node's type stripping and tsx need the real `.ts` suffix, so a repo whose
  relative imports carry `.ts` (sports-app, imbatranim-apps, just-a-bot,
  ro-housing) keeps them, with `allowImportingTsExtensions`.
- A missing `strict` is added (comercial-website's frontend: 0 errors).
- Where `noUncheckedIndexedAccess` is off, it stays off, and a corpus todo
  says what turns it on later and records its count. With it off,
  `no-unnecessary-type-assertion` flags every `!` on an indexed read (608 in
  atrium), and its autofix strips them, so the brief that turns the flag on
  would have to put them back. So the repo turns
  `@typescript-eslint/no-unnecessary-type-assertion` off in its own block
  until the flag lands.
- **tsx repos** land the `consistent-type-imports` fix (`import type`) with
  or before `verbatimModuleSyntax`: once the flag is on, tsx stops dropping an
  import that only carries a type, and the run fails at load.
- `exactOptionalPropertyTypes` is an opt-in flag, not in the house base. A
  repo turns it on when its count is 0. Count it per project, with each
  project's stale `*.tsbuildinfo` deleted first:

  ```sh
  npx tsc -p web/tsconfig.json --noEmit --exactOptionalPropertyTypes | grep -c "error TS"
  ```

  Run it for every tsconfig that compiles source (`grep -c` prints 0 when
  there is none). A Vite solution `tsconfig.json` (`files: []` plus
  references) needs each referenced project named.
- **NestJS carve-out.** imbatranimOS's backend needs parameter properties and
  `emitDecoratorMetadata`, so it turns `erasableSyntaxOnly` off and is exempt
  from the parameter-property rule.
- `e2e/` usually sits outside every tsconfig, so typed lint can't parse it:
  give it a tsconfig, or list it in `houseStyle()`'s `untyped`. Tool configs
  (`playwright.config.ts`, `vitest.config.ts`) and JavaScript files need
  nothing: the house config lints them without type information.

## 6. ESLint

```js
import { houseStyle } from "./vendor/house-style/eslint.config.js";

export default houseStyle({
  root: import.meta.dirname,
  web: "web/src",
  server: "server/src",
  scripts: ["scripts"],
  tests: ["**/*.test.{ts,tsx}"],
  playwright: ["web/e2e/**"],
  defaultExports: ["web/src/routes/**"],
  console: ["server/src/seed.ts"],
  env: ["server/src/config/env.ts"],
  assertFunctionNames: ["expect", "expectTypeOf", "expectError"],
  tailwind: { css: "web/src/index.css", order: false },
});
```

The import is the named `houseStyle`. The copy's default export is a config
that ignores everything: ESLint 10 loads the nearest `eslint.config.js` for
each file it lints, and for the copy's own files that is the vendored one, so
a function there would crash ESLint on them.

Every key is optional; a repo without `web` gets no React or Tailwind rules.
An unknown key is an error, so a typo can't switch a rule off. Folders are
paths from the repo root; the rest are globs.

| Option | Default | What it does |
|---|---|---|
| `root` | the working directory | The repo root, for typed lint and the Tailwind entry |
| `web` | none | React folders: the hooks rules, and the Tailwind rules when `tailwind` is set |
| `server` | none | Node folders; no rule is scoped to them yet |
| `scripts` | `["scripts"]` | Script folders, where `console` and `process.env` are allowed. Folder paths or folder globs (`games/*/scripts`), not file globs |
| `tests` | `**/*.test.{ts,tsx,mts,cts,js,jsx,mjs,cjs}`, and the same for `.spec` | The files the vitest rules apply to. Write the globs with extensions (`**/*.test.{ts,tsx}`): `**/*.test.*` also matches `tsconfig.test.json`, which ESLint then parses as JavaScript |
| `playwright` | `[]` | Globs of Playwright specs: they get the test relaxations (`!` as a warning, `process.env` and `console` allowed), and the vitest block ignores them |
| `defaultExports` | none | Where a framework or a runtime contract reads `default`, beyond `*.config.*` and `*.d.ts` |
| `console` | none | App files allowed to print (a CLI entry, a module that logs before the logger exists); their env reads are still errors |
| `env` | `["**/config.ts"]` | Where `n/no-process-env` is off: the repo's env reader, and a CLI entry that hands its environment to child commands |
| `assertFunctionNames` | `["expect", "expectTypeOf"]` | What `vitest/expect-expect` counts as an assertion; a repo adds its helpers |
| `tailwind` | none | `{ css, order }`: the CSS entry, and the class order once the repo has migrated |
| `vitest` | `true` | `false` for a repo on `node:test` (atrium) |
| `typed` | `projectService` | `{ allowDefaultProject }`, or `{ project }` for a tsconfig `projectService` can't find (a `tsconfig.test.json` beside a `tsconfig.json` that excludes the tests: list both) |
| `untyped` | none | TypeScript globs no tsconfig covers, linted without types |
| `ignores` | vendor, dist, coverage | More folders ESLint skips |

Repo-specific rules go after the house config (Postern's
`no-restricted-imports` for its `jmap` boundary), and so does a rule a repo
starts as a warning; a corpus todo says what turns it back (the config carries
no comment, rule 24).

**Two widths of a test file.** The test relaxations reach everything the
checkers count as a test or a test helper (`*.test.*`, `*.spec.*`, jest's
`*-spec.*`, and any file under `test`, `tests`, `__tests__`, `testing` or
`e2e`) plus `tests` and `playwright`. The vitest block applies to `tests`
alone, minus `playwright`, because a helper in a test folder isn't a test file
and a Playwright spec isn't a vitest file. A repo whose jest specs sit in
`apps/backend/test/` needs no `tests` entry for the relaxations, and an entry
would also put the vitest rules on them: a choice, not a retirement.

Three options, three exemptions:

- `scripts` is for folders of scripts run by hand (docs capture helpers, say):
  they print and read the environment.
- `console` is for app files allowed to print: a CLI entry, or a module that
  logs before the logger exists. Their env reads are still errors.
- `env` moves the env exemption to the repo's reader: a repo whose reader is
  `config/env.ts` passes `env: ["server/src/config/env.ts"]` instead of
  writing its own block. `check-structure`'s rule 3 counts `process.env`
  reads even where ESLint lowers them, so a harness brief that lowers one
  states both.

A repo's own later block that turns `n/no-process-env` back on (a warning
for a folder, say) must list the env reader under `ignores`, or it undoes the
`env` option (checked: without the `ignores`, the reader warns):

```js
{
  name: "app/process-env-warns",
  files: ["server/src/**/*.ts"],
  ignores: ["server/src/config/env.ts"],
  rules: { "n/no-process-env": "warn" },
},
```

The `env` list and `conventions.json`'s `env` key mirror each
other: keep them the same. The key takes `*` and `**` only, and a plain path
covers what is under it, so a list with braces doesn't copy over verbatim.

Typed lint goes through `projectService`, the default, and the one that works
with a Vite solution `tsconfig.json` (`files: []` plus references):
`project: true` fails there. List tsconfigs under `typed.project` only when
tests sit in a tsconfig `projectService` can't find (`tsconfig.tests.json`);
Astro needs `project: true` too.

Traps the repo briefs hit:

- A repo's own `no-restricted-syntax` block **replaces** the house's for the
  files it matches (sports-app). Spread the copy's exported `restrictedSyntax`
  (the `TSEnumDeclaration` selector) into it first.
- `no-warning-comments` needs `location: "start"`, or the word "todo" in prose
  is a finding (17 in game-engine, where a todo is a spec; the Todo app's name
  in imbatranimOS).
- `vitest/valid-expect` needs `maxArgs: 2` for `expect(value, "why")`.
  Helpers that assert (`expectError`, `expectUnauthorized`, `expectPoint`) go
  in the `assertFunctionNames` option from the start, which keeps `expect` and
  `expectTypeOf` in its default. A supertest chain asserts through
  `.expect(...)` on a request, so imbatranimOS lists the glob `"**.expect"`
  (`assertFunctionNames: ["expect", "expectTypeOf", "**.expect"]`). An
  assertion helper is a plain function, not a class method:
  `vitest/no-standalone-expect` flags an `expect` in a method (it counts
  `beforeAll`, `beforeEach`, `afterAll` and `afterEach` as test blocks, so
  hooks, plain functions and arrow helpers are fine). After syncing 1.2.0,
  delete each `// eslint-disable-next-line vitest/no-standalone-expect` ESLint
  reports as unused.
- `vitest/no-disabled-tests` warns on `skipIf`-style guards, and that is
  expected. `vitest/valid-title` flags a variable title; a template literal
  clears it.
- `vitest/no-conditional-expect` is off: the house asserts on a thrown error
  inside its `catch` (game-engine 90, Newspapper 13 of 14, ward-auth 10).
- `n/no-process-env` is off in tests, tool configs (`*.config.*`), the
  `scripts` folders and the `env` files (`**/config.ts` by default). App code
  reads the environment only there, and that includes the `console` globs:
  they list files allowed to print (Wicket's `server/src/index.ts` logs before
  its logger exists), which says nothing about reading the environment.
- `consistent-type-imports` needs `disallowTypeAnnotations: false` for
  `typeof import("./X")` lazy-chunk types. Beside it,
  `no-import-type-side-effects` is on: with `verbatimModuleSyntax`,
  `import { type X } from "./a.js"` still emits `import {} from "./a.js"`.
  `eslint --fix` writes `import type { X }`.
- `no-redeclare` hits a `/* global */` comment in an `.mjs` file: the house
  gives `.mjs` files Node's globals, so delete the comment (shelfmark's
  `demo-seed.mjs`).
- `res.json() as T`, where `json` is generic (Fastify's `inject()` response),
  is flagged by `no-unnecessary-type-assertion` with "The type arguments for
  this generic call may be inferred from the assertion". The rule has no
  autofix for it: write `res.json<T>()` (7 of wzd_auth's 20).
- ESLint 10's recommended set brings two rules a repo hasn't met.
  `no-useless-assignment` flags a value no later statement reads: usually a
  `let n = 0;` that every branch overwrites, so write `let n: number;` and
  let the branches assign (3 in imbatranimOS, 6 in game-engine).
  `preserve-caught-error` flags an error thrown inside a `catch` without the
  caught one as its cause: `throw new Error("bad json", { cause: error })`.
- **After any `eslint --fix`, run `tsc`.** `no-unnecessary-type-assertion`'s
  autofix broke code in four ways: a cast to an intersection with an
  all-optional type; a literal widened (`"x" as RungId` with no contextual
  type); a generic-spread cast; and type imports the removal left unused.
  `vitest/valid-expect`'s autofix can add an `await` that hangs a test running
  on fake timers. Review the diff of every autofix, and run `tsc` before
  committing it.
- `no-floating-promises` names `node:test`'s `describe`, `it` and `test` in
  `allowForKnownSafeCalls` (814 findings in atrium otherwise).
- `switch-exhaustiveness-check` with `considerDefaultExhaustiveForUnions`
  clears switches on an open union with a deliberate `default` (Wicket 4,
  Satchel 4, Shelfmark 7).
- `await-thenable` flags awaits on Drizzle's synchronous better-sqlite3 calls
  (58 in public-resource-map). They are real: delete the `await`.
- `react-hooks` 7.1.1's compiler rules fire on "mirror state into a ref during
  render" (18 in 3D-sandbox). Fixing them changes behaviour: list them with a
  test first. Its recommended set includes `refs`, `set-state-in-effect` and
  `immutability`, and lowering them means naming each.
- `better-tailwindcss`: only `no-unknown-classes`, `no-deprecated-classes`
  and, with `tailwind.order`, `enforce-consistent-class-order` are on (412
  logical-property and 194 line-wrapping findings were noise). Class order
  stays off until the repo's Tailwind migration.
- Tailwind 4 scans every committed file for class names, `vendor/` included:
  the stylesheet adds `@source not "<path to>/vendor";`.
- Leaving Biome (3D-sandbox) loses `organizeImports`: adding
  `simple-import-sort` would reorder 105 files, so it is a separate question.
  `noDangerouslySetInnerHtml` carries over as a `no-restricted-syntax`
  selector. `eslint-plugin-jsx-a11y` 6.10.2 doesn't support ESLint 10, so
  Biome's a11y rules can't carry over as plugin rules yet. Until it does, a
  repo spreads the exported `restrictedSyntax` and adds selectors for the two
  that mattered:

  ```js
  { selector: "JSXAttribute[name.name='autoFocus']", message: "Don't set autoFocus: it moves focus without the user asking." },
  {
    selector: "JSXOpeningElement[name.name='button']:not(:has(JSXAttribute[name.name='type']))",
    message: 'Give every <button> a type: "button", "submit" or "reset".',
  },
  ```
- Astro has no preset, so [recipes.md](recipes.md) holds a copy-ready one:
  `prettier-plugin-astro`, `eslint-plugin-astro`, `astro check`, and
  `project: true` (`astro-eslint-parser` has no `projectService`).
- A repo's own block for one folder (`no-console` allowing `warn` and
  `error` in a client, `n/no-process-env` off in one folder,
  `recommendedTypeChecked` for a NestJS backend), a repo that had
  `eslint-plugin-react-refresh`, and a repo that imports `typescript-eslint`
  after `houseStyle()` go in [recipes.md](recipes.md) too.

## 7. The gate

```json
"check": "node vendor/house-style/bin/check.mjs typecheck lint format:check check:conventions test",
"format:check": "prettier --check . --cache --cache-location node_modules/.cache/prettier-check/.prettier-cache",
"check:fast": "npm run typecheck && node vendor/house-style/bin/check-fast.mjs",
"check:conventions": "knip && depcruise server/src web/src shared/src --cache node_modules/.cache/dependency-cruiser && node vendor/house-style/bin/check-base-ui.mjs --warn-only && node vendor/house-style/bin/check-structure.mjs --warn-only"
```

- **The runner.** `bin/check.mjs` runs every step even after one fails, prints one line per step with its time and
  the last lines of each failure, and keeps the whole output in `node_modules/.cache/check/last.log`. Read that log
  instead of running the gate again. It exits 0, 1 for a failed step, or 2 for an unknown step name. A repo keeps no
  runner of its own. `a+b` runs two steps side by side; use it only after timing it on a quiet machine, since
  suites that overlap can flake.
- **Prettier's cache** has its own folder because the formatter hook runs Prettier without `--cache`, which deletes
  the default cache. **dependency-cruiser's cache** invalidates when the files, arguments or filters change.

`check:conventions` runs four tools, each failing on its own errors: knip,
dependency-cruiser on the repo's source folders, and the two checkers that ship
in house-style. A repo without a web app or a server still runs both
checkers; they say there is nothing to check.

**Order.** The knip preset's config (`knip.config.js` with the entries) goes in
before the first measurement, or the count is of unconfigured knip. The
dependency-cruiser preset and `check:conventions` land in one commit, because
knip reports `dependency-cruiser` as an unused devDependency until a script
runs it (atrium).

- **knip** has no `extends`, so `knip.config.js` spreads the preset and adds
  the repo's entries:

  ```js
  import preset from "./vendor/house-style/knip.json" with { type: "json" };

  export default { ...preset, entry: ["scripts/*.{js,mjs,ts}"] };
  ```

  In a repo with npm workspaces, the repo's own entries go under
  `workspaces: { ".": { entry: ["scripts/*.{js,mjs,ts}"] } }`: a top-level
  `entry` gives knip 6.44.2 a configuration hint there. A package folder that
  isn't a workspace (a docs site with its own lockfile) goes in `ignore`. The
  preset can't carry the `scripts/` entry itself (knip drops a preset's
  top-level `entry` once `workspaces` is set), so a repo with a `scripts/`
  folder lists it, or knip reports each script that no `package.json` script
  names as unused. A repo without one leaves the entry out: knip would hint
  that the pattern matches nothing.

  In a root without `"type": "module"`, knip reads `knip.config.js` and
  ignores `.cjs` (it reported `knip.config.cjs` as an unused file and left its
  entries unread), while the ESLint and Prettier configs can be `.mjs`. The
  `.js` file may be ESM or CommonJS (both loaded in a typeless root); the
  CommonJS form, checked with knip 6.44.2, is:

  ```js
  // knip.config.js, in a root without "type": "module"
  const preset = require("./vendor/house-style/knip.json");

  module.exports = { ...preset, entry: ["scripts/*.{js,mjs,ts}"] };
  ```

  Per-workspace
  `ignoreDependencies` covers a dependency declared before it is used, or one
  a group build resolves from its own folder. After a knip cleanup, run `tsc`:
  `noUnusedLocals` catches the types knip's removals left unused.

  The preset ignores `vendor/`, fails on unused files and dependencies, and
  warns on unused exports and types. knip follows the root ESLint config into
  the copy, so the plugins count as used.
- **dependency-cruiser** runs from the harness on. The preset forbids cycles,
  unresolvable imports, a feature reached past its `index`, and Fastify in
  `lib/`. `.js` suffixes on `.ts` files resolve without help; a repo whose
  tsconfig has `paths` aliases also names it, with
  `options: { tsConfig: { fileName: "tsconfig.json" } }`:

  ```js
  module.exports = { extends: "./vendor/house-style/.dependency-cruiser.cjs" };
  ```

  A rule that fails before the repo's server brief is lowered to a warning by
  its name, with a corpus todo that says what raises it again, the way ESLint's `n/no-process-env` is: `forbidden: [{ name:
  "no-circular", severity: "warn" }]`. Warnings don't fail the run. A repo's
  own `forbidden` entry with the same `name` merges with the preset's rule, so
  it can also give the rule a `pathNot`: `forbidden: [{ name: "no-circular",
  to: { circular: true, pathNot: "^src/legacy/" } }]`. The preset lets
  `not-to-unresolvable` pass `virtual:` ids (Vite virtual modules), so a repo
  needs no override for them, and it allows Astro's `astro:` modules and
  React Router's generated `./+types/<route>` imports the same way. `check-structure`'s rule 3 counts `process.env`
  reads even where ESLint lowers `n/no-process-env`, so a harness brief states
  both.
  A route file that imports a type from `app.ts` (`import type {
  FeatureContext } from "../app.js"`, Almanac's shape today) is a `no-circular`
  error under the preset. The fix belongs to the repo's server brief, which
  gives each feature its own options type (the code-structure skill's
  `references/migrating-a-server.md`, step 3). Until that brief, the harness
  brief lowers `no-circular` to `warn` by name in the repo's
  `.dependency-cruiser.cjs`, with a corpus todo saying what removes it.

  Four more things the repos met:
  - A repo's own `options.exclude` **replaces** the preset's
    `(^|/)(vendor|dist|coverage)/`, so a repo that adds a pattern repeats
    that one.
  - In a repo with several projects, `options.tsConfig` points at the project
    that has the path aliases.
  - `lib-without-fastify` counts a type-only `import type` from Fastify, on
    purpose: the preset's `tsPreCompilationDeps` option counts a type-only
    import as a coupling too.
  - 18.7.2 pins `semver` 7.8.6 and `acorn` 8.19.0 exactly, and npm can hoist
    them over an app's runtime copies (in wzd_auth `semver` 7.8.5 became 7.8.6
    in the image's runtime tree). Read the lockfile diff after the install.
- **The checkers** read the repo's roots from `conventions.json`. The repo
  briefs put it in `scripts/` (the root and `tools/` work too, one of the
  three), and its paths are from the repo root wherever it sits. A repo's first
  one names its source folders and nothing else; exceptions come with the
  briefs that decide them, each with its reason:

  ```json
  {
    "$schema": "../vendor/house-style/conventions.schema.json",
    "web": ["web/src"],
    "server": ["server/src"],
    "shared": ["shared/src"]
  }
  ```

  Roots are source folders, as in `eslint.config.js`: `apps/web/src`, not
  `apps/web`. A root may use `*` within a folder name (`apps/*/src`), and `[]`
  means none. A web root's stylesheet is `styles/index.css` unless
  `"stylesheet"` names the one it keeps (`"styles.css"`; `"index.css"` for a
  repo that keeps `src/index.css`, as comercial-website does: put the line in
  the harness brief's `conventions.json` rather than an exception), and Base UI may be
  imported under `**/components/ui` and `**/features/*/ui` unless `"ui"` says
  otherwise. `"env"` names the files rule 3 lets read `process.env`, and
  mirrors ESLint's `env` option (see above). The house-style README has the
  format (`exceptions` with `check`, `rule`, `path`, `match` and `reason`, the
  roots, `stylesheet`, `env`; `conventions.schema.json` is the schema) and the
  rules each checker reports. A choice no checker reports (a tsconfig
  `module: bundler`) is written in the repo's decisions page, not in
  `conventions.json`. A `match` is a substring of the finding's source line or
  of its message: write the whole message, or a part of the line no other
  finding in the file shares (`GET /` matches every GET route's message).
- **A classic script in `web/public`** (a theme boot script) is linted with
  Node's globals: [recipes.md](recipes.md) has the `/* global */` line it
  needs. A stylesheet test with Tailwind and Playwright in a repo without it
  are recipes there too.
- **A repo with no HTTP server** runs the checkers as they are: a default root
  that doesn't exist is skipped. A Node app with no server (a gateway bot, a
  protocol library) lists its folders under `shared`, where rules 3 and 11
  apply: Postern adds `"shared": ["jmap/src"]` to `conventions.json` and
  `&& node vendor/house-style/bin/check-structure.mjs` to `check:conventions`.
  The positional argument is the repo root, never a source folder:
  `check-structure.mjs jmap/src` treats that folder as the repo and checks
  nothing.
- **`--warn-only`** stays on a checker until the repo brief that fixes its
  findings drops it: `check-base-ui`'s with the repo's Base UI or Tailwind
  brief, `check-structure`'s with its server brief. A checker that already
  reports nothing runs strict from the start (ro-housing's `check-base-ui`,
  with its `"stylesheet": "styles.css"`). A
  malformed `conventions.json` fails the run even with `--warn-only`.

`vendor/house-style/bin/check-fast.mjs` (since 1.10.0) lints the files changed against `HEAD` and the
untracked ones, and nothing else. It uses `git diff --name-only --relative HEAD`, so a project in a subfolder sees its
own paths, and `git ls-files --others --exclude-standard`, which is already relative. It keeps the `.js`, `.jsx`,
`.ts`, `.tsx` files and their `c`/`m` variants that still exist, exits 0 when there are none, and otherwise runs
`npx eslint --no-warn-ignored <files>` and exits with its code. A repo whose fast check does more (imbatranimOS,
presentation-sites, Lectern) keeps a `scripts/check-fast.mjs` of its own.

- After a sync the changed files include `vendor/house-style/`. ESLint skips
  them, because the house config ignores `vendor/` and the copy's own
  `eslint.config.js` ignores everything, and `--no-warn-ignored` keeps that
  quiet. So the script needs no filter of its own.
- `tsc -b` is incremental. A web project typechecked with `tsc -p web --noEmit`
  gets `incremental` and a `tsBuildInfoFile` under `node_modules/.tmp/`.
- A `pretest` of `tsc -b <ref>` whose `.tsbuildinfo` sits outside `outDir`
  leaves a stale build info when `dist/` is deleted, and `tsc -b` then builds
  nothing. Set `tsBuildInfoFile` inside `outDir`, or add `--force`.
- In a workspaces repo, a per-workspace `tsc -p <ws> --incremental
  --tsBuildInfoFile node_modules/.tmp/<name>.tsbuildinfo` halves a
  `--workspaces` typecheck (wzd_auth: 12 s to 6.1 s warm, 11.3 s cold).
- `check:fast` never runs tests; the Stop hook refuses one that does.
- **`--workspaces --if-present` can check nothing.** just-a-bot's root
  `typecheck` checked only its docs site, because the bot's workspaces had no
  `typecheck` script. Every workspace gets the script.
- **`pretest`.** Where tests import a built sibling (`shared/dist`), a fresh
  clone fails the suite: brief-board, lantern, Satchel, Shelfmark,
  SocialEvents and comercial-website did. Add `"pretest": "tsc -b shared"`.
- **`test:clean`.** just-a-bot's tests import an env loader that reads the
  checkout's `.env`, which holds production values. Such a repo runs its tests
  in a temporary copy without `.env*`, and `check` calls `test:clean`, never
  `npm test`.
- A gate that passes with integration tests skipped (Postern without its mail
  server) says so in the root `CLAUDE.md`.
- Record `check:fast` warm with one changed file, and `check` in full.

## 8. The Claude Code layer

- **Root `CLAUDE.md`**, under about 60 lines: one line on what the repo is;
  "read `corpus/index.md` first"; the commands (`npm run check` before every
  hand-back, once, after the last change; `npm run check:fast`; one test file; dev). Say
  "While you work, `npm run check:fast` and any test file you touched are enough; run the full gate once, after your
  last change", and "read the gate's log (`node_modules/.cache/check/last.log`) rather than running it again"; the places that
  mislead (ports, where `.env` lives, a two-run typecheck, a separate docs
  package); the hard rules that apply outside the corpus, moved out of
  `corpus/CLAUDE.md`.
- **`.claude/rules/web.md` and `server.md`**, under about 40 lines each:

  ```markdown
  ---
  paths:
    - "web/src/**"
  ---
  ```

  They carry the base-ui and code-structure rules where they apply. `web.md`
  also gets this bullet, after its first one:

  ```markdown
  - Browsers: Chrome on Android decides what to build; Safari on iPhone,
    Firefox and desktop Safari must keep working. Before you use a platform
    feature newer than Baseline Widely available, read the `web-platform` skill.
  ```

  Briefs that change an area rewrite its lines. `web.md` and `server.md` are
  examples: a repo names its rules files after its own folders (public-resource-map's
  `ui` and `backend`, imbatranimOS's `backend.md`, presentation-sites'
  `sites.md`, game-engine's `engine.md`).
- A `.gitignore` with `.claude` or `.claude/*` (ro-housing, game-engine,
  Churchix) needs `!.claude/rules/`, or the rules stay untracked.
- Two npm projects and no root `package.json` (ro-housing's `api/` and `web/`,
  the todo app in a multi-project repo): each project keeps its own
  `check:fast`. The Stop hook finds it from the folders of the files the
  session saved, so no scripts-only root `package.json` is needed for it.
