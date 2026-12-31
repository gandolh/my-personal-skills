# Dependency audit

How to audit a repo's dependencies and act on what the audit finds. The library's `scripts/audit-dependencies.mjs`
does the part a machine can do. The checklist at the end covers the rest.

## 1. Run the script

```
node scripts/audit-dependencies.mjs <repo>...
```

Run it from the library's checkout, with the path of each repo to audit. It reads only tracked files (`git ls-files`)
and writes nothing. It takes no flags and asks nothing, so it runs unattended as it is.

| Exit | Meaning |
|---|---|
| 0 | Every repo is clean |
| 1 | At least one finding |
| 2 | A source couldn't be read, or bad usage. stderr names the source, the file and the reason |

Treat exit 2 as "not known", never as clean. A repo whose source failed prints no finding for that source.

What it reads, and from where:

| Files | Source | A finding |
|---|---|---|
| `package-lock.json` | `npm audit --json --package-lock-only` | each advisory on each version, marked `app` or `build` |
| `Cargo.lock`, `uv.lock`, `requirements*.txt` | OSV's `querybatch` | the advisory and the first fixed version |
| `FROM` and `image:` lines, `.nvmrc`, `mise.toml` | Node's release list, endoflife.date | a Node older than its line's last security release; a Node, Debian, Alpine, Ubuntu or NixOS release out of support or within 60 days of it |
| `.nvmrc` and the `mise.toml` in its folder | the two files | an `.nvmrc` with no `mise.toml` beside it, or two different Node numbers |
| `electron`, `playwright-core` in a lockfile | endoflife.date, Playwright's browser list | an Electron line out of support; a Chromium more than six majors behind Chrome |

Each finding is one line on stdout: `<repo> <kind> <file>[:<line>] <severity> <package>@<version> <detail>`, with
`-` where a source gives no severity. After the findings come `unchecked` lines (something the script can't
settle, such as a floating tag) and then `accepted` lines. stderr has each repo's counts, npm's own count per
lockfile and the failed sources.

- **`app` and `build` are a hint.** `app` means a workspace that isn't a docs site reaches the package through its
  `dependencies`. Read the code path before calling an `app` finding reachable, or a `build` one harmless.
- **npm's count and the line count differ.** npm counts each vulnerable package once and adds the packages that
  depend on one. The script prints one line per advisory and version. Quote npm's count from stderr in a brief.
- **What leaves the machine.** Package names and versions go to npm and OSV, and product names (`debian`,
  `nodejs`) to endoflife.date. The script sends registry packages only, never a workspace, a linked folder, a local
  crate, a git dependency or the root package. `AUDIT_NPM_REGISTRY`, `AUDIT_OSV_API`, `AUDIT_NODE_DIST` and `AUDIT_EOL_API`
  point a source at a mirror.

## 2. Decide what moves

A package moves for one of three reasons:

1. A known fault: an advisory, or a release note that names a security fix.
2. The end of its support. Its line gets no more security fixes, or stops getting them within 60 days.
3. A fix this repo needs, for a bug it hits or a feature a brief needs.

A newer version alone is not a reason. Each move in a brief names its reason.

A Node version stands in two files, `.nvmrc` for nvm and `mise.toml` for mise, and a move changes both:

```toml
[tools]
node = "26.15.0"
```

The number is written out twice. A `mise.toml` that reads `.nvmrc` stops with "not trusted" until each person who
clones the repo runs `mise trust`. Of `mise.toml`, the script reads `node` under `[tools]` only, as `"x"` or
`{ version = "x" }`, and lists another form as `unchecked`.

## 3. Move it

Try the set on a scratch copy of the lockfile first (`npm install --package-lock-only`), then in the repo:

1. Change the versions in each `package.json`, exact pins (rule 25).
2. `npm install --ignore-scripts`.
3. `npm update --ignore-scripts <names>` for the packages whose fixed version the current ranges already allow. A
   plain install keeps the copies the lockfile already holds.
4. `npm audit fix --ignore-scripts` for what is left.
5. An override for anything still left (below).
6. `npm ci`, the repo's `npm run check`, then the script again.

Never run `npm audit fix --force`. It installs whatever version npm marks as the fix, breaking change or not, and
that is often a downgrade. On 2026-12-12 it offered atrium `typedoc` 0.23.25 for 0.28.20, `vite-plugin-pwa` 1.1.0
for 1.3.0 and `@easyops-cn/docusaurus-search-local` 0.44.4 for 0.55.3.

## 4. Write an override

An override goes in the root `package.json` when the package that pulls an old copy has no release that takes the
fixed one:

```json
"overrides": {
  "@docusaurus/core": { "serialize-javascript": "^7.0.5" },
  "glob": "^14.0.9"
}
```

- Scope it under the parent when one parent pulls the old copy. A top-level one changes every copy in the tree.
- Use the first fixed version, or a range that starts there.
- An override of a package the root also lists as a dependency must match the root's spec exactly, or use
  `"$<name>"`.
- JSON holds no comment, so the reason goes in the brief and the repo's corpus. Remove the override once the
  parent's own range takes the fix.
- Check that it held. `npm ls <name>` shows the new version everywhere.

## 5. Accept a finding

When a finding stays (no fix exists, or the code can't reach it), write the reason in prose on a page in the
audited repo's `corpus/wiki/`, and next to it:

```
<!-- audit-accepted: <package>@<version> <YYYY-MM-DD> -->
```

The date is the day you accepted it. The line counts only for that exact version, so any move re-opens the
finding. The package is the one the finding names: an npm or OSV package, `node`, `debian`, `alpine`, `ubuntu`,
`nixos`, `electron` or `playwright-core`, with the version as the finding prints it (`node@24.22.1`, `debian@12`).
The script lists accepted findings at the end, and they don't make it exit 1.

## 6. What the script can't see

Check these by hand in each audit, and write what you found in the audit's wiki page.

| What | How to check |
|---|---|
| Files copied into a repo by hand (a vendored library, a minified script, a font with code in it) | `git ls-files` for `vendor/`, `third_party/` and `*.min.js`; read each one's version from its header and compare it with the project's releases and advisories |
| The Go version inside a downloaded program (Caddy and the like) | `go version -m <binary>` on the server; compare with Go's security releases, then with the program's newest release |
| Packages on a server | `apt list --upgradable`; check that the server's automatic updates cover each package source, a vendor's own apt repository included |
| Images of other programs (a database, a media server, a monitor) | each pin against the program's own releases and advisories, and its base on endoflife.date |
| A CMS and its extensions | the core, each plugin and theme version against the vendor's advisories |
| A pinned Nix snapshot | the NixOS release in the pin against endoflife.date's `nixos` list; a release leaves support about seven months after it comes out |
| The SQLite inside `better-sqlite3` | the SQLite version in the package's release notes against sqlite.org's CVE page |
| A floating tag (`node:24-slim`, a bare `-alpine`) and an unpinned requirement | the script prints them as `unchecked`; pin them, or rebuild with `--pull` and record what it pulled |
