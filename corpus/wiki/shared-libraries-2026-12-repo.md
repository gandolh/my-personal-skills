---
summary: The design of the estate's `libraries` repository, planned by task 54 on 2026-12-02 - its layout (one npm workspace per library, Ward's compiled copy and its link file), how a library is built (Ward's rollup recipe, bundled ESM plus .d.ts, server and browser apart), the vendor script and the README every vendored copy carries, how a consumer upgrades, and the briefs that build it (58, 59). Which code becomes a library is on shared-libraries-2026-12.md.
updated: 2026-12-18
---

# The libraries repository

Task 54 planned it; the survey behind it is on [shared-libraries-2026-12.md](shared-libraries-2026-12.md). The
decisions below are the brief's, settled before the survey: the name is the owner's word, `libraries`; it is a local
repository with no remote until the owner creates one (the owner did on 2026-12-14: a public GitHub repository,
`libs`); there is no CI and no package registry; consumers get the compiled copy, never the source; Ward's source
stays in wzd_auth.

## Layout

```
libraries/
  README.md            what each library is, its version, and how to vendor and upgrade
  CLAUDE.md            the rules below, for agents
  LICENSE              MIT
  package.json         private; workspaces ["packages/*"]; build, test, check, vendor, versions
  scripts/
    build-library.mjs  the shared build, Ward's recipe
    vendor.mjs         writes a compiled copy into a consumer
    versions.mjs       lists every vendored copy in the checkouts, read only
    checkouts.mjs      finds a checkout by name, house-style's rule (built 2026-12-04)
  packages/
    <name>/            one workspace per library
      package.json     @libraries/<name>, its version, peer dependencies, the `library` field
      CHANGELOG.md     the upgrade notes, newest first
      README.md        the contract: what it does, its API, what the consumer provides
      src/  tsconfig.json  and tests beside the code
  ward/                Ward's compiled copy, written by wzd_auth's own vendor script
  ward.md              the link file: where Ward's source and vendor script live
  test/                the scripts' tests and a fixture package (built 2026-12-04)
  vendor/house-style/  the harness's copy
```

The repository has no corpus of its own yet: its briefs live in this repo's corpus with board tickets, and a corpus
comes when the owner asks for one. It adopts the house-style harness like every TypeScript repo (`npm run check`).

## Building a library

- **Ward's recipe:** rollup with `@rollup/plugin-node-resolve`, TypeScript transpiled per file, and `rollup-plugin-dts`
  for one bundled `.d.ts` per entry, at the versions wzd_auth's `shared-library/package.json` pins.
- **Output:** one ES module and one `.d.ts` per entry, in `packages/<name>/dist/`, which git ignores.
- **Entries come from the `library` field** of the package's `package.json`: each entry's source file, its output
  name (`<name>`, or `<name>-<part>` for a second bundle) and a one-line description for the vendored README, plus the
  list of what the consumer provides.
- **External:** every `peerDependencies` name (and its subpaths, `react/jsx-runtime`) and every `node:` module.
  An import that is neither is bundled when node-resolve finds it, as Ward's recipe does; one it can't find is a
  rollup warning, and any warning fails the build.
- **Server and browser code ship as separate bundles,** so a browser bundle never imports `node:` and a server bundle
  never imports React.
- **The banner** names the library, its version and the source folder, and says not to edit a vendored copy. It carries
  no URL and no account name.
- **A React library follows the base-ui skill** and takes its styling from the consumer's tokens. Until a spike shows
  that each consumer's Tailwind build picks up class names inside `vendor/`, libraries ship no class strings: headless
  hooks, stores and functions only.

## Vendoring

`npm run vendor -- <library> <consumer>[/<folder>]`, run in the libraries repository.

1. The consumer is a checkout name, found the way house-style's sync finds a checkout: under `PROJECTS_DIR` or its
   default, the folder itself or one group folder down; none or two found is an error that says so.
2. The library is built, then its files go into `<consumer>/<folder>/vendor/<library>/`: each bundle and its `.d.ts`,
   `LICENSE` and a generated `README.md`.
3. It refuses a target that holds any other file (Ward's rule), so a vendored copy can't be mixed with app code.
4. `ward` is vendored the same way: the six files in `ward/` are copied as they are.
5. It writes nothing else and commits nothing. The consumer's brief commits the copy in its own repo.

The README every copy carries, in Ward's shape:

```
# <library> <version> (vendored)

This directory is a built copy of <library>, from the libraries repository. It is generated: do not edit these
files. To upgrade, vendor a newer build over this one, then follow the upgrade notes.

- **Version:** <version>
- **Source:** the `libraries` repository, folder `packages/<library>/`
- **Upgrade notes:** `packages/<library>/CHANGELOG.md` in the same repository
- **Vendored with:** `npm run vendor -- <library> <consumer>` in the libraries repository

| File | What it is |
|---|---|
| `<library>.js` | <the entry's description> |
| `<library>.d.ts` | Its types |
| `LICENSE` | MIT |

**The app provides:** <each line of the `provides` list, for example React 18 or newer>.

Import the bundles by relative path. Nothing here needs installing.
```

## Ward's copy

`ward/` holds Ward's compiled copy at 1.2.0, the version in wzd_auth's `shared-library/package.json` on 2026-12-02.
It is written by wzd_auth's own `npm run vendor`, which rebuilds wzd_auth's git-ignored `dist/` and writes the six
files with Ward's own README; it refuses a folder holding other files, so `ward.md` sits beside the folder, not in it.
`ward.md` names the source (the `ward-auth` repository, folder `shared-library/`), the vendor script, the changelog,
and the one command that refreshes `ward/`. Ward's code is edited only in wzd_auth.

## Upgrading a consumer

1. The library's brief bumps the version (semver: a major when a consumer must change code) and writes the
   `CHANGELOG.md` entry: what changed and what a consumer does about it.
2. A consumer moves in its own brief: run the vendor script, read the changelog entries between its README's version
   and the new one, adapt, run the consumer's checks, commit `vendor/<library>/` with the adaptation, and ship it with
   the consumer's deploy phase.
3. `npm run versions [-- <library>]` lists every vendored copy across the checkouts with its version, so drift shows.
   On 2026-12-02 Ward's copies would read 24 at 1.1.0, one at 1.2.0 and one at 0.4.0; on 2026-12-04 the built
   script listed exactly those 26. It looks for `vendor/<x>/README.md` with the `vendor` folder at most four folders
   below each checkout.

A consumer never edits its vendored copy. A fix goes into the library, then out by the vendor script.

## The briefs

| Brief | What it builds | Depends on |
|---|---|---|
| [58](../briefs/done/58-the-libraries-repository-skeleton.md) | the repository: workspaces, build, `vendor`, `versions`, Ward's copy and `ward.md`, README, CLAUDE.md, the house-style harness | none |
| [59](../briefs/done/59-a-theme-library-and-wicket-on-it.md) | `@libraries/theme` 1.0.0, wicket switched, the base-ui skill pointing at it, switch briefs filed for the other v1 consumers | 58 |
| [74](../briefs/done/74-a-push-library-for-the-three-apps-with-web-push.md) | `@libraries/push` 1.0.0, filed 2026-12-18; almanac, satchel and orangery switch in their own briefs | none |
| [75](../briefs/done/75-theme-1-1-0-sets-the-color-scheme-meta.md) | `theme` 1.1.0, the `colorSchemeMeta` option; almanac and satchel switch in their own briefs | none |
| [117](../briefs/done/117-a-theme-picked-in-one-tab-shows-in-the-others.md) | `theme` 1.2.0, the store follows the app's other open tabs; the apps take it with their next web change | none |
| [118](../briefs/done/118-a-vendored-copy-is-what-its-version-says.md) | the vendor script builds in a temporary folder and refuses other code under the same version; `npm run check` builds every library and holds its rules | 117 |

## As built (2026-12-04)

Brief 58 built the skeleton as planned, with these differences (its outcome note has the detail and the notes for
brief 59): the copy's "Vendored with" line carries the consumer as typed (`npm run vendor -- theme wicket/web`); the
checkout finder is its own module; `ward`'s file list is read from `ward/`; a warning rollup gives while writing (an
empty bundle) also fails the build; and the harness adds `check:conventions` and `check:fast`.
