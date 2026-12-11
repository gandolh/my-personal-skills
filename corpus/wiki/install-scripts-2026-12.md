---
summary: Which estate npm dependencies run an install script (44 lockfiles read 2026-12-11), why each has one, which three need it on Linux, npm 11.19.1's allowScripts and strict-allow-scripts, and the verdict (block by default, house-style 1.7.0), with the scratch installs that checked it.
updated: 2026-12-11
---

# Install scripts in the estate, 2026-12

Brief 67's count. An install script (`preinstall`, `install`, `postinstall`) is registry code that `npm ci` runs
before anyone reads it. Until now every estate repo ran every one: npm 11.19.1 runs an unreviewed script and only
prints a warning.

## What was found, and what to do

- **The count.** 44 lockfiles in 32 repos, all lockfileVersion 3, read on 2026-12-11 with
  `node scripts/list-install-scripts.mjs <lockfile>...`: 124 rows, 20 packages. 44 rows are `fsevents`, which is
  macOS-only and never installed on Linux; the other 80 sit in 31 lockfiles.
- **Three packages need their script on Linux:** `better-sqlite3` 11.x and 12.x (9 lockfiles), `node-pty` 1.1.0
  (imbatranimOS) and `electron` 41.7.0 (mini-projects' pw-manager, a devDependency). The other 17 work with it
  denied.
- **The verdict: block by default.** Three names pass the brief's test (about ten or fewer, each with a known way to
  run its script on purpose). npm 11.19.1 has the mechanism: `strict-allow-scripts=true` in `.npmrc`, and an
  `allowScripts` map in the root `package.json` that `npm install-scripts approve` and `deny` write.
- **Done in the library:** house-style 1.7.0 (its `.npmrc`, CHANGELOG and README) and the house-style skill's
  adoption reference, at v0.92.0.
- **Left for each repo, in a brief of its own:** the five steps of house-style 1.7.0's CHANGELOG note. These approve
  something: SocialEvents, atrium, comercial-website (backend), mini-projects (literally-a-todo-app's backend,
  pw-manager), newspapper, public-resource-map, ro-housing (api) and imbatranimOS. Every other repo with a hit only
  denies. A project in a subfolder with its own lockfile gets its own `.npmrc` line and `allowScripts`: npm reads
  `.npmrc` from the folder of the nearest `package.json` only (a child folder printed `false` for
  `npm config get strict-allow-scripts` under a parent set to `true`). Six lockfiles have no hit (the list at the
  end).

## The packages

"Needed" is judged for Linux on x64, glibc and musl, where the estate builds and runs. Each reason comes from the
package's own `package.json`, install script and README at the locked version, read from a copy installed in the
estate. `electron`, `fsevents` and `esbuild` 0.28.0 were installed nowhere, so they were read from the registry.

| Package | Versions | Where | Direct | Why it has a script | Needed |
|---|---|---|---|---|---|
| `fsevents` | 2.3.2, 2.3.3 | 36 lockfiles | no | `install: node-gyp rebuild`, a macOS file-watch binding | no: `os: darwin`, never installed on Linux |
| `esbuild` | 0.25.12, 0.27.7, 0.28.0-0.28.2 | 25 lockfiles | no (dev) | `postinstall: node install.js` finds the binary in `@esbuild/<platform>` and hard-links it over the JS shim in `bin/` | no: the shim runs the same binary |
| `@swc/core` | 1.16.18, 1.16.20, 1.16.21 | 12 (Docusaurus sites) | no | `postinstall` checks the binding from `@swc/core-<platform>`, else installs `@swc/wasm` | no, while optional dependencies install |
| `core-js` | 3.49.0, 3.51.0 | 12 (Docusaurus sites) | no | `postinstall` prints a funding banner | no |
| `better-sqlite3` | 11.7.0, 11.10.0, 12.10.0, 12.11.1 | 9 lockfiles | yes | `install: prebuild-install \|\| node-gyp rebuild --release`: downloads a prebuilt binding or compiles one | **yes** |
| `better-sqlite3` | 13.0.3 | brief-board | yes | none in `package.json` (`gypfile: false`); the registry marks it for the `binding.gyp` in the tarball | no: loads `prebuilds/linux-x64.node` |
| `protobufjs` | 7.6.6 | atrium, shelfmark, imbatranim-apps, uni-master | no | `postinstall` warns when the parent pins it with another version scheme | no |
| `argon2` | 0.41.1 | comercial-website (backend) | yes | `install: node-gyp-build`, which compiles only when no prebuild fits | no: ships glibc and musl prebuilds |
| `bcrypt` | 6.0.0 | SocialEvents | yes | `install: node-gyp-build`, the same | no: ships glibc and musl prebuilds |
| `bufferutil` | 4.1.0 | imbatranimOS | no | `install: node-gyp-build`, the same | no: ships a linux-x64 prebuild |
| `node-pty` | 1.1.0 | imbatranimOS | yes | `install: node scripts/prebuild.js \|\| node-gyp rebuild`; prebuilds for macOS and Windows only | **yes** |
| `electron` | 41.7.0 | mini-projects (pw-manager) | yes (dev) | `postinstall: node install.js` downloads the Electron binary | **yes**, to run the app |
| `onnxruntime-node` | 1.30.0 | shelfmark | no | `postinstall` downloads what the package doesn't bundle: on linux/x64 the CUDA, TensorRT and shared provider libraries | no: the CPU binaries are bundled |
| `tesseract.js` | 7.0.0 | shelfmark | yes | `postinstall: opencollective-postinstall \|\| true`, a funding message | no |
| `es5-ext` | 0.10.64 | atrium | no | `postinstall` prints an anti-war message in Russian time zones | no |
| `vue-demi` | 0.14.10 | imbatranim-apps | no | `postinstall` switches its build to the installed Vue's major | no: the shipped build is Vue 3's; the repo is on Vue 3.5.44 |
| `unrs-resolver` | 1.12.2 | imbatranimOS | no (dev) | `postinstall: napi-postinstall unrs-resolver 1.12.2 check`, the binding from `@unrs/resolver-binding-<platform>` | no, while optional dependencies install |
| `@parcel/watcher` | 2.5.6 | theme | no (dev) | `install` builds from source only when `npm_config_build_from_source` is set | no: the binary comes from `@parcel/watcher-linux-x64-glibc` |
| `@mercuryworkshop/scramjet` | 1.1.0 | imbatranimOS | yes | `preinstall: npx only-allow pnpm`, a guard for its own development | no |
| `ssh2` | 1.17.0 | uni-master | no (dev) | `install` tries to build an optional crypto binding and exits 0 when that fails | no |
| `cpu-features` | 0.0.10 | uni-master | no (dev, optional) | `install` compiles with node-gyp; an optional dependency of `ssh2` | no |

## npm's mechanism

All from npm 11.19.1's own docs, which ship with it, and checked by running it.

- **`strict-allow-scripts`** ([config](https://docs.npmjs.com/cli/v11/using-npm/config/)): when true, "any
  dependency with install scripts not covered by `allowScripts` will fail the install instead of running with a
  notice". The error is `ESTRICTALLOWSCRIPTS`. An optional dependency that can't install on the platform is not
  flagged, which is why `fsevents` never shows up.
- **`allowScripts`** in the root `package.json`, kept by
  [`npm install-scripts`](https://docs.npmjs.com/cli/v11/commands/npm-install-scripts/) (the older names
  `npm approve-scripts` and `npm deny-scripts` still work). `approve <pkg>` writes a pinned `"pkg@1.2.3": true`
  (`--no-allow-scripts-pin` writes the name alone). `deny <pkg>` or `deny --all` writes a name-only `false`. `ls`
  lists what is neither and exits 0 either way, and `prune` drops stale entries. The command reads the installed
  tree, so in a fresh clone it finds nothing (`ENOMATCH: No installed packages match`) until
  `npm ci --ignore-scripts` has run.
- **Running one package's script on purpose** is approving it: the next `npm ci` runs it. `--allow-scripts=<names>`
  is for `npx` and global installs only; npm refuses it on a project's `install`, `ci`, `update` or `rebuild`.
- **The docs disagree.** `npm-install-scripts` says unreviewed scripts are blocked by default, while
  `npm-approve-scripts` and `npm-deny-scripts` call the field advisory. 11.19.1 does what arborist's `rebuild.js`
  does: a `false` entry skips the package's scripts and an unreviewed one runs with a warning. With no policy at all,
  oriel's esbuild binary was hard-linked into `bin/` as before. Re-check this on an npm upgrade. If a later npm
  blocks unreviewed scripts by default, `better-sqlite3` breaks in any repo that hasn't approved it.
- **`ignore-scripts=true`**, the older switch, also skips the repo's own lifecycle scripts and every `pre` and `post`
  script under `npm run` ([config](https://docs.npmjs.com/cli/v11/using-npm/config/)). In the estate that hits 13
  `pretest` scripts that build before the tests, 17 docs sites' `prestart`, design-study's `prebuild` and ro-housing
  scraper's `postinstall` (`playwright install chromium`). The `allowScripts` policy leaves those alone, because it
  skips the project root and its workspaces (arborist's `unreviewed-scripts.js`). SocialEvents' `pretest` ran in the
  check below.

## Docker images

21 Dockerfiles run `npm ci`. Most pin `node:24.22.1`, the Node release these checks ran on; three use `node:24-*`.
Ten copy `.npmrc` before `npm ci`, so the strict check runs in the image. In the rest, the image reads only
`allowScripts` from `package.json`: a `false` entry still holds, and an unreviewed script runs with a warning.
ro-housing already installs with `--ignore-scripts` and then `npm rebuild better-sqlite3`; oriel installs with
`--ignore-scripts`. Each repo's brief checks its image's `npm --version`.

## The checks

Scratch copies of SocialEvents (`better-sqlite3` 12.11.1, `bcrypt` 6.0.0, `esbuild` 0.28.1) and oriel (`esbuild`
0.28.2), each from `git archive HEAD` with `strict-allow-scripts=true` added to `.npmrc`. Tails of the output:

```
# SocialEvents, no allowScripts yet: npm ci
npm error code ESTRICTALLOWSCRIPTS
npm error --strict-allow-scripts: 3 package(s) have install scripts not covered by allowScripts:
npm error   bcrypt@6.0.0 (install: (install scripts present))
npm error   better-sqlite3@12.11.1 (install: (install scripts present))
npm error   esbuild@0.28.1 (install: (install scripts present))
npm ci exit 1

# npm ci --ignore-scripts; npm install-scripts approve better-sqlite3; npm install-scripts deny --all
"allowScripts": { "better-sqlite3@12.11.1": true, "bcrypt": false, "esbuild": false }

# npm ci
added 476 packages, and audited 480 packages in 8s
npm ci exit 0
2122448 node_modules/better-sqlite3/build/Release/better_sqlite3.node    (the approved script ran)
esbuild bin: a /usr/bin/env node script, ASCII text executable          (the denied one didn't)
better-sqlite3: 3.53.2 / bcrypt: $2b$04$ true / esbuild: 0.28.1 "let x = 1;" / esbuild CLI: 0.28.1

# npm run check
ok   typecheck / ok   lint / ok   format:check / ok   check:conventions / ok   test
check passed
check exit 0
```

```
# oriel, no allowScripts yet: npm ci
npm error   esbuild@0.28.2 (install: (install scripts present))
npm ci exit 1

# npm ci --ignore-scripts; npm install-scripts deny --all  ->  "allowScripts": {"esbuild":false}
npm ci exit 0
esbuild bin: a /usr/bin/env node script, ASCII text executable
esbuild CLI: 0.28.2

# npm run check (31 test files, 289 tests)
check passed
check exit 0

# no policy (npm ci --strict-allow-scripts=false, allowScripts removed): today's default
npm warn install-scripts 1 package has install scripts not yet covered by allowScripts:
npm warn install-scripts   esbuild@0.28.2 (postinstall: node install.js)
npm ci (default, no policy) exit 0
esbuild bin: ELF 64-bit LSB executable, x86-64
```

A stale pin fails too: with `"better-sqlite3@12.11.0": true` and 12.11.1 locked, SocialEvents' `npm ci` stopped with
`ESTRICTALLOWSCRIPTS ... better-sqlite3@12.11.1` and left `node_modules` in place; `npm install-scripts approve
better-sqlite3` printed `removed-stale better-sqlite3@12.11.0` and `added better-sqlite3@12.11.1`, and the next
`npm ci` exited 0.

SocialEvents' first check failed only at `check:conventions`, because `depcruise --cache` needs a git repository and
`git archive` leaves none. After `git init` in the copy that step passed alone, and the full check passed again.

## Lockfiles read

Rows per lockfile, `fsevents` included: SocialEvents 4, almanac 2, atrium 9, brief-board 3, comercial-website 0,
its backend 4, its frontend 1, educational-platform 1, gazette 3, lantern 2, mini-projects' git-helper-ui 2,
literally-a-todo-app 0, its backend 3, its frontend 2, pw-manager 2, newspapper 7, oriel 2, postern 1,
public-resource-map 6, ro-housing 0, its api 3, scraper 3, web 1, satchel 3, shelfmark 5, sports-app 3,
3D-sandbox 1, game-engine 4, imbatranim-apps 3, imbatranimOS 8, vps-deploy 0, just-a-bot 4, libraries 1,
my-personal-skills' house-style 0, wicket 3, its docs-site 3, wzd_auth 5, uni-master's DWH project 5, gatehouse 2,
presentation-sites 4, its churchix 4, its saloon marketing bots 0, theme 1, trips 4. master-thesis-research has no
`package.json`; no estate repo has a yarn, pnpm or bun lockfile.
